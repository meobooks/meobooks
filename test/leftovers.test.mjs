// Kiểm thử phần logic nhỏ còn lại (bước 33): Bắn Từ (btPlay, btLatin, btOf) trong src/features/bantu.js; normCols và uiBgStyle trong src/features/helpers.js.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { btPlay, btLatin, btOf, btUnits, btVariants } from '../src/features/bantu.js';
import { normCols, uiBgStyle } from '../src/features/helpers.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const legacy = readFileSync(new URL('../public/legacy/index.html', import.meta.url), 'utf8');

t('btPlay tách kana thành đơn vị gõ và sinh cách gõ romaji', () => {
  const p = btPlay('ねこ');
  assert.equal(p.kana, 'ねこ');
  assert.ok(p.vars.some((v) => v.s === 'neko'));
});

t('btPlay bỏ qua chuỗi quá dài hoặc rỗng', () => {
  assert.equal(btPlay('あいうえおかきくけこさしすせそた'), null);
  assert.equal(btPlay(''), null);
});

t('btLatin bỏ dấu, khoảng trắng và chữ không phải a-z', () => {
  assert.equal(btLatin({ word: 'Hello world', reading: '' }).kana, 'helloworld');
  assert.equal(btLatin({ word: 'Café', reading: '' }).kana, 'cafe');
});

t('btOf ưu tiên cách đọc kana, không có thì dùng dạng Latin', () => {
  assert.equal(btOf({ word: '猫', reading: 'ねこ' }).kana, 'ねこ');
  assert.equal(btOf({ word: 'cat', reading: '' }).kana, 'cat');
});

t('btUnits và btVariants đều xuất được (dùng nội bộ bởi btPlay)', () => {
  const u = btUnits('ね');
  assert.ok(Array.isArray(u) && u.length === 1);
  assert.ok(btVariants(u).some((v) => v.s === 'ne'));
});

t('normCols trả về đủ cột cố định và cột mặc định mới khi danh sách rỗng', () => {
  assert.equal(normCols([]).length, 4);
});

t('uiBgStyle: kiểu square không có nền, kiểu manga có lưới chấm 14px', () => {
  assert.deepEqual(uiBgStyle({ border: '#000' }, 'square'), {});
  assert.equal(uiBgStyle({ border: '#000' }, 'manga').backgroundSize, '14px 14px');
});

t('legacy dùng meoFeat.bantu.btOf, meoFeat.helpers cho normCols và uiBgStyle', () => {
  assert.ok(legacy.includes('const btOf=meoFeat.bantu.btOf;'));
  assert.ok(legacy.includes('normCols=meoFeat.helpers.normCols'));
  assert.ok(legacy.includes('const uiBgStyle=meoFeat.helpers.uiBgStyle'));
  assert.ok(!legacy.includes('const btUnits=src=>'));
});
