import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const lessons = JSON.parse(await readFile('.velite/lessons.json', 'utf8'));
const md14 = lessons.filter((lesson) => lesson.moduleCode === 'MĐ 14');
const expected = Array.from({ length: 10 }, (_, index) => 'MĐ 14.' + String(index + 1).padStart(2, '0'));
assert.deepEqual(md14.map(({ lessonCode }) => lessonCode).sort(), expected, 'Cần đủ mười bài MĐ 14');

const local = 'http://127.0.0.1:4187';
const origin = process.argv[2] ?? local;
const running = process.argv[2] ? undefined : spawn(process.execPath, [
  'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '4187',
], { stdio: 'inherit' });

async function open(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200, path);
  return response.text();
}

try {
  if (running) {
    for (let attempt = 0; ; attempt++) {
      try {
        await open('/giao-trinh');
        break;
      } catch (error) {
        if (attempt === 24 || running.exitCode !== null) throw error;
        await delay(600);
      }
    }
  }
  const catalog = await open('/giao-trinh');
  for (const lesson of md14) {
    const path = '/giao-trinh/' + lesson.slug;
    assert.ok(catalog.includes(path), 'Thiếu liên kết ' + path);
    assert.ok(lesson.presentation.length >= 5, 'Thiếu màn chiếu ' + lesson.lessonCode);
    const html = await open(path);
    assert.ok(html.includes(lesson.lessonCode) && html.includes('Trình chiếu'), path);
    for (const slide of lesson.presentation) assert.ok(html.includes(slide.id), slide.id);
    const start = html.indexOf('id="nội-dung-giáo-trình"');
    assert.notEqual(start, -1, 'Thiếu nội dung số hóa ' + lesson.lessonCode);
    const end = html.indexOf('</article>', start);
    assert.notEqual(end, -1, 'Thiếu phần bài đọc ' + lesson.lessonCode);
    const tables = [...html.slice(start, end).split('<h2')[0].matchAll(/<table[\s>]/g)].length;
    assert.equal(tables, lesson.source.tables, 'Số bảng Word của ' + lesson.lessonCode);
    console.log(lesson.lessonCode + ' OK · ' + lesson.presentation.length + ' màn chiếu · ' + tables + ' bảng');
  }
} finally {
  running?.kill();
}
