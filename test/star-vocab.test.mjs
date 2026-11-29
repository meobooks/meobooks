// Kiểm thử đưa từ vựng sang sổ "Sổ !" (src/features/star-vocab.js) và nối nút vào app.js / PageRead / ReadView.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { addRowsToStar, STAR_NB_ID, STAR_PAGE_ID } from '../src/features/star-vocab.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const NOW = '2026-11-29T04:00:00.000Z';

const word = (id, w) => ({ id, word: w, reading: '', meaning: 'nghĩa ' + w });

t('lần đầu: tạo sổ "Sổ !" và trang từ vựng rồi thêm từ', () => {
  const r = addRowsToStar({ pages: [], notebooks: [], rows: [word('a', '猫')], nowIso: NOW, idSeed: 1 });
  assert.equal(r.added, 1);
  assert.equal(r.notebooks.length, 1);
  assert.equal(r.notebooks[0].id, STAR_NB_ID);
  assert.equal(r.notebooks[0].title, 'Sổ !');
  const pg = r.pages.find((p) => p.id === STAR_PAGE_ID);
  assert.equal(pg.notebookId, STAR_NB_ID);
  assert.equal(pg.type, 'vocabulary');
  assert.equal(pg.vocabRows.length, 1);
  assert.equal(pg.vocabRows[0].word, '猫');
  assert.equal(pg.vocabRows[0].id, 'star-a-1-0');
});

t('từ trùng (cùng word) không được thêm lại, từ mới được đặt lên đầu', () => {
  const first = addRowsToStar({ pages: [], notebooks: [], rows: [word('a', '猫')], nowIso: NOW, idSeed: 1 });
  const second = addRowsToStar({ pages: first.pages, notebooks: first.notebooks, rows: [word('a', '猫'), word('b', '犬')], nowIso: NOW, idSeed: 2 });
  assert.equal(second.added, 1);
  const rows = second.pages.find((p) => p.id === STAR_PAGE_ID).vocabRows;
  assert.deepEqual(rows.map((x) => x.word), ['犬', '猫']);
});

t('gửi toàn bộ từ đã có thì added = 0 và dữ liệu không đổi', () => {
  const first = addRowsToStar({ pages: [], notebooks: [], rows: [word('a', '猫')], nowIso: NOW, idSeed: 1 });
  const again = addRowsToStar({ pages: first.pages, notebooks: first.notebooks, rows: [word('a', '猫')], nowIso: NOW, idSeed: 2 });
  assert.equal(again.added, 0);
  assert.equal(again.pages, first.pages);
});

t('không có từ nào thì không tạo sổ', () => {
  const r = addRowsToStar({ pages: [], notebooks: [], rows: [], nowIso: NOW });
  assert.equal(r.added, 0);
  assert.equal(r.notebooks.length, 0);
  assert.equal(r.pages.length, 0);
});

t('không đổi mảng đầu vào', () => {
  const pages = [];
  const notebooks = [];
  addRowsToStar({ pages, notebooks, rows: [word('a', '猫')], nowIso: NOW });
  assert.equal(pages.length, 0);
  assert.equal(notebooks.length, 0);
});

t('app.js import addRowsToStar, có sendToStar và truyền onSendStar xuống ReadView', () => {
  const s = read('src/ui/app.js');
  assert.ok(s.includes("import { addRowsToStar } from '../features/star-vocab.js';"));
  assert.ok(s.includes('const sendToStar=rows=>{'));
  assert.ok(s.includes('onSyncVocab:rows=>syncNotebookRowsToVocab(rows),onSendStar:sendToStar})'));
});

t('read-view.js và page-read.js nhận và hiển thị onSendStar', () => {
  const rv = read('src/ui/read-view.js');
  assert.ok(rv.includes('onFav, onSyncVocab, onSendStar })'));
  assert.ok(rv.includes("onSendStar: k.type === 'vocabulary' ? onSendStar : null"));
  const pr = read('src/ui/page-read.js');
  assert.ok(pr.includes('function PageRead({page:p,defFont,onSyncVocab,onSendStar,compact})'));
  assert.ok(pr.includes('"✓ Sổ !"'));
});

console.log(`\n${pass} kiểm thử star-vocab đã pass`);
