// Kiểm thử tách dữ liệu giao diện (bước 26): THEMES, FONT_GROUPS, PAPER_STYLES, MOCHI_STICKERS, MOCHI_QUOTES nằm trong src/data/ui-data.js, app cũ đọc qua meoFeat.uiData.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const data = readFileSync('src/data/ui-data.js', 'utf8');
const legacy = readFileSync('public/legacy/index.html', 'utf8');
const app = readFileSync('src/app/App.jsx', 'utf8');
const NAMES = ['THEMES', 'FONT_GROUPS', 'PAPER_STYLES', 'MOCHI_STICKERS', 'MOCHI_QUOTES'];

t('src/data/ui-data.js xuất đủ năm bảng dữ liệu', () => {
  for (const n of NAMES) assert.ok(data.includes('export const ' + n + '='), n);
});

t('legacy đọc qua meoFeat.uiData, không còn giá trị nguyên khối', () => {
  for (const n of NAMES) assert.ok(legacy.includes(n + '=meoFeat.uiData.' + n), n);
  assert.ok(!legacy.includes('pinkKitten:{id:"pinkKitten"'), 'THEMES còn trong legacy');
});

t('App.jsx gắn uiData lên window.meobooksFeatures', () => {
  assert.ok(app.includes("import * as uiData from '../data/ui-data.js';"));
  assert.ok(app.includes('assets, uiData, helpers, lookup, sound, ytPlayer, dialog, ui };'));
});

t('ACCPOS (có logic) vẫn nằm trong legacy', () => {
  assert.ok(readFileSync('src/ui/mochi-mascot.js', 'utf8').includes('ACCPOS='));
});
