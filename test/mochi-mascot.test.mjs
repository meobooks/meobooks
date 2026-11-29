// Kiểm thử tách linh vật Mochi (bước 30): MochiMascot nằm trong src/ui/mochi-mascot.js, đọc ảnh trực tiếp từ src/data/sticker-assets.js.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const mod = readFileSync('src/ui/mochi-mascot.js', 'utf8');
const legacy = readFileSync('public/legacy/index.html', 'utf8');
const idx = readFileSync('src/ui/index.js', 'utf8');

t('src/ui/mochi-mascot.js xuất MochiMascot và import ảnh từ src/data', () => {
  assert.ok(mod.includes('export const MochiMascot = ({mood:o="happy"'));
  assert.ok(mod.includes("import * as assets from '../data/sticker-assets.js';"));
  assert.ok(!mod.includes('meoFeat'), 'không được phụ thuộc meoFeat');
});

t('src/ui/index.js gom MochiMascot vào ui', () => {
  assert.ok(idx.includes("import { MochiMascot } from './mochi-mascot.js';"));
  assert.ok(idx.includes('makeNbDeckPicker, MochiMascot };'));
});

t('legacy dùng meoFeat.ui.MochiMascot, không còn định nghĩa cũ', () => {
  assert.ok(legacy.includes('MochiMascot=meoFeat.ui.MochiMascot'));
  assert.ok(!legacy.includes('MochiMascot=({mood:o="happy"'));
});
