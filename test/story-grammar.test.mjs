// Interactive Grammar: annotation tường minh, liên kết theo Grammar ID, không đụng dữ liệu học.
// Dữ liệu trong file này là dữ liệu giả, id "t-*" không thuộc kho ngữ pháp.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { parseAnnotated, buildInventory, auditChapter, toggleOpen, cardPlacement } from '../src/features/story-grammar.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const books = [{ id: 'b', level: 'n1' }];
const row = { id: 't-1', book_id: 'b', title: '〜テスト', fields: { meaning: 'nghĩa', connection: 'nối' } };

t('đánh dấu đúng phạm vi, văn bản người đọc thấy không còn ký hiệu', () => {
  const r = parseAnnotated('前{{t-1|テスト}}中{{t-2|別}}後');
  assert.equal(r.plain, '前テスト中別後');
  assert.deepEqual(r.errors, []);
  for (const s of r.segments) assert.equal(r.plain.slice(s.start, s.end), s.text);
  assert.deepEqual(r.segments.filter((s) => s.type === 'grammar').map((s) => s.id), ['t-1', 't-2']);
});

t('chữ trùng cấu trúc nhưng không đánh dấu thì không tương tác', () => {
  const r = parseAnnotated('テストと{{t-1|テスト}}');
  assert.equal(r.segments.filter((s) => s.type === 'grammar').length, 1);
});

t('đánh dấu hỏng được báo lỗi', () => {
  assert.equal(parseAnnotated('{{|chữ}}').errors.length, 1);
  assert.equal(parseAnnotated('{{t-1|}}').errors.length, 1);
  assert.equal(parseAnnotated('{{t-1|chưa khép').errors.length, 1);
});

t('kho lấy nguyên dữ liệu bài gốc, bỏ qua bài không phải ngữ pháp, cập nhật theo bài gốc', () => {
  const inv = buildInventory([row, { id: 't-vocab', title: 'từ vựng' }], books);
  assert.equal(inv.size, 1);
  assert.equal(inv.get('t-1').meaning, 'nghĩa');
  assert.equal(inv.get('t-1').level, 'N1');
  const next = buildInventory([{ ...row, fields: { ...row.fields, meaning: 'nghĩa mới' } }], books);
  assert.equal(next.get('t-1').meaning, 'nghĩa mới');
});

t('audit: đếm lần dùng, báo id thiếu và trường thiếu', () => {
  const a = auditChapter(['{{t-1|a}}{{t-1|b}}', '{{t-9|c}}'], buildInventory([row], books));
  assert.deepEqual(a.used, { 't-1': 2, 't-9': 1 });
  assert.deepEqual(a.missingIds, ['t-9']);
  assert.deepEqual(a.incomplete, [{ id: 't-1', fields: ['context', 'example', 'translation'] }]);
});

t('bấm lại thì đóng, bấm vị trí khác thì chuyển', () => {
  const a = { key: 'a', id: 't-1' };
  const b = { key: 'b', id: 't-1' };
  assert.equal(toggleOpen(null, a), a);
  assert.equal(toggleOpen(a, { ...a }), null);
  assert.equal(toggleOpen(a, b), b);
});

t('thẻ nằm ở nửa đối diện cụm từ', () => {
  assert.equal(cardPlacement(100, 120, 800), 'bottom');
  assert.equal(cardPlacement(700, 720, 800), 'top');
});

t('không gọi Supabase, không lưu, không phát sự kiện học tập, không cuộn trang', () => {
  const s = read('src/ui/annotated-story.js') + read('src/features/story-grammar.js');
  assert.ok(!/supabase\.|localStorage|dispatchEvent|scrollIntoView|scrollTo\(/.test(s));
  assert.ok(s.includes('preventScroll: true'));
});
