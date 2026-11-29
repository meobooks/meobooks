// Kiểm thử tách âm thanh Nối Từ và trình phát YouTube (bước 34): src/features/sound.js và src/features/youtube-player.js.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { ntSnd } from '../src/features/sound.js';
import { ytApi, ytFallback } from '../src/features/youtube-player.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const legacy = readFileSync(new URL('../public/legacy/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app/App.jsx', import.meta.url), 'utf8');

t('ntSnd có đủ năm âm và không ném lỗi khi không có trình duyệt', () => {
  for (const k of ['tap', 'ok', 'bad', 'batch', 'end']) assert.equal(typeof ntSnd[k], 'function', k);
  assert.doesNotThrow(() => ntSnd.ok());
});

t('ytApi trả về Promise và ytFallback là hàm', () => {
  globalThis.window = {};
  globalThis.document = { createElement: () => ({}), head: { appendChild() {} } };
  const p = ytApi();
  assert.equal(typeof p.then, 'function');
  assert.equal(typeof ytFallback, 'function');
});

t('legacy dùng meoFeat.sound và meoFeat.ytPlayer, App gắn cả hai lên window', () => {
  assert.ok(legacy.includes('const ntSnd=meoFeat.sound.ntSnd;'));
  assert.ok(legacy.includes('const ytApi=meoFeat.ytPlayer.ytApi;'));
  assert.ok(legacy.includes('const ytFallback=meoFeat.ytPlayer.ytFallback;'));
  assert.ok(!legacy.includes('let _ytApiP=null;'));
  assert.ok(app.includes("import * as sound from '../features/sound.js';"));
  assert.ok(app.includes("import * as ytPlayer from '../features/youtube-player.js';"));
});
