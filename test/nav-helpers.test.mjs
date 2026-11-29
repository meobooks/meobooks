// Kiểm thử hàm điều hướng và định danh (bước 32): navFromHash, jlId, weekKey trong src/features/helpers.js; levelOf dùng progression.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { navFromHash, jlId, weekKey } from '../src/features/helpers.js';
import { levelOf } from '../src/features/progression.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const legacy = readFileSync(new URL('../public/legacy/index.html', import.meta.url), 'utf8');

t('navFromHash đổi hash thành mã mục điều hướng, mặc định là home', () => {
  globalThis.location = { hash: '#/vocabulary/abc' };
  assert.equal(navFromHash(), 'vocab');
  globalThis.location = { hash: '' };
  assert.equal(navFromHash(), 'home');
  globalThis.location = { hash: '#/khong-co' };
  assert.equal(navFromHash(), 'home');
});

t('jlId trả chuỗi khác nhau mỗi lần gọi', () => {
  globalThis.window = { crypto: globalThis.crypto };
  const a = jlId(), b = jlId();
  assert.equal(typeof a, 'string');
  assert.notEqual(a, b);
});

t('weekKey trả ngày thứ Hai của tuần hiện tại dạng YYYY-MM-DD', () => {
  const key = weekKey();
  assert.match(key, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(key + 'T00:00:00').getDay(), 1);
});

t('levelOf từ progression trả số cấp', () => {
  assert.equal(typeof levelOf(0), 'number');
});

t('legacy dùng meoFeat.helpers cho ba hàm, meoFeat.progression cho levelOf', () => {
  for (const n of ['navFromHash', 'jlId', 'weekKey']) assert.ok(legacy.includes(n + '=meoFeat.helpers.' + n), n);
  assert.ok(legacy.includes('levelOf=meoFeat.progression.levelOf'));
});
