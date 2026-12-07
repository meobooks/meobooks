// Kiểm thử dữ liệu bài tập ngữ pháp N2: khóa theo id mẫu trong roadmap_lessons, cấu trúc từng câu, độ đa dạng, câu sắp xếp.
import assert from 'node:assert/strict';
import { EXERCISES_N2 } from '../src/data/grammar-exercises-n2.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const entries = Object.entries(EXERCISES_N2);
const chars = (s) => [...s].sort().join('');

t('khóa đúng dạng id n2-shinkanzen-NN và không trùng', () => {
  assert.ok(entries.length >= 21);
  entries.forEach(([id]) => assert.match(id, /^n2-shinkanzen-\d{2,3}$/, id));
});

t('mẫu 01 giữ nguyên 6 câu; các mẫu khác có 3–4 câu', () => {
  assert.equal(EXERCISES_N2['n2-shinkanzen-01'].length, 6);
  entries.filter(([id]) => id !== 'n2-shinkanzen-01').forEach(([id, list]) => {
    assert.ok(list.length >= 3 && list.length <= 4, id + ' có ' + list.length + ' câu');
  });
});

t('mỗi mẫu có ít nhất 2 dạng câu khác nhau', () => {
  entries.forEach(([id, list]) => assert.ok(new Set(list.map((e) => e.type)).size >= 2, id));
});

t('mỗi câu có đề, giải thích tiếng Việt và loại hợp lệ', () => {
  entries.forEach(([id, list]) => list.forEach((ex, k) => {
    const at = id + '#' + (k + 1);
    assert.ok(['mcq', 'fill', 'order'].includes(ex.type), at);
    assert.ok(typeof ex.q === 'string' && ex.q.length > 5, at + ' thiếu đề');
    assert.ok(typeof ex.why === 'string' && ex.why.length > 10, at + ' thiếu giải thích');
  }));
});

t('trắc nghiệm: đáp án hợp lệ, các lựa chọn không trùng nhau', () => {
  entries.forEach(([id, list]) => list.filter((e) => e.type === 'mcq').forEach((ex, k) => {
    const at = id + ' mcq#' + (k + 1);
    assert.ok(ex.options.length >= 2 && ex.options.length <= 4, at);
    assert.equal(new Set(ex.options).size, ex.options.length, at + ' có lựa chọn trùng');
    assert.ok(Number.isInteger(ex.answer) && ex.answer >= 0 && ex.answer < ex.options.length, at);
  }));
});

t('điền từ: có chỗ trống （　）, đáp án nằm trong accept, không rỗng', () => {
  entries.forEach(([id, list]) => list.filter((e) => e.type === 'fill').forEach((ex, k) => {
    const at = id + ' fill#' + (k + 1);
    assert.ok(ex.q.includes('（　）'), at + ' thiếu chỗ trống');
    assert.ok(ex.answer && ex.answer.trim().length > 0, at);
    assert.ok((ex.accept || [ex.answer]).includes(ex.answer), at + ' accept không chứa answer');
  }));
});

t('sắp xếp: các mảnh ghép đủ thành câu, không có sẵn đúng thứ tự', () => {
  entries.forEach(([id, list]) => list.filter((e) => e.type === 'order').forEach((ex, k) => {
    const at = id + ' order#' + (k + 1);
    assert.equal(chars(ex.words.join('')), chars(ex.sentence), at + ': mảnh không khớp câu');
    assert.notEqual(ex.words.join(''), ex.sentence, at + ': mảnh đã nằm sẵn đúng thứ tự');
    assert.ok(ex.words.length >= 4 && ex.words.length <= 7, at);
  }));
});

t('mỗi mẫu thêm mới có đủ cả trắc nghiệm lẫn câu thực hành (điền từ hoặc sắp xếp)', () => {
  entries.filter(([id]) => id !== 'n2-shinkanzen-01').forEach(([id, list]) => {
    assert.ok(list.some((e) => e.type === 'mcq'), id + ' thiếu mcq');
    assert.ok(list.some((e) => e.type === 'fill' || e.type === 'order'), id + ' thiếu fill/order');
  });
});
