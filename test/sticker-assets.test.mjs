// Kiểm thử tách dữ liệu ảnh dán (bước 25): OUT, SPR, ACCI, HEART nằm trong src/data/sticker-assets.js, app cũ đọc qua meoFeat.assets.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const data = readFileSync('src/data/sticker-assets.js', 'utf8');
const legacy = readFileSync('public/legacy/index.html', 'utf8');
const app = readFileSync('src/app/App.jsx', 'utf8');

t('src/data/sticker-assets.js xuất đủ bốn bảng ảnh', () => {
  for (const n of ['OUT', 'SPR', 'ACCI', 'HEART']) {
    assert.ok(data.includes('export const ' + n + '='), n);
  }
  assert.ok(!data.includes('const key='), 'không được lẫn logic vào dữ liệu');
});

t('legacy đọc ảnh qua meoFeat.assets và không còn base64 nguyên khối', () => {
  for (const n of ['OUT', 'SPR', 'ACCI', 'HEART']) {
    assert.ok(legacy.includes(n + '=meoFeat.assets.' + n) || readFileSync('src/ui/mochi-mascot.js', 'utf8').includes(n + '=assets.' + n), n);
  }
  assert.ok(!legacy.includes('data:image/webp;base64,UklGRrZOAABXRUJQVlA4WAoAAAAQAAAAAwEAPwEAQUxQSK0TAAAB'), 'OUT còn trong legacy');
  assert.ok(legacy.length < 100000, 'legacy vẫn còn quá lớn');
});

t('App.jsx gắn assets lên window.meobooksFeatures', () => {
  assert.ok(app.includes("import * as assets from '../data/sticker-assets.js';"));
  assert.ok(app.includes('syncPolicy, assets, uiData, helpers, lookup, sound, ytPlayer, dialog, ui };'));
});

t('phần còn lại của chuỗi const trên dòng 29 vẫn nguyên (không mất khai báo)', () => {
  for (const n of ['ACCPOS', 'THEMES', 'FONT_GROUPS', 'PAPER_STYLES', 'MOCHI_QUOTES', 'NOTE_TEMPLATES']) {
    assert.ok(legacy.includes(',' + n + '=') || legacy.includes(' ' + n + '=') || readFileSync('src/ui/mochi-mascot.js', 'utf8').includes(n + '='), n);
  }
});
