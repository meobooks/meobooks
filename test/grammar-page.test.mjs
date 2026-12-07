// Kiểm thử Trang ngữ pháp N2: logic thuần (src/features/grammar-page.js) và dữ liệu mẫu (src/data/grammar-n2.js).
import assert from 'node:assert/strict';
import * as P from '../src/features/grammar-page.js';
import { GRAMMAR_N2 } from '../src/data/grammar-n2.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };

const L = GRAMMAR_N2;
const run = (state, ...actions) => actions.reduce((s, a) => P.reduce(s, a, L), state);
const mcqKey = P.exKey(0, 0);
const fillKey = P.exKey(0, 2);
const orderKey = P.exKey(0, 4);

t('clampIndex giữ chỉ số trong khoảng hợp lệ', () => {
  assert.equal(P.clampIndex(-3, 5), 0);
  assert.equal(P.clampIndex(9, 5), 4);
  assert.equal(P.clampIndex('2', 5), 2);
  assert.equal(P.clampIndex(0, 0), 0);
});

t('prev/next không vượt biên', () => {
  let s = P.initialState();
  s = run(s, { type: 'prev' });
  assert.equal(s.idx, 0);
  s = run(s, { type: 'next' });
  assert.equal(s.idx, 0); // chỉ có 1 mẫu
  assert.equal(P.reduce(s, { type: 'goto', i: 99 }, L).idx, 0);
});

t('chuyển tab và reveal nghĩa tiếng Việt', () => {
  let s = run(P.initialState(), { type: 'tab', tab: 'practice' });
  assert.equal(s.tab, 'practice');
  assert.equal(run(s, { type: 'tab', tab: 'bogus' }).tab, 'practice');
  s = run(s, { type: 'reveal', key: '0-0' });
  assert.equal(s.revealed['0-0'], true);
  s = run(s, { type: 'reveal', key: '0-0' });
  assert.equal(s.revealed['0-0'], false);
});

t('trắc nghiệm: chọn đúng thì ok, chọn sai thì không; đã chọn rồi thì khóa', () => {
  let s = run(P.initialState(), { type: 'choose', key: mcqKey, value: 1 });
  assert.equal(s.done[mcqKey].ok, false);
  s = run(s, { type: 'choose', key: mcqKey, value: 0 }); // bị bỏ qua
  assert.equal(s.done[mcqKey].value, 1);
  const right = run(P.initialState(), { type: 'choose', key: mcqKey, value: 0 });
  assert.equal(right.done[mcqKey].ok, true);
});

t('điền từ: đáp án có khoảng trắng vẫn được chấp nhận; rỗng thì không chấm', () => {
  let s = run(P.initialState(), { type: 'fill', key: fillKey });
  assert.equal(s.done[fillKey], undefined);
  s = run(s, { type: 'draft', key: fillKey, value: '  際 に ' }, { type: 'fill', key: fillKey });
  assert.equal(s.done[fillKey].ok, true);
  const wrong = run(P.initialState(), { type: 'draft', key: fillKey, value: '時' }, { type: 'fill', key: fillKey });
  assert.equal(wrong.done[fillKey].ok, false);
});

t('điền từ: nhập sau khi đã chấm thì không đổi nữa', () => {
  const s = run(P.initialState(), { type: 'draft', key: fillKey, value: '際' }, { type: 'fill', key: fillKey }, { type: 'draft', key: fillKey, value: 'x' });
  assert.equal(s.drafts[fillKey], '際');
});

t('sắp xếp: thêm/bỏ mảnh, kiểm tra đúng và sai', () => {
  const ex = L[0].exercises[4];
  // Thứ tự đúng theo chỉ số mảnh: メールを(3) 送った(4) 際に、(2) 添付ファイルを(0) 確認しました。(1)
  const correct = [3, 4, 2, 0, 1];
  let s = P.initialState();
  for (const v of correct) s = run(s, { type: 'pick', key: orderKey, value: v });
  assert.deepEqual(P.poolOf(ex.words, s.order[orderKey]), []);
  s = run(s, { type: 'checkOrder', key: orderKey });
  assert.equal(s.done[orderKey].ok, true);

  let w = run(P.initialState(), { type: 'pick', key: orderKey, value: 0 }, { type: 'pick', key: orderKey, value: 1 });
  w = run(w, { type: 'unpick', key: orderKey, value: 0 }, { type: 'checkOrder', key: orderKey });
  assert.equal(w.done[orderKey].ok, false);
  assert.deepEqual(w.order[orderKey], [1]);
});

t('checkOrder khi chưa xếp mảnh nào thì không chấm; pick không trùng', () => {
  let s = run(P.initialState(), { type: 'checkOrder', key: orderKey });
  assert.equal(s.done[orderKey], undefined);
  s = run(s, { type: 'pick', key: orderKey, value: 2 }, { type: 'pick', key: orderKey, value: 2 });
  assert.deepEqual(s.order[orderKey], [2]);
});

t('làm lại câu: xóa kết quả, mảnh đã xếp và nội dung đang nhập', () => {
  let s = run(P.initialState(),
    { type: 'draft', key: fillKey, value: '際' }, { type: 'fill', key: fillKey },
    { type: 'pick', key: orderKey, value: 0 });
  s = run(s, { type: 'retry', key: fillKey }, { type: 'retry', key: orderKey });
  assert.equal(s.done[fillKey], undefined);
  assert.equal(s.drafts[fillKey], undefined);
  assert.equal(s.order[orderKey], undefined);
});

t('scoreOf đếm đúng số câu đúng trên tổng số câu', () => {
  let s = run(P.initialState(), { type: 'choose', key: mcqKey, value: 0 }, { type: 'choose', key: P.exKey(0, 1), value: 0 });
  assert.deepEqual(P.scoreOf(0, L[0].exercises, s.done), { correct: 1, total: 6 });
});

t('answerText trả đúng đáp án cho từng loại bài', () => {
  const [mcq, , fill, , order] = L[0].exercises;
  assert.equal(P.answerText(mcq), 'の');
  assert.equal(P.answerText(fill), '際に');
  assert.equal(P.answerText(order), 'メールを送った際に、添付ファイルを確認しました。');
});

t('dữ liệu mẫu: đáp án trắc nghiệm nằm trong danh sách lựa chọn', () => {
  for (const g of L) for (const ex of g.exercises.filter((e) => e.type === 'mcq')) {
    assert.ok(ex.answer >= 0 && ex.answer < ex.options.length, ex.q);
  }
});

t('dữ liệu mẫu: điền từ có đáp án trong danh sách chấp nhận', () => {
  for (const g of L) for (const ex of g.exercises.filter((e) => e.type === 'fill')) {
    assert.ok((ex.accept || [ex.answer]).includes(ex.answer), ex.q);
  }
});

t('dữ liệu mẫu: mọi câu sắp xếp đều ghép được đúng câu đích bằng một hoán vị', () => {
  const perms = (arr) => (arr.length <= 1 ? [arr] : arr.flatMap((x, i) =>
    perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p])));
  for (const g of L) for (const ex of g.exercises.filter((e) => e.type === 'order')) {
    const idx = ex.words.map((_, i) => i);
    const ok = perms(idx).some((p) => P.buildSentence(ex.words, p) === ex.sentence);
    assert.ok(ok, ex.sentence);
  }
});

t('dữ liệu mẫu: mỗi mẫu có đủ cách kết hợp, ví dụ và ghi chú', () => {
  for (const g of L) {
    assert.ok(g.forms.length > 0);
    assert.ok(g.examples.every((e) => e.ja && e.vi));
    for (const key of ['context', 'mistakes', 'similar', 'diff', 'tip']) assert.ok(g.notes[key], key);
  }
});

console.log(`\n${pass} kiểm thử đã qua.`);
