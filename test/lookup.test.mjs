// Kiểm thử nhóm gọi AI và tra từ (bước 29): src/features/lookup.js, dùng fetch giả để không gọi mạng thật.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { aiKey, esc, askClaude, searchJP, searchWiki } from '../src/features/lookup.js';

const t = async (name, fn) => { try { await fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const legacy = readFileSync(new URL('../public/legacy/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app/App.jsx', import.meta.url), 'utf8');

const realFetch = globalThis.fetch;
const calls = [];
function stubFetch(handler) {
  globalThis.fetch = async (url, opts) => { calls.push({ url, opts }); return handler(url, opts); };
}
const json = (obj, ok = true) => ({ ok, json: async () => obj });
globalThis.DOMParser = class { parseFromString(s) { return { body: { textContent: s.replace(/<[^>]+>/g, '') } }; } };

await t('esc escape HTML và đổi xuống dòng', () => {
  assert.equal(esc('<a>&</a>\nb'), '&lt;a&gt;&amp;&lt;/a&gt;<br>b');
  assert.equal(esc(null), '');
});

await t('aiKey đọc qua window.meobooksServices, lỗi thì trả chuỗi rỗng', () => {
  globalThis.window = { meobooksServices: { localStore: { getAiKey: () => 'sk-test' } } };
  assert.equal(aiKey(), 'sk-test');
  globalThis.window = {};
  assert.equal(aiKey(), '');
});

await t('askClaude báo lỗi khi chưa có API key', async () => {
  globalThis.window = { meobooksServices: { localStore: { getAiKey: () => '' } } };
  await assert.rejects(askClaude('hi'), /API key/);
});

await t('askClaude gửi đúng header và đọc JSON từ nội dung trả về', async () => {
  globalThis.window = { meobooksServices: { localStore: { getAiKey: () => 'sk-test' } } };
  calls.length = 0;
  stubFetch(() => json({ content: [{ text: '```json\n{"a":1}\n```' }] }));
  const out = await askClaude('hỏi');
  assert.deepEqual(out, { a: 1 });
  assert.equal(calls[0].url, 'https://api.anthropic.com/v1/messages');
  assert.equal(calls[0].opts.headers['x-api-key'], 'sk-test');
});

await t('askClaude ném lỗi từ server khi không ok', async () => {
  globalThis.window = { meobooksServices: { localStore: { getAiKey: () => 'sk-test' } } };
  stubFetch(() => json({ error: { message: 'Quá hạn mức' } }, false));
  await assert.rejects(askClaude('hỏi'), /Quá hạn mức/);
});

await t('searchJP gộp kanji (tối đa 3) và từ (tối đa 6)', async () => {
  stubFetch(() => json({
    kanji: [{ literal: '日', onyomi: ['ニチ'], kunyomi: ['ひ'], meanings: ['ngày'], stroke_count: 4 }],
    words: [{ reading: { kanji: '日本', kana: 'にほん' }, senses: [{ pos: ['Noun'], glosses: ['Nhật Bản'] }] }],
  }));
  const out = await searchJP('nihon');
  assert.equal(out[0].word, '日本');
  assert.equal(out[0].read, 'にほん');
  assert.equal(out[1].word, '日');
  assert.equal(out[1].read, 'ニチ / ひ');
});

await t('searchWiki báo lỗi khi không có trang, và đọc định nghĩa khi có', async () => {
  stubFetch(() => json({}, false));
  await assert.rejects(searchWiki('x', 'en'), /Không tìm thấy/);
  stubFetch(() => json({ en: [{ partOfSpeech: 'noun', definitions: [{ definition: '<b>cat</b>' }] }] }));
  const out = await searchWiki('cat', 'en');
  assert.deepEqual(out, [{ word: 'cat', pos: 'noun', mean: 'cat' }]);
});

await t('legacy dùng meoFeat.lookup, App gắn lookup lên window', () => {
  for (const n of ['aiKey', 'esc', 'askClaude', 'searchJP', 'searchWiki']) assert.ok(legacy.includes(n + '=meoFeat.lookup.' + n), n);
  assert.ok(app.includes("import * as lookup from '../features/lookup.js';"));
});

globalThis.fetch = realFetch;
