// Kiểm thử hàm sửa thẻ ngữ pháp trong sổ tay từ Kho ngữ pháp.
import assert from 'node:assert/strict';
import * as G from '../src/features/grammar-review.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const pages = () => [
  { id: 'p:1', title: 'Sổ', grammarList: [{ id: 'g1', structure: '〜ために', meaning: 'để' }, { id: 'g2', structure: '〜ばかり', meaning: 'chỉ' }] },
  { id: 'p2', title: 'Khác', grammarList: [{ id: 'g1', structure: 'X', meaning: 'Y' }] },
];

t('notebookRefOf tách đúng khi id trang có dấu hai chấm', () => {
  assert.deepEqual(G.notebookRefOf({ key: 'nb:p:1:g1' }), { pageId: 'p:1', entryId: 'g1' });
  assert.equal(G.notebookRefOf({ key: 'rm:l1' }), null);
});

t('updateNotebookEntry chỉ sửa đúng thẻ trong đúng trang', () => {
  const src = pages();
  const out = G.updateNotebookEntry(src, 'p:1', 'g1', { meaning: 'mới', tip: 'mẹo' });
  assert.equal(out[0].grammarList[0].meaning, 'mới');
  assert.equal(out[0].grammarList[0].tip, 'mẹo');
  assert.equal(out[0].grammarList[1].meaning, 'chỉ');
  assert.equal(out[1].grammarList[0].meaning, 'Y'); // cùng id thẻ ở trang khác không bị đụng
  assert.equal(src[0].grammarList[0].meaning, 'để'); // dữ liệu gốc không bị đổi
});

t('sửa xong thì đồng bộ kho cập nhật đúng mục', () => {
  const first = G.syncNotebookGrammar({}, pages(), 0);
  const edited = G.updateNotebookEntry(pages(), 'p:1', 'g1', { meaning: 'mới' });
  const r = G.syncNotebookGrammar(first.bank, edited, 0);
  assert.equal(r.updated, 1);
  assert.equal(r.bank['nb:p:1:g1'].meaning, 'mới');
});

console.log(`\n${pass} kiểm thử sửa thẻ sổ tay đạt`);
