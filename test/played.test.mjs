// Kiểm thử danh sách từ đã chơi dùng chung (src/features/played.js).
import assert from 'node:assert/strict';
import { readPlayed, addPlayed, resetPlayed, writePlayed } from '../src/features/played.js';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('ok  ' + name); };
const store = (init = {}) => {
  const d = { ...init };
  return { d, get: (k, def) => (k in d ? d[k] : def), set: (k, v) => { d[k] = v; } };
};

t('readPlayed gộp dữ liệu cũ nt_used và meo_played', () => {
  const s = store({ meo_played: '["a"]', nt_used: '["b","a"]' });
  assert.deepEqual(readPlayed(s.get).sort(), ['a', 'b']);
});

t('addPlayed thêm id mới và xóa nt_used cũ', () => {
  const s = store({ nt_used: '["x"]' });
  addPlayed(s.get, s.set, ['y']);
  assert.deepEqual(readPlayed(s.get).sort(), ['x', 'y']);
  assert.equal(s.d.nt_used, '[]');
});

t('resetPlayed chỉ bỏ các id được chỉ định', () => {
  const s = store({ meo_played: '["a","b","c"]' });
  resetPlayed(s.get, s.set, ['b']);
  assert.deepEqual(readPlayed(s.get).sort(), ['a', 'c']);
});

t('writePlayed bỏ trùng và chịu dữ liệu hỏng', () => {
  const s = store({ meo_played: 'không phải json' });
  writePlayed(s.set, ['a', 'a']);
  assert.equal(s.d.meo_played, '["a"]');
  assert.deepEqual(readPlayed(store({ meo_played: '{' }).get), []);
});

console.log(`${pass} kiểm thử đạt.`);
