// Kiểm thử hàm tiện ích thuần (bước 28): src/features/helpers.js và việc legacy dùng qua meoFeat.helpers.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { cleanT, front, shuffle, isMC } from '../src/features/helpers.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const legacy = readFileSync(new URL('../public/legacy/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app/App.jsx', import.meta.url), 'utf8');

t('cleanT bỏ emoji và khoảng trắng thừa, chịu null', () => {
  assert.equal(cleanT('  Xin chào 🌸 '), 'Xin chào');
  assert.equal(cleanT(null), '');
  assert.equal(cleanT(undefined), '');
});

t('front lấy kanji trước, không có thì lấy word', () => {
  assert.equal(front({ kanji: '日本', word: 'にほん' }), '日本');
  assert.equal(front({ kanji: '', word: 'ねこ' }), 'ねこ');
});

t('shuffle trả mảng mới cùng phần tử, không sửa mảng gốc', () => {
  const src = [1, 2, 3, 4, 5];
  const out = shuffle(src);
  assert.notEqual(out, src);
  assert.deepEqual([...out].sort(), [1, 2, 3, 4, 5]);
  assert.deepEqual(src, [1, 2, 3, 4, 5]);
});

t('isMC nhận diện hai chế độ trắc nghiệm', () => {
  assert.equal(isMC('jp_to_vi'), true);
  assert.equal(isMC('vi_to_jp'), true);
  assert.equal(isMC('typing'), false);
});

t('legacy dùng meoFeat.helpers, App gắn helpers lên window', () => {
  for (const n of ['cleanT', 'front', 'shuffle', 'isMC']) assert.ok(legacy.includes(n + '=meoFeat.helpers.' + n), n);
  assert.ok(app.includes("import * as helpers from '../features/helpers.js';"));
});
