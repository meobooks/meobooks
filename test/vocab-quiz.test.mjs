// Kiểm thử kiểm tra từ vựng hai chiều (Từ → Nghĩa, Nghĩa → Từ) trong trang ghi chép.
// Logic nằm ở src/features/vocab-quiz.js; giao diện gắn vào PageRead trong src/ui/page-read.js.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { normQ, quizOk, quizExpected, quizScore } from '../src/features/vocab-quiz.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const row = { id: 'r1', word: '学生', reading: 'がくせい', meaning: 'học sinh; sinh viên' };

t('normQ bỏ dấu, khoảng trắng, dấu câu và viết thường', () => {
  assert.equal(normQ('  Học Sinh! '), 'hocsinh');
  assert.equal(normQ('Sinh viên.'), 'sinhvien');
  assert.equal(normQ(undefined), '');
});

t('Từ → Nghĩa chấp nhận nghĩa đầy đủ hoặc từng nghĩa tách bằng ; , / 、', () => {
  assert.equal(quizOk(row, 'w2m', 'học sinh; sinh viên'), true);
  assert.equal(quizOk(row, 'w2m', 'sinh viên'), true);
  assert.equal(quizOk(row, 'w2m', 'Học Sinh'), true);
  assert.equal(quizOk(row, 'w2m', 'giáo viên'), false);
  assert.equal(quizOk(row, 'w2m', ''), false);
});

t('Nghĩa → Từ chấp nhận chữ Nhật hoặc cách đọc', () => {
  assert.equal(quizOk(row, 'm2w', '学生'), true);
  assert.equal(quizOk(row, 'm2w', 'がくせい'), true);
  assert.equal(quizOk(row, 'm2w', '先生'), false);
  assert.equal(quizOk({ word: '猫', meaning: 'mèo' }, 'm2w', 'nekoo'), false);
});

t('quizExpected trả đáp án đúng theo chiều', () => {
  assert.equal(quizExpected(row, 'w2m'), 'học sinh; sinh viên');
  assert.equal(quizExpected(row, 'm2w'), '学生');
  assert.equal(quizExpected({ word: 'x' }, 'w2m'), '');
});

t('quizScore đếm số câu đúng, bỏ qua câu chưa trả lời', () => {
  const rows = [
    { id: 'a', word: '猫', meaning: 'mèo' },
    { id: 'b', word: '犬', meaning: 'chó' },
    { id: 'c', word: '鳥', meaning: 'chim' },
  ];
  assert.equal(quizScore(rows, 'm2w', { a: '猫', b: 'sai' }), 1);
  assert.equal(quizScore(rows, 'w2m', { a: 'mèo', b: 'chó', c: 'chim' }), 3);
  assert.equal(quizScore(rows, 'w2m', undefined), 0);
});

t('page-read.js dùng quiz đã tách và có hai nút chọn chiều', () => {
  const s = read('src/ui/page-read.js');
  assert.ok(s.includes("import { quizOk, quizExpected, quizScore } from '../features/vocab-quiz.js';"));
  assert.ok(s.includes('const [quiz,setQuiz]=React.useState({mode:null,ans:{},checked:false});'));
  assert.ok(s.includes('"🧠 Kiểm tra từ vựng:"'));
  assert.ok(s.includes('qBtn("Từ → Nghĩa"'));
  assert.ok(s.includes('qBtn("Nghĩa → Từ"'));
  assert.ok(s.includes('rows.length>0&&E("div",null,qBar,quiz.mode?qTable:'));
});

console.log(`\n${pass} kiểm thử vocab-quiz đã pass`);
