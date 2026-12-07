// Kiểm thử mẫu ngữ pháp N2 trong Lantern Lane: ánh xạ roadmap_lessons -> mẫu, reducer, chấm bài, nối vào N2Roadmap.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as P from '../src/features/grammar-page.js';
import { EXERCISES_N2 } from '../src/data/grammar-exercises-n2.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// Hai dòng mẫu có cấu trúc giống hệt roadmap_lessons (quyển n2-shinkanzen)
const ROW_SAI = {
  id: 'n2-shinkanzen-01', book_id: 'n2-shinkanzen', title: '〜際(に)', note: '1. Thời điểm – Điều kiện – Trình tự', sort: 1,
  fields: {
    tip: 'Chữ Hán là 際 (TẾ).', context: 'Dùng nhiều trong văn viết, thông báo.',
    example: '日本へ留学する際、両親にカメラを買ってもらった。', meaning: 'Khi... / Nhân dịp...',
    mistake: 'Dùng 〜際に cho các hành động lặp lại hàng ngày (ví dụ: 毎日寝る際に).',
    similar: '〜とき (khi - dùng thông thường)',
    connection: 'Vる + 際(に)\nVた + 際(に)\nVている + 際(に)\nNの + 際(に)',
    difference: '〜ときは dùng cho mọi tình huống.',
    translation: 'Nhân dịp đi du học Nhật Bản, tôi đã được bố mẹ mua cho một chiếc máy ảnh.',
  },
};
const ROW_KOTO = {
  id: 'n2-shinkanzen-44', book_id: 'n2-shinkanzen', title: '〜ないことには', note: '1. Thời điểm – Điều kiện – Trình tự', sort: 44,
  fields: {
    tip: 'ないこと + には.', context: 'Văn nói và văn viết.', example: '実際にやってみないことには、わからない。',
    meaning: 'Nếu không... thì không thể...', mistake: '', similar: '',
    connection: 'Vない + ことには', difference: '', translation: 'Nếu không thử làm thực tế thì không biết được.',
  },
};
const ROW_VOCAB = { id: 'vocab1', book_id: 'n2-shinkanzen', title: 'Từ vựng bài 1', sort: 9, content: '1|a|b' };
const ROWS = [ROW_KOTO, ROW_VOCAB, ROW_SAI]; // cố tình để lộn thứ tự

t('isGrammarLesson: nhận mẫu có fields, bỏ bài từ vựng', () => {
  assert.equal(P.isGrammarLesson(ROW_SAI), true);
  assert.equal(P.isGrammarLesson(ROW_VOCAB), false);
  assert.equal(P.isGrammarLesson(null), false);
});

t('itemsForBook: chỉ lấy mẫu ngữ pháp của quyển, sắp theo sort', () => {
  const items = P.itemsForBook(ROWS, 'n2-shinkanzen', EXERCISES_N2);
  assert.deepEqual(items.map((x) => x.id), ['n2-shinkanzen-01', 'n2-shinkanzen-44']);
  assert.equal(P.itemsForBook(ROWS, 'khac', EXERCISES_N2).length, 0);
});

t('lessonToItem: tách connection/mistake/similar theo dòng, example thành câu ví dụ', () => {
  const it = P.lessonToItem(ROW_SAI, EXERCISES_N2);
  assert.equal(it.title, '〜際(に)');
  assert.equal(it.meaning, 'Khi... / Nhân dịp...');
  assert.deepEqual(it.forms, ['Vる + 際(に)', 'Vた + 際(に)', 'Vている + 際(に)', 'Nの + 際(に)']);
  assert.deepEqual(it.examples, [{ ja: '日本へ留学する際、両親にカメラを買ってもらった。', vi: 'Nhân dịp đi du học Nhật Bản, tôi đã được bố mẹ mua cho một chiếc máy ảnh.' }]);
  assert.deepEqual(it.notes.mistakes, ['Dùng 〜際に cho các hành động lặp lại hàng ngày (ví dụ: 毎日寝る際に).']);
  assert.equal(it.notes.diff, '〜ときは dùng cho mọi tình huống.');
  assert.equal(it.exercises.length, EXERCISES_N2['n2-shinkanzen-01'].length);
});

t('lessonToItem: mẫu chưa có bài tập thì exercises rỗng; ô trống không làm lỗi', () => {
  // Truyền danh sách bài tập rỗng: kiểm tra đúng hành vi "chưa có bài", không phụ thuộc mẫu nào đã được viết bài.
  const it = P.lessonToItem(ROW_KOTO, {});
  assert.deepEqual(it.exercises, []);
  assert.deepEqual(it.notes.similar, []);
  assert.equal(it.notes.diff, '');
  assert.deepEqual(P.lessonToItem({ id: 'x', title: 'x', fields: { connection: 'a' } }, {}).examples, []);
});

t('initialStateFor: mở đúng mẫu được chọn, không có thì về 0', () => {
  const items = P.itemsForBook(ROWS, 'n2-shinkanzen', EXERCISES_N2);
  assert.equal(P.initialStateFor(items, 'n2-shinkanzen-44').idx, 1);
  assert.equal(P.initialStateFor(items, 'khong-co').idx, 0);
});

const ITEMS = P.itemsForBook(ROWS, 'n2-shinkanzen', EXERCISES_N2);
const run = (state, ...actions) => actions.reduce((s, a) => P.reduce(s, a, ITEMS), state);

t('chọn mẫu: trước/sau và chọn trực tiếp đều giữ trong khoảng', () => {
  let s = P.initialStateFor(ITEMS, 'n2-shinkanzen-01');
  s = run(s, { type: 'next' });
  assert.equal(s.idx, 1);
  s = run(s, { type: 'next' });
  assert.equal(s.idx, 1);
  s = run(s, { type: 'prev' }, { type: 'prev' });
  assert.equal(s.idx, 0);
  assert.equal(run(s, { type: 'goto', i: 9 }).idx, 1); // kẹp về mẫu cuối
});

t('trắc nghiệm, điền từ, sắp xếp chấm đúng trên mẫu 際', () => {
  const [mcq, , fill, , order] = EXERCISES_N2['n2-shinkanzen-01'];
  const mk = P.exKey(0, 0), fk = P.exKey(0, 2), ok = P.exKey(0, 4);
  let s = run(P.initialStateFor(ITEMS, 'n2-shinkanzen-01'), { type: 'choose', key: mk, value: mcq.answer });
  assert.equal(s.done[mk].ok, true);
  s = run(s, { type: 'draft', key: fk, value: ' 際 に' }, { type: 'fill', key: fk });
  assert.equal(s.done[fk].ok, true);
  for (const v of [3, 4, 2, 0, 1]) s = run(s, { type: 'pick', key: ok, value: v });
  s = run(s, { type: 'checkOrder', key: ok });
  assert.equal(s.done[ok].ok, true);
  assert.equal(P.answerText(order), 'メールを送った際に、添付ファイルを確認しました。');
});

t('làm lại câu: xóa kết quả, nháp và thứ tự đã xếp', () => {
  const fk = P.exKey(0, 2);
  let s = run(P.initialStateFor(ITEMS, 'n2-shinkanzen-01'), { type: 'draft', key: fk, value: '時' }, { type: 'fill', key: fk });
  assert.equal(s.done[fk].ok, false);
  s = run(s, { type: 'retry', key: fk });
  assert.equal(s.done[fk], undefined);
  assert.equal(s.drafts[fk], undefined);
});

t('dữ liệu bài tập: đáp án trắc nghiệm, điền từ và câu sắp xếp đều hợp lệ', () => {
  const perms = (arr) => (arr.length <= 1 ? [arr] : arr.flatMap((x, i) =>
    perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p])));
  for (const list of Object.values(EXERCISES_N2)) for (const ex of list) {
    if (ex.type === 'mcq') assert.ok(ex.answer >= 0 && ex.answer < ex.options.length, ex.q);
    if (ex.type === 'fill') assert.ok((ex.accept || [ex.answer]).includes(ex.answer), ex.q);
    if (ex.type === 'order') {
      const ok = perms(ex.words.map((_, i) => i)).some((p) => P.buildSentence(ex.words, p) === ex.sentence);
      assert.ok(ok, ex.sentence);
    }
  }
});

t('N2Roadmap: mẫu ngữ pháp mở bằng GrammarLesson, bài từ vựng vẫn dùng RmLesson', () => {
  const src = read('src/ui/n2-roadmap.js');
  assert.ok(src.includes("import { makeGrammarLesson } from './grammar-lesson.js'"));
  assert.ok(src.includes('if(open&&isGrammarLesson(open)){'));
  assert.ok(src.includes('return E(GrammarLesson,'));
  assert.ok(src.includes('"meo:grammar-lesson-done"'), 'đánh dấu đã đọc phải đưa mẫu vào kho ôn tập');
  assert.ok(src.includes('if(open)return E(RmLesson,'));
});

t('không còn mục menu "Ngữ pháp N2" và không còn file cũ', () => {
  assert.ok(!read('src/data/ui-data.js').includes('ngrammar'));
  assert.ok(!read('src/ui/app.js').includes('GrammarPage'));
  assert.ok(!read('src/ui/index.js').includes('makeGrammarPage'));
});

console.log(`\n${pass} kiểm thử đã qua.`);
