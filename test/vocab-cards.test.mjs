// Kiểm thử thẻ từ vựng tiếng Nhật: src/features/vocab-card.js (logic thuần) và src/ui/vocab-cards.js (cấu trúc).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { splitByWord, usageLines } from '../src/features/vocab-card.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

t('splitByWord: tô nguyên từ khi câu có từ đó', () => {
  const r = splitByWord('A 市に町おこしのプロジェクト団体が発足する。', '発足');
  assert.deepEqual(r.map((x) => x.hit), [false, true, false]);
  assert.equal(r.map((x) => x.t).join(''), 'A 市に町おこしのプロジェクト団体が発足する。');
  assert.equal(r[1].t, '発足');
});

t('splitByWord: từ ở đầu/cuối câu không sinh đoạn rỗng', () => {
  assert.deepEqual(splitByWord('配布する。', '配布'), [{ t: '配布', hit: true }, { t: 'する。', hit: false }]);
  assert.deepEqual(splitByWord('資料を配布', '配布'), [{ t: '資料を', hit: false }, { t: '配布', hit: true }]);
});

t('splitByWord: động từ/tính từ chia đuôi thì tô phần gốc Kanji', () => {
  const r = splitByWord('子どもたちは無限の可能性を秘めている。', '秘める');
  assert.equal(r.find((x) => x.hit).t, '秘');
  const r2 = splitByWord('夢を叶えるために頑張る。', '叶う');
  assert.equal(r2.find((x) => x.hit).t, '叶');
});

t('splitByWord: bỏ dấu ～ và khoảng trắng; không khớp hoặc rỗng thì trả nguyên câu', () => {
  assert.equal(splitByWord('彼の話は誤解だ。', '～誤解').find((x) => x.hit).t, '誤解');
  assert.deepEqual(splitByWord('これはペンです。', '配布'), [{ t: 'これはペンです。', hit: false }]);
  assert.deepEqual(splitByWord('これはペンです。', ''), [{ t: 'これはペンです。', hit: false }]);
  assert.deepEqual(splitByWord('', '配布'), []);
  assert.deepEqual(splitByWord(null, null), []);
});

t('splitByWord: từ toàn kana không bị tô nhầm bằng phần gốc', () => {
  assert.deepEqual(splitByWord('見るなと言われると。', 'ふらりと'), [{ t: '見るなと言われると。', hit: false }]);
});

t('usageLines: tách theo " ／ ", bỏ dòng rỗng', () => {
  assert.deepEqual(usageLines('a ／ b ／ ／ c'), ['a', 'b', 'c']);
  assert.deepEqual(usageLines(''), []);
  assert.deepEqual(usageLines(undefined), []);
});

t('VocabCards xuất đúng props và dùng kho dùng chung (không CDN)', () => {
  const s = read('src/ui/vocab-cards.js');
  assert.ok(s.includes('export function VocabCards({ rows, lessonId, theme: a, khoAdd, khoRemove, notebooks, badge, onFinish })'));
  assert.ok(s.includes("import { useKho, KhoPicker, KhoMsg } from './kho-tick.js';"));
  assert.ok(s.includes("import { splitByWord, usageLines } from '../features/vocab-card.js';"));
  assert.ok(!/cdn|jsdelivr|unpkg|<script/i.test(s.replace(/\/\/.*$/gm, '')));
});

t('có đủ nhãn: 2 chế độ, điều hướng, hoàn thành, lưu kho, ẩn cách đọc', () => {
  const s = read('src/ui/vocab-cards.js');
  for (const label of ['Học từng thẻ', 'Xem danh sách', '← Trước', 'Từ tiếp theo →', 'Hoàn thành bài 🎉', 'Lưu kho', 'Đã lưu', 'Ẩn cách đọc để tự kiểm tra', 'Chạm để xem cách đọc', 'Câu ví dụ']) {
    assert.ok(s.includes(label), 'thiếu nhãn: ' + label);
  }
});

t('phát âm ja-JP, phím mũi tên và vuốt ngang', () => {
  const s = read('src/ui/vocab-cards.js');
  assert.ok(s.includes("u.lang = 'ja-JP'"));
  assert.ok(s.includes("'ArrowRight'") && s.includes("'ArrowLeft'"));
  assert.ok(s.includes('onTouchStart') && s.includes('onTouchEnd'));
  assert.ok(s.includes('prefers-reduced-motion'));
});

t('hook không đặt sau return sớm (tránh lỗi React #310)', () => {
  const s = read('src/ui/vocab-cards.js');
  const fn = s.slice(s.indexOf('export function VocabCards'));
  const lastHook = Math.max(...[...fn.matchAll(/React\.use\w+\(|useKho\(/g)].map((m) => m.index));
  const firstReturn = fn.indexOf('  return E(');
  assert.ok(lastHook < firstReturn);
});

console.log(pass + ' kiểm thử đạt');
