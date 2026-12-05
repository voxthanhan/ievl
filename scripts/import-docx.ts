import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { basename, extname, join, relative, resolve } from 'node:path';
import { stringify } from 'yaml';

type Block = { t: string; c: unknown };
type PandocDocument = { blocks: Block[]; meta: Record<string, unknown> };

const [, , input, slug] = process.argv;

function importLesson() {
  if (!input || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('Cách dùng: npx tsx scripts/import-docx.ts <bài.docx> <slug-khong-dau>');
  }
  if (extname(input).toLowerCase() !== '.docx' || !existsSync(input)) {
    throw new Error('Cần một tệp .docx có sẵn. Với tệp .doc, tạo bản DOCX làm việc bằng Word trước.');
  }

  const pandoc = process.env.PANDOC_BIN || 'pandoc';
  try {
    execFileSync(pandoc, ['--version'], { stdio: 'ignore' });
  } catch {
    throw new Error('Chưa chạy được Pandoc. Thêm Pandoc vào PATH hoặc đặt PANDOC_BIN trỏ đến tệp thực thi.');
  }

  const source = resolve(input);
  const root = resolve('.drafts');
  mkdirSync(root, { recursive: true });
  const draft = mkdtempSync(join(root, `${slug}-`));
  const runPandoc = (args: string[], stdin?: string) => execFileSync(pandoc, args, {
    cwd: draft,
    input: stdin,
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const doc = JSON.parse(runPandoc(['--from=docx', '--to=json', '--extract-media=assets', source])) as PandocDocument;
  const issues = new Set<string>();
  const markers = new Map<string, string>();
  const tables: { block: Block; marker: string }[] = [];

  function inlineText(value: unknown): string {
    if (Array.isArray(value)) return value.map(inlineText).join('');
    if (!value || typeof value !== 'object') return '';
    const node = value as Block;
    if (node.t === 'Str' && typeof node.c === 'string') return node.c;
    if (node.t === 'Space' || node.t === 'SoftBreak') return ' ';
    return inlineText(node.c);
  }

  const titleBlock = doc.blocks.find((block) => block.t === 'Header' && Array.isArray(block.c) && block.c[0] === 1);
  const title = (titleBlock && Array.isArray(titleBlock.c) ? inlineText(titleBlock.c[2]) : '')
    || inlineText(doc.meta.title) || basename(input, extname(input));
  const textBlock = doc.blocks.map(inlineText).join('\n');
  const lessonCode = textBlock.match(/Mã bài\s*:?\s*(MĐ\s*\d+\.\d+)/i)?.[1] ?? '';
  if (titleBlock) doc.blocks = doc.blocks.filter((block) => block !== titleBlock);
  else issues.add('Thiếu Heading 1 để lấy tên bài.');

  function protect(text: string) {
    const marker = `IEVL${randomUUID().replaceAll('-', '')}END`;
    markers.set(marker, text);
    return marker;
  }

  function prepareMdx(value: unknown): void {
    if (Array.isArray(value)) {
      for (const child of value) prepareMdx(child);
      return;
    }
    if (!value || typeof value !== 'object') return;
    const node = value as Block;
    if (node.t === 'Math' && Array.isArray(node.c) && typeof node.c[1] === 'string') {
      const [kind, latex] = node.c;
      // Pandoc's GFM math delimiters include backticks, which remark-math reads as part of the equation.
      node.t = 'Str';
      node.c = protect(kind?.t === 'DisplayMath' ? `\n\n$$\n${latex}\n$$\n\n` : `$${latex}$`);
      return;
    }
    if (node.t === 'Str' && typeof node.c === 'string') {
      const entities: Record<string, string> = { '<': '&lt;', '>': '&gt;', '{': '&#123;', '}': '&#125;' };
      node.c = node.c.replace(/[<>{}]/g, (char) => protect(entities[char]));
    }
    if (node.t === 'Image' && Array.isArray(node.c) && Array.isArray(node.c[2])) {
      const target = node.c[2][0];
      if (typeof target === 'string' && target.replaceAll('\\', '/').startsWith('assets/')) {
        const asset = target.replaceAll('\\', '/').slice('assets/'.length);
        node.c[2][0] = `/images/lessons/${slug}/${asset}`;
        if (!inlineText(node.c[1]).trim()) issues.add(`Bổ sung mô tả thay thế cho hình ${asset}.`);
        if (/\.(wmf|emf|tiff?)$/i.test(asset)) issues.add(`Cần đổi định dạng ảnh ${asset} trước khi dựng web.`);
      } else if (typeof target === 'string') {
        issues.add(`Kiểm tra ảnh liên kết ${target}.`);
      }
    }
    if (node.t === 'Para' && /(^\s*\/\s*$|Word nguồn.+(?:thiếu|chưa có|không có) hình nhúng)/.test(inlineText(node))) {
      issues.add('Có vị trí hình thiếu trong bản Word nguồn. Đối chiếu với sơ đồ thực hành trước khi duyệt.');
    }
    prepareMdx(node.c);
    if (node.t === 'Table') {
      issues.add('Đối chiếu bảng, ô gộp và đơn vị với bản Word.');
      const marker = protect('');
      tables.push({ block: { ...node }, marker });
      // Markdown pipe tables cannot represent Word row and column spans.
      node.t = 'Para';
      node.c = [{ t: 'Str', c: marker }];
    }
  }

  prepareMdx(doc.blocks);
  if (tables.length > 0) {
    const tableHtml = runPandoc(['--from=json', '--to=html5', '--wrap=none'], JSON.stringify({
      ...doc,
      meta: {},
      blocks: tables.map(({ block }) => block),
    }));
    const extracted = [...tableHtml.matchAll(/<table(?:\s[^>]*)?>[\s\S]*?<\/table>/gi)];
    if (extracted.length !== tables.length) throw new Error('Không thể giữ toàn bộ bảng Word trong bản nháp MDX.');

    for (const [index, [table]] of extracted.entries()) {
      const jsx = table.replace(/<[^>]+>/g, (tag) => tag
        .replace(/\s(?:class|style|width|height)="[^"]*"/gi, '')
        .replace(/\bcolspan="(\d+)"/gi, 'colSpan={$1}')
        .replace(/\browspan="(\d+)"/gi, 'rowSpan={$1}')
        .replace(/^(<(?:img|br|hr|col)\b[^>]*?)\s*\/?\s*>$/i, '$1 />'))
        .replace(/\r?\n/g, ' ');
      markers.set(tables[index].marker, jsx);
    }
  }
  let body = runPandoc(['--from=json', '--to=gfm+tex_math_dollars-raw_html', '--wrap=none'], JSON.stringify(doc));
  for (const { marker } of tables.toReversed()) body = body.replaceAll(marker, () => markers.get(marker)!);
  for (const [marker, value] of markers) body = body.replaceAll(marker, () => value);
  body = body.replace(/<table>[\s\S]*?<\/table>/g, (table) =>
    table.replace(/\s*\$\$\s*([\s\S]*?)\s*\$\$\s*/g, (_, math: string) => ' $' + math.replace(/\s+/g, ' ') + '$ ')
      .replace(/\r?\n/g, ' '),
  );
  body = body.replace(/^#+[ \t]*(?=\r?$)/gm, '')
    .replace(/^(#{1,6}[ \t]+[^\r\n]*?\S)[ \t]+(?=\r?$)/gm, '$1');

  const frontmatter = stringify({
    title,
    slug,
    moduleCode: lessonCode.split('.')[0] || 'Cần điền mã mô-đun',
    moduleTitle: 'Cần điền tên mô-đun',
    lessonCode: lessonCode || 'Cần điền mã bài',
    section: 'Cần điền mục của bài',
    summary: 'Cần biên tập tóm tắt mục tiêu bài học.',
    status: 'preview',
    source: { file: relative(process.cwd(), source).replaceAll('\\', '/'), section: 'Cần điền mục và phiên bản nguồn' },
  });
  writeFileSync(join(draft, `${slug}.mdx`), `---\n${frontmatter}---\n\n${body.trimEnd()}\n`, 'utf8');
  writeFileSync(join(draft, 'ra-soat.md'), [
    '# Rà soát bản nhập Word',
    '',
    ...Array.from(issues, (issue) => `- ${issue}`),
    '- Kiểm tra tiêu đề, công thức, ký hiệu điện, chú thích và ảnh trong bản Word trước khi phát hành.',
    '- Sau duyệt, đưa MDX vào `content/` và chép nội dung thư mục `assets/` vào thư mục ảnh của bài trong `public/images/lessons/`.',
    '',
  ].join('\n'), 'utf8');
  console.log(`Bản nháp: ${join(draft, `${slug}.mdx`)}`);
  console.log(`Rà soát: ${join(draft, 'ra-soat.md')}`);
}

try {
  importLesson();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
