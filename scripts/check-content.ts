import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { lessons } from '../.velite/index.js';

const errors: string[] = [];
const md14Codes = new Set(lessons.filter((lesson) => lesson.moduleCode === 'MĐ 14').map((lesson) => lesson.lessonCode));
for (let number = 1; number <= 10; number++) {
  const code = 'MĐ 14.' + String(number).padStart(2, '0');
  if (!md14Codes.has(code)) errors.push(`Thiếu bài ${code}`);
}

function report(lesson: string, issue: string) {
  errors.push(`${lesson}: ${issue}`);
}

function isLocalFileUnder(root: string, name: string) {
  const parent = resolve(root);
  const file = resolve(root, name);
  return file.startsWith(`${parent}${sep}`) && existsSync(file);
}

for (const lesson of lessons) {
  const { slug, figures, presentation, source } = lesson;
  const sourceName = source.file.replace(/^docs\//, '');
  if (source.localOnly) {
    if (!/^docs\/[^/\\]+\.docx?$/i.test(source.file)) report(slug, `đường dẫn tài liệu gốc không hợp lệ: ${source.file}`);
  } else if (!isLocalFileUnder('docs', sourceName)) {
    report(slug, `thiếu tài liệu nguồn ${source.file}`);
  }

  const figureIds = new Set<string>();
  for (const figure of figures) {
    if (figureIds.has(figure.id)) report(slug, `trùng hình ${figure.id}`);
    figureIds.add(figure.id);
  }

  const assetPaths = new Set(figures.map((figure) => figure.src));
  for (const match of lesson.body.matchAll(/\/images\/lessons\/[A-Za-z0-9_./%\-]+/g)) assetPaths.add(match[0]);
  for (const assetPath of assetPaths) {
    if (!isLocalFileUnder('public', assetPath.slice(1))) report(slug, `thiếu tài nguyên ${assetPath}`);
  }

  const sections = new Set<string>();
  function collectSections(items: typeof lesson.toc) {
    for (const item of items) {
      const id = decodeURIComponent(item.url.replace(/^#/, ''));
      if (sections.has(id)) report(slug, `trùng mục ${id}`);
      sections.add(id);
      collectSections(item.items);
    }
  }
  collectSections(lesson.toc);

  const slideIds = new Set<string>();
  for (const slide of presentation) {
    if (slideIds.has(slide.id)) report(slug, `trùng màn chiếu ${slide.id}`);
    if (!sections.has(slide.section)) report(slug, `màn ${slide.id} tham chiếu mục không tồn tại: ${slide.section}`);
    if (slide.figure && !figureIds.has(slide.figure)) report(slug, `màn ${slide.id} tham chiếu hình không tồn tại: ${slide.figure}`);
    slideIds.add(slide.id);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Đã kiểm tra ${lessons.length} bài, liên kết nguồn, hình và màn chiếu.`);
}
