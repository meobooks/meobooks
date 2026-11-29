// Kiểm thử các hàm hiển thị thuần (bước 31): growOf, ageText, stageOf, fmtTime trong src/features/helpers.js.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { growOf, ageText, stageOf, fmtTime } from '../src/features/helpers.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const legacy = readFileSync(new URL('../public/legacy/index.html', import.meta.url), 'utf8');

t('growOf tăng từ 0.55 đến 1 khi mèo lớn dần, và không vượt 1', () => {
  assert.equal(growOf(1), 0.55);
  assert.equal(growOf(0), 0.55);
  assert.equal(growOf(24), 1);
  assert.equal(growOf(100), 1);
});

t('ageText đổi đơn vị theo độ tuổi', () => {
  assert.equal(ageText(5), '5 tháng tuổi');
  assert.equal(ageText(14), '1 tuổi 2 tháng');
  assert.equal(ageText(24), '2 tuổi');
  assert.equal(ageText(0), '1 tháng tuổi');
});

t('stageOf chọn đúng giai đoạn', () => {
  assert.equal(stageOf(2), 'Mèo sơ sinh');
  assert.equal(stageOf(5), 'Mèo con');
  assert.equal(stageOf(11), 'Mèo nhỏ');
  assert.equal(stageOf(23), 'Mèo thiếu niên');
  assert.equal(stageOf(24), 'Mèo trưởng thành');
});

t('fmtTime hiển thị mm:ss', () => {
  assert.equal(fmtTime(0), '00:00');
  assert.equal(fmtTime(75), '01:15');
  assert.equal(fmtTime(600), '10:00');
});

t('legacy dùng meoFeat.helpers cho bốn hàm này', () => {
  for (const n of ['growOf', 'ageText', 'stageOf', 'fmtTime']) assert.ok(legacy.includes(n + '=meoFeat.helpers.' + n), n);
});
