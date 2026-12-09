// Chuyển dữ liệu Supabase của truyện sang dạng Story Library/Reader: lọc published, sắp chương, tách đoạn.
import assert from 'node:assert/strict';
import { toStorySeries, chapterParagraphs } from '../src/features/story-data.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };

const series = [
  { id: 's1', slug: 'a', title_ja: 'A', title_vi: 'Series A', genre: 'slice', level: 'n2', sort: 2, status: 'published' },
  { id: 's2', slug: 'b', title_ja: 'B', title_vi: null, genre: null, level: 'n1', sort: 1, status: 'published' },
  { id: 's3', slug: 'c', title_ja: 'C', title_vi: 'Nháp', genre: null, level: 'mixed', sort: 0, status: 'draft' },
  { id: 's4', slug: 'd', title_ja: 'D', title_vi: 'Trống', genre: null, level: 'n2', sort: 3, status: 'published' },
];
const chapters = [
  { id: 'c2', series_id: 's1', chapter_number: 2, title_vi: 'Chương hai', title_ja: '二', body_ja: 'x', status: 'published' },
  { id: 'c1', series_id: 's1', chapter_number: 1, title_vi: '', title_ja: '一', body_ja: 'y', status: 'published' },
  { id: 'c3', series_id: 's1', chapter_number: 3, title_vi: 'Nháp', title_ja: '三', body_ja: 'z', status: 'draft' },
  { id: 'c4', series_id: 's2', chapter_number: 1, title_vi: null, title_ja: null, body_ja: 'w', status: 'published' },
  { id: 'c5', series_id: 's3', chapter_number: 1, title_vi: 'Của series nháp', title_ja: '', body_ja: 'v', status: 'published' },
];

t('chỉ lấy series published có chương published, sắp theo sort', () => {
  const out = toStorySeries(series, chapters);
  assert.deepEqual(out.map((s) => s.id), ['s2', 's1']);
});

t('chương sắp theo chapter_number, bỏ chương draft', () => {
  const s1 = toStorySeries(series, chapters).find((s) => s.id === 's1');
  assert.deepEqual(s1.chapters.map((c) => c.id), ['c1', 'c2']);
});

t('tiêu đề: ưu tiên tiếng Việt, rồi tiếng Nhật, rồi số chương', () => {
  const out = toStorySeries(series, chapters);
  assert.equal(out.find((s) => s.id === 's1').title, 'Series A');
  assert.equal(out.find((s) => s.id === 's2').title, 'B');
  assert.equal(out.find((s) => s.id === 's2').chapters[0].title, 'Chương 1');
  assert.equal(out.find((s) => s.id === 's1').chapters[0].title, '一');
});

t('giữ chương gốc trong row, readCount khởi tạo 0', () => {
  const s1 = toStorySeries(series, chapters).find((s) => s.id === 's1');
  assert.equal(s1.chapters[1].row.body_ja, 'x');
  assert.equal(s1.readCount, 0);
});

t('đầu vào rỗng hoặc thiếu trả về mảng rỗng', () => {
  assert.deepEqual(toStorySeries(undefined, undefined), []);
  assert.deepEqual(toStorySeries([], []), []);
});

t('chapterParagraphs: tách dòng, bỏ dòng trống, cắt khoảng trắng', () => {
  assert.deepEqual(chapterParagraphs('  一行目 \r\n\r\n二行目\n'), ['一行目', '二行目']);
  assert.deepEqual(chapterParagraphs(null), []);
});

t('readCount = số chương đã đọc liên tiếp từ đầu; chương đã đọc sau một chương chưa đọc không được tính', () => {
  const done = new Set(['c1', 'c4']);
  const s1 = toStorySeries(series, chapters, done).find((s) => s.id === 's1');
  assert.equal(s1.readCount, 1);
  assert.equal(s1.chapters[0].completed, true);
  assert.equal(s1.chapters[1].completed, false);
  const s2 = toStorySeries(series, chapters, done).find((s) => s.id === 's2');
  assert.equal(s2.readCount, 1);
});

t('ảnh bìa series: cover lấy từ cover_path qua coverUrl; không có thì null', () => {
  const rows = [{ ...series[0], cover_path: 'a.webp' }, { ...series[1], cover_path: null }];
  const out = toStorySeries(rows, chapters, new Set(), (p) => 'https://x.test/' + p);
  assert.equal(out.find((s) => s.id === 's1').cover, 'https://x.test/story-covers/a.webp');
  assert.equal(out.find((s) => s.id === 's2').cover, null);
  assert.equal(toStorySeries(rows, chapters).find((s) => s.id === 's1').cover, null);
});
