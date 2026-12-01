// Kiểm thử thẻ từ vựng lật (bài tiếng Trung): src/ui/vocab-flip.js, Hanzi Writer và kho từ dùng chung.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

t('src/ui/vocab-flip.js xuất VocabFlip và dùng Hanzi Writer (không CDN)', () => {
  const s = read('src/ui/vocab-flip.js');
  assert.ok(s.includes('export function VocabFlip({ rows, lessonId, theme: a, khoAdd, khoRemove, notebooks })'));
  assert.ok(s.includes("import HanziWriter from 'hanzi-writer';"));
  assert.ok(!/cdn|jsdelivr|unpkg|<script/i.test(s.replace(/\/\/.*$/gm, '')));
});

t('ô viết 300×300 và các nút điều khiển đúng nhãn', () => {
  const s = read('src/ui/vocab-flip.js');
  assert.ok(s.includes('width: 300, height: 300, padding: 10'));
  for (const label of ['Phát liền mạch', 'Nét trước', 'Nét sau', 'Xem nét này', 'Lặp lại liên tục', 'Về mặt trước', 'Thẻ trước', 'Thẻ sau']) {
    assert.ok(s.includes(label), 'thiếu nhãn: ' + label);
  }
  assert.ok(s.includes('"Nét " + (total ? cur + 1 : 0) + " / " + total'));
});

t('CSS: grid chung ô, không position absolute, flex-start, backface và rotateY(180deg)', () => {
  const s = read('src/ui/vocab-flip.js');
  assert.ok(s.includes('gridArea: "1 / 1"'));
  const code = s.replace(/\/\/.*$/gm, '');
  assert.ok(!/absolute/.test(code));
  assert.ok(s.includes('justifyContent: "flex-start"'));
  assert.ok(s.includes('backfaceVisibility: "hidden"'));
  assert.ok(s.includes('transform: "rotateY(180deg)"'));
  assert.ok(s.includes('@media (min-width:720px)'));
});

t('bấm nút mặt sau không lật thẻ: lật chỉ gắn ở mặt trước, tick kho chặn lan truyền', () => {
  const s = read('src/ui/vocab-flip.js');
  assert.ok(s.includes('onClick: () => { setFlipped(true); setTok((t) => t + 1); }'));
  assert.ok(s.includes('onClick: () => setFlipped(false),'));
  assert.equal((s.match(/setFlipped\(true\)/g) || []).length, 2); // onClick và phím Enter/Space của mặt trước
  assert.ok(s.includes('onClick: (e) => e.stopPropagation() },\n      E("input", { type: "checkbox", checked: !!kho.map[row.stt]'));
  assert.ok(s.includes('onClick: (e) => e.stopPropagation() },\n      E("input", { type: "checkbox", checked: loop'));
});

t('nội dung trống thì ẩn khối đó, không tự bịa', () => {
  const s = read('src/ui/vocab-flip.js');
  for (const f of ['row.explanation &&', 'row.usage &&', 'row.example &&', 'row.meaning &&']) assert.ok(s.includes(f), f);
});

t('kho từ dùng hook chung và khóa rm_kho_ không đổi', () => {
  const s = read('src/ui/vocab-flip.js');
  assert.ok(s.includes("import { useKho, KhoPicker, KhoMsg } from './kho-tick.js';"));
  assert.ok(s.includes('const kho = useKho({ rows, lessonId, khoAdd, khoRemove, notebooks });'));
  assert.ok(read('src/ui/kho-tick.js').includes('export const khoKey = (lessonId) => "rm_kho_" + lessonId;'));
});

t('package.json khai báo hanzi-writer và không có CDN', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.dependencies['hanzi-writer']);
  assert.ok(!JSON.stringify(pkg).includes('jsdelivr'));
});

console.log(`\n${pass} kiểm thử đạt`);
