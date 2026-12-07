// Kiểm thử dữ liệu bài tập ngữ pháp N1 (đợt 1A): khóa theo id mẫu n1-shiori-NN, cấu trúc từng câu, câu sắp xếp.
import assert from 'node:assert/strict';
import { EXERCISES_N1 } from '../src/data/grammar-exercises-n1.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const entries = Object.entries(EXERCISES_N1);
const chars = (s) => [...s].sort().join('');

t('khóa đúng dạng id n1-shiori-NN, không trùng và đủ 63 mẫu (đợt 1A–3A)', () => {
  assert.equal(entries.length, 63);
  const ids = entries.map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.match(id, /^n1-shiori-\d{1,2}$/, id));
  for (let i = 1; i <= 63; i++) assert.ok(EXERCISES_N1['n1-shiori-' + i], 'thiếu mẫu ' + i);
});

t('câu điền từ không dùng options; câu sắp xếp không có 。 ở cuối', () => {
  entries.forEach(([id, list]) => list.forEach((ex, k) => {
    const at = id + '#' + (k + 1);
    if (ex.type === 'fill') assert.equal(ex.options, undefined, at + ' có options');
    if (ex.type === 'order') assert.ok(!ex.sentence.endsWith('。'), at + ' còn 。 ở cuối');
  }));
});

// Có một hoán vị của words (mọi mảnh đều dùng đúng một lần) ghép thành đúng sentence.
const permutations = (arr) => arr.length <= 1 ? [arr] : arr.flatMap((x, i) =>
  permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).map((rest) => [x, ...rest]));

t('sắp xếp: có hoán vị 100% của words ghép thành đúng sentence, 4–6 mảnh', () => {
  entries.forEach(([id, list]) => list.filter((e) => e.type === 'order').forEach((ex, k) => {
    const at = id + ' order#' + (k + 1);
    assert.ok(ex.words.length >= 4 && ex.words.length <= 6, at + ' có ' + ex.words.length + ' mảnh');
    assert.ok(permutations(ex.words).some((p) => p.join('') === ex.sentence), at + ': không có hoán vị nào khớp sentence');
  }));
});

t('mỗi mẫu có đúng 4 câu theo thứ tự mcq, fill, mcq, order', () => {
  entries.forEach(([id, list]) => {
    assert.deepEqual(list.map((e) => e.type), ['mcq', 'fill', 'mcq', 'order'], id);
  });
});

t('mỗi câu có loại hợp lệ, đề và giải thích tiếng Việt', () => {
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

t('điền từ: có chỗ trống （　） toàn phần, đáp án nằm trong accept, không rỗng', () => {
  entries.forEach(([id, list]) => list.filter((e) => e.type === 'fill').forEach((ex, k) => {
    const at = id + ' fill#' + (k + 1);
    assert.ok(ex.q.includes('（　）'), at + ' thiếu chỗ trống');
    assert.ok(ex.answer && ex.answer.trim().length > 0, at);
    assert.ok((ex.accept || [ex.answer]).includes(ex.answer), at + ' accept không chứa answer');
  }));
});

t('sắp xếp: các mảnh ghép đủ thành câu, không có sẵn đúng thứ tự, 4–7 mảnh', () => {
  entries.forEach(([id, list]) => list.filter((e) => e.type === 'order').forEach((ex, k) => {
    const at = id + ' order#' + (k + 1);
    assert.equal(chars(ex.words.join('')), chars(ex.sentence), at + ': mảnh không khớp câu');
    assert.notEqual(ex.words.join(''), ex.sentence, at + ': mảnh đã nằm sẵn đúng thứ tự');
    assert.ok(ex.words.length >= 4 && ex.words.length <= 7, at);
  }));
});

t('mỗi mẫu có đủ cả trắc nghiệm lẫn câu thực hành (điền từ hoặc sắp xếp)', () => {
  entries.forEach(([id, list]) => {
    assert.ok(list.some((e) => e.type === 'mcq'), id + ' thiếu mcq');
    assert.ok(list.some((e) => e.type === 'fill' || e.type === 'order'), id + ' thiếu fill/order');
  });
});
