// Kiểm thử: câu "Phân biệt" bị bỏ qua khi điểm khác biệt trùng với mục khác, và khi mục không có điểm khác biệt.
import assert from 'node:assert/strict';
import * as G from '../src/features/grammar-review.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const rng = () => 0.5;
const A = { key: 'a', name: '〜おかげで', meaning: 'nhờ', example: '先生のおかげ', connection: 'V+おかげで', difference: 'Tích cực' };
const B = { key: 'b', name: '〜せいで', meaning: 'tại vì', example: '雨のせいで', connection: 'V+せいで', difference: 'tiêu cực' };
const BDUP = { ...B, key: 'b2', difference: '  tích   CỰC ' };
const C = { key: 'c', name: '〜ために', meaning: 'để', example: '勉強するために', connection: 'V+ために', difference: '' };
const D = { key: 'd', name: '〜ばかり', meaning: 'chỉ', example: '遊んでばかり', connection: 'V+ばかり', difference: 'Khác D', };

t('mục có điểm khác biệt riêng vẫn tạo được câu phân biệt', () => {
  assert.ok(G.buildQuestion(D, 'distinguish', [A, B, D], 'normal', rng));
});

t('mục không có điểm khác biệt không tạo câu phân biệt', () => {
  assert.equal(G.buildQuestion(C, 'distinguish', [A, B, C], 'normal', rng), null);
});

t('mục có điểm khác biệt trùng (không phân biệt hoa thường, khoảng trắng) với mục khác bị bỏ qua', () => {
  assert.equal(G.buildQuestion(A, 'distinguish', [A, BDUP], 'normal', rng), null);
});

t('kindsFor không đưa "distinguish" vào khi bị trùng', () => {
  assert.equal(G.kindsFor(A, 'single', [A, BDUP], 'normal').includes('distinguish'), false);
});

console.log(`\n${pass} kiểm thử chốt câu phân biệt đạt`);
