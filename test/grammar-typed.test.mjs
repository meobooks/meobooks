// Kiểm thử dạng bài gõ cấu trúc theo nghĩa (typeName) trong src/features/grammar-review.js.
import assert from 'node:assert/strict';
import * as G from '../src/features/grammar-review.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };

const item = { key: 'nb:p1:g1', lessonId: null, name: '〜おかげで / 〜せいで', meaning: 'Nhờ có… / Tại vì…', example: '先生のおかげで合格した。', connection: 'V + おかげで', difference: 'x' };
const q = G.buildQuestion(item, 'typeName', [item], 'normal', () => 0.5);

t('buildQuestion tạo câu gõ không có phương án', () => {
  assert.equal(q.typed, true);
  assert.equal(q.prompt, item.meaning);
  assert.deepEqual(q.options, []);
  assert.equal(q.answer, null);
});

t('chấp nhận đáp án đúng dù có hay không ký hiệu 〜, dấu cách', () => {
  assert.equal(G.isCorrect(q, 'おかげで'), true);
  assert.equal(G.isCorrect(q, '〜おかげで'), true);
  assert.equal(G.isCorrect(q, ' お かげで '), true);
  assert.equal(G.isCorrect(q, 'せいで'), true); // biến thể thứ hai của cùng mục
  assert.equal(G.isCorrect(q, '〜せいで'), true);
});

t('từ chối đáp án sai, rỗng, hoặc chỉ có ký hiệu', () => {
  assert.equal(G.isCorrect(q, 'ために'), false);
  assert.equal(G.isCorrect(q, ''), false);
  assert.equal(G.isCorrect(q, '〜'), false);
  assert.equal(G.isCorrect(q, null), false);
});

t('câu chọn đáp án cũ vẫn chấm theo id', () => {
  const mc = { id: 'q1', answer: 'o1', options: [] };
  assert.equal(G.isCorrect(mc, 'o1'), true);
  assert.equal(G.isCorrect(mc, 'o0'), false);
});

t('mục thiếu nghĩa hoặc tên không tạo câu gõ', () => {
  assert.equal(G.buildQuestion({ ...item, meaning: '' }, 'typeName', [item], 'normal', () => 0.5), null);
  assert.equal(G.buildQuestion({ ...item, name: '' }, 'typeName', [item], 'normal', () => 0.5), null);
});

t('phiên ôn từng ngữ pháp có dạng gõ khi mục đủ dữ liệu', () => {
  const kinds = G.kindsFor(item, 'single', [item], 'normal');
  assert.ok(kinds.includes('typeName'));
});

t('tổng kết chấm câu gõ đúng/sai', () => {
  const s = G.summarize([{ ...q, id: 'q1' }], { q1: 'おかげで' });
  assert.equal(s.correct, 1);
  const s2 = G.summarize([{ ...q, id: 'q1' }], { q1: 'ために' });
  assert.equal(s2.correct, 0);
});

console.log(`\n${pass} kiểm thử gõ ngữ pháp đạt`);

// Tên thẻ có nhiều dạng xuống dòng (ví dụ "~かと思うと\n～かと思ったら") phải nhận mỗi dạng là đúng
{
  const multi = { key: 'nb:p:g9', lessonId: null, name: '~かと思うと\n～かと思ったら', meaning: 'Cứ ngỡ...', example: '部屋が片付いたかと思うと', connection: 'Vた', difference: '' };
  const qm = G.buildQuestion(multi, 'typeName', [multi], 'normal', () => 0.5);
  assert.equal(G.isCorrect(qm, 'かと思うと'), true);
  assert.equal(G.isCorrect(qm, '～かと思ったら'), true);
  assert.equal(G.isCorrect(qm, 'かと思わない'), false);
  console.log('ok  tên nhiều dòng: mỗi dạng đều được nhận');
}
