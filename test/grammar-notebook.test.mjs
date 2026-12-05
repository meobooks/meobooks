// Kiểm thử ngữ pháp ghi trong sổ tay đưa vào Grammar Review (src/features/grammar-review.js).
import assert from 'node:assert/strict';
import * as G from '../src/features/grammar-review.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };

const page = (id, title, grammarList) => ({ id, title, type: 'grammar', grammarList });
const entry = (id, structure, extra = {}) => ({ id, structure, meaning: 'nghĩa ' + id, example: 'ví dụ ' + id, ...extra });

t('mục sổ tay map đúng các trường (commonMistake→mistake, memoryTip→tip)', () => {
  const it = G.itemFromNotebook(page('p1', 'Sổ N2', []), entry('g1', '〜おかげで', { commonMistake: 'lỗi', memoryTip: 'mẹo' }));
  assert.equal(it.key, 'nb:p1:g1');
  assert.equal(it.source, 'notebook');
  assert.equal(it.name, '〜おかげで');
  assert.equal(it.bookTitle, 'Sổ N2');
  assert.equal(it.mistake, 'lỗi');
  assert.equal(it.tip, 'mẹo');
});

t('thêm mục mới từ các trang có grammarList, bỏ qua thẻ thiếu cấu trúc', () => {
  const pages = [page('p1', 'Sổ', [entry('g1', '〜ために'), entry('g2', '   ')]), page('p2', 'Trống')];
  const r = G.syncNotebookGrammar({}, pages, 0);
  assert.equal(r.changed, true);
  assert.equal(r.added, 1);
  assert.deepEqual(Object.keys(r.bank), ['nb:p1:g1']);
});

t('không đổi gì khi nội dung giống nhau', () => {
  const pages = [page('p1', 'Sổ', [entry('g1', '〜ために')])];
  const first = G.syncNotebookGrammar({}, pages, 0);
  const again = G.syncNotebookGrammar(first.bank, pages, 0);
  assert.equal(again.changed, false);
  assert.equal(again.bank, first.bank);
});

t('cập nhật khi sửa thẻ trong sổ', () => {
  const first = G.syncNotebookGrammar({}, [page('p1', 'Sổ', [entry('g1', '〜ために')])], 0);
  const r = G.syncNotebookGrammar(first.bank, [page('p1', 'Sổ', [entry('g1', '〜ために', { meaning: 'mới' })])], 0);
  assert.equal(r.updated, 1);
  assert.equal(r.bank['nb:p1:g1'].meaning, 'mới');
});

t('xóa mục khi thẻ bị xóa khỏi sổ, nhưng giữ mục đồng bộ từ bài học', () => {
  const bank = { ...G.syncNotebookGrammar({}, [page('p1', 'Sổ', [entry('g1', '〜ために'), entry('g2', '〜ばかり')])], 0).bank,
    'rm:l1': { key: 'rm:l1', lessonId: 'l1', name: 'x' } };
  const r = G.syncNotebookGrammar(bank, [page('p1', 'Sổ', [entry('g1', '〜ために')])], 0);
  assert.equal(r.changed, true);
  assert.equal(r.bank['nb:p1:g2'], undefined);
  assert.ok(r.bank['nb:p1:g1']);
  assert.ok(r.bank['rm:l1']);
});

t('không xóa gì khi pages chưa tải (không phải mảng)', () => {
  const bank = G.syncNotebookGrammar({}, [page('p1', 'Sổ', [entry('g1', '〜ために')])], 0).bank;
  const r = G.syncNotebookGrammar(bank, undefined, 0);
  assert.equal(r.changed, false);
  assert.ok(r.bank['nb:p1:g1']);
});

t('syncBank không đánh dấu mất nguồn cho mục từ sổ tay', () => {
  const bank = G.syncNotebookGrammar({}, [page('p1', 'Sổ', [entry('g1', '〜ために')])], 0).bank;
  const r = G.syncBank(bank, [{ id: 'lx', title: 'x', fields: { meaning: 'm' } }], [], { lx: true }, 0);
  assert.equal(r.bank['nb:p1:g1'].sourceMissing, undefined);
});

console.log(`\n${pass} kiểm thử ngữ pháp sổ tay đạt`);
