// Kiểm thử tách bài học lộ trình N2 (bước 17): makeRmLesson nằm trong src/ui/rm-lesson.js, app cũ dùng qua meoFeat.ui.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

t('src/ui/rm-lesson.js xuất makeRmLesson nhận rmNorm, VocabTable, meoFeat', () => {
  const s = read('src/ui/rm-lesson.js');
  assert.ok(s.includes('export function makeRmLesson({ rmNorm, VocabTable, meoFeat })'));
  assert.ok(s.includes('Đánh dấu đã đọc'));
  assert.ok(s.includes('Các cặp bạn đã ghép'));
  assert.ok(s.includes('meoFeat.roadmap.parseVocabLines(l.content)'));
});

t('RmLesson nhận lang: VocabFlip cho tiếng Trung, VocabCards cho tiếng Nhật, VocabTable cho còn lại', () => {
  const s = read('src/ui/rm-lesson.js');
  assert.ok(s.includes("import { VocabFlip } from './vocab-flip.js';"));
  assert.ok(s.includes('function RmLesson({lesson:l,lang,theme:a,'));
  assert.ok(s.includes("import { VocabCards } from './vocab-cards.js';"));
  assert.ok(s.includes('E(lang==="zh"?VocabFlip:lang==="ja"?VocabCards:VocabTable,'));
  assert.ok(s.includes('{rows:vrows,lessonId:l.id,theme:a,khoAdd:khoAdd,khoRemove:khoRemove,notebooks:notebooks}'));
  assert.ok(s.includes('badge:l.note||"",onFinish:scrollToExercises'));
  assert.ok(s.includes('id:"rm-exercises"'));
});

t('src/ui/index.js gom makeRmLesson', () => {
  const s = read('src/ui/index.js');
  assert.ok(s.includes("import { makeRmLesson } from './rm-lesson.js';"));
  assert.ok(s.includes('makeRmLesson, makeNoiTu, makeJlptVocab, makeInkLayer, makeBanTu, makeYtListening, makeApp, makeNbDeckPicker, MochiMascot };'));
});

t('legacy: RmLesson lấy từ meoFeat.ui, không còn định nghĩa lại', () => {
  const legacy = read('public/legacy/index.html');
  assert.ok(legacy.includes('const RmLesson=meoFeat.ui.makeRmLesson({rmNorm,VocabTable,meoFeat});'));
  assert.ok(!legacy.includes('function RmLesson('));
});

console.log(`\n${pass} kiểm thử đạt`);
