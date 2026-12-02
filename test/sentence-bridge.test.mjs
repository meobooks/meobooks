// Kiểm thử trò chơi Xây Câu: logic thuần trong src/features/sentence-bridge.js và việc gắn vào Trò chơi.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as S from '../src/features/sentence-bridge.js';
import { buildExamplePrompt, validateExample, canUseSentence, parseBulkLines, matchBulk } from '../src/features/auto-example.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }

t('splitChunks: cụm = từ + trợ từ đi sau (theo ảnh: 私は | パンを)', () => {
  const r = S.splitChunks('私はパンを食べます', 'パン');
  assert.deepEqual(r.chunks, ['私は', 'パンを', '食べます']);
  assert.equal(r.targetIdx, 1);
});

t('splitChunks: từ đánh dấu ở giữa câu, trợ từ gắn sau từ đó', () => {
  const r = S.splitChunks('毎日学校へ行きます', '学校');
  assert.deepEqual(r.chunks, ['毎日', '学校へ', '行きます']);
  assert.equal(r.targetIdx, 1);
});

t('splitChunks: です không bị coi là trợ từ で', () => {
  const r = S.splitChunks('わたしは学生です', '学生');
  assert.deepEqual(r.chunks, ['わたしは', '学生です']);
});

t('splitChunks: trợ từ liền nhau (には) chỉ cắt sau trợ từ cuối', () => {
  const r = S.splitChunks('東京には人が多いです', '東京');
  assert.deepEqual(r.chunks, ['東京には', '人が', '多いです']);
  assert.equal(r.targetIdx, 0);
});

t('splitChunks: bỏ dấu câu cuối và dấu 、', () => {
  const r = S.splitChunks('昨日、友達と映画を見ました。', '友達');
  assert.ok(r.chunks.every((c) => !/[、。]/.test(c)));
  assert.equal(r.chunks[r.targetIdx].startsWith('友達'), true);
});

t('splitChunks: từ đánh dấu không bị cắt đôi', () => {
  const r = S.splitChunks('ありがとうございます', 'ございま');
  assert.ok(r === null || r.chunks.some((c) => c.includes('ございま')));
});

t('splitChunks: trả về null khi không đủ điều kiện', () => {
  assert.equal(S.splitChunks('', 'a'), null);
  assert.equal(S.splitChunks('猫です', '犬'), null);
  assert.equal(S.splitChunks('猫', '猫'), null); // chỉ một cụm
});

t('buildItems: bỏ phần bản dịch tiếng Việt lẫn trong câu ví dụ', () => {
  const items = S.buildItems([
    { id: 9, word: '害', reading: 'がい', meaning: 'tác hại', example_jp: 'タバコは健康に害がある Thuốc lá có hại cho sức khỏe', example_vi: 'Thuốc lá có hại cho sức khỏe.' },
  ], () => 0.5);
  assert.equal(items.length, 1);
  assert.equal(items[0].sentence, 'タバコは健康に害がある');
  assert.ok(items[0].chunks.every((c) => !/[A-Za-z]/.test(c)));
});

t('findTarget: thử kanji, rồi từ gốc, rồi cách đọc', () => {
  assert.equal(S.findTarget({ kanji: '学校', word: 'がっこう', reading: 'がっこう' }, '学校へ行く'), '学校');
  assert.equal(S.findTarget({ word: 'がっこう', reading: 'がっこう' }, 'がっこうへ行く'), 'がっこう');
  assert.equal(S.findTarget({ kanji: '学校' }, '家へ帰る'), '');
});

t('buildItems: chỉ giữ từ có câu ví dụ dùng được, không trùng câu', () => {
  const vocab = [
    { id: 1, kanji: '学校', reading: 'がっこう', meaning: 'trường học', example_jp: '毎日学校へ行きます', example_vi: 'Tôi đi học mỗi ngày.' },
    { id: 2, kanji: '学校', reading: 'がっこう', meaning: 'trường học', example_jp: '毎日学校へ行きます' },
    { id: 3, word: 'パン', meaning: 'bánh mì', example_jp: '私はパンを食べます', example_vi: 'Tôi ăn bánh mì.' },
    { id: 4, word: '猫', meaning: 'con mèo' },
    { id: 5, word: '犬', meaning: 'con chó', example_jp: '猫です' },
  ];
  const items = S.buildItems(vocab, () => 0.5);
  assert.equal(items.length, 2);
  assert.deepEqual(items.map((i) => i.id).sort(), [1, 3]);
  const it = items.find((i) => i.id === 1);
  assert.equal(it.target, '学校');
  assert.equal(it.vi, 'Tôi đi học mỗi ngày.');
  assert.equal(it.chunks[it.targetIdx], '学校へ');
});

t('shuffleTiles: là hoán vị của 0..n-1 và không trùng thứ tự đúng', () => {
  for (let n = 2; n <= 8; n++) {
    const tiles = S.shuffleTiles(n, () => 0.3);
    assert.deepEqual([...tiles].sort((a, b) => a - b), [...Array(n).keys()]);
    assert.notDeepEqual(tiles, [...Array(n).keys()]);
  }
  assert.deepEqual(S.shuffleTiles(1), [0]);
});

t('judgeTap: chỉ cụm kế tiếp mới đúng', () => {
  assert.equal(S.judgeTap(0, 0), 'ok');
  assert.equal(S.judgeTap(1, 2), 'wrong');
  assert.equal(S.judgeTap(1, 1), 'ok');
});

t('sentenceScore và bridgeXp: không âm, kẹp đúng khoảng', () => {
  assert.equal(S.sentenceScore({ n: 3, wrong: 0 }), 16);
  assert.equal(S.sentenceScore({ n: 2, wrong: 10 }), 0);
  assert.equal(S.bridgeXp(0), 0);
  assert.equal(S.bridgeXp(1), 1);
  assert.equal(S.bridgeXp(8), 4);
  assert.equal(S.bridgeXp(100), 10);
});

t('src/ui/games-hub.js có thẻ Xây Câu và nhánh cauchu', () => {
  const s = read('src/ui/games-hub.js');
  assert.ok(s.includes("import { SentenceBridge } from './sentence-bridge.js';"));
  assert.ok(s.includes('setGame("cauchu")'));
  assert.ok(s.includes('game==="cauchu"'));
  assert.ok(s.includes('Xây Câu'));
});

t('src/ui/sentence-bridge.js dùng Mochi nhỏ thay cho nhân vật cũ', () => {
  const s = read('src/ui/sentence-bridge.js');
  assert.ok(s.includes('Mochi = null'));
  assert.ok(s.includes('action: mochiAction'));
  assert.ok(read('src/ui/games-hub.js').includes('Mochi:MochiMascot'));
});

t('auto-example: prompt có từ đích, validate loại câu lẫn Latin hoặc không cắt được', () => {
  const v = { id: 1, kanji: '学校', reading: 'がっこう', meaning: 'trường học' };
  const prompt = buildExamplePrompt(v);
  assert.ok(prompt.includes('"学校"'));
  assert.ok(prompt.includes('example_jp'));
  assert.deepEqual(validateExample({ example_jp: '毎日学校へ行きます', example_vi: 'Tôi đi học mỗi ngày.' }, v),
    { example_jp: '毎日学校へ行きます', example_vi: 'Tôi đi học mỗi ngày.' });
  assert.equal(validateExample({ example_jp: '毎日学校へ行きます Hello', example_vi: 'x' }, v), null);
  assert.equal(validateExample({ example_jp: '学校', example_vi: 'trường' }, v), null);
  assert.equal(validateExample({ example_jp: '毎日学校へ行きます', example_vi: '' }, v), null);
  assert.equal(validateExample(null, v), null);
});

t('src/ui/sentence-bridge.js: một nút quay lại, câu dịch chỉ hiện khi đã xây xong', () => {
  const s = read('src/ui/sentence-bridge.js');
  assert.ok(!s.includes('back()'));
  assert.ok(s.includes('const solved = !!msg?.complete;'));
  assert.ok(s.includes('solved ?'));
  assert.ok(read('src/ui/jlpt-hook.js').includes("autoExample(x)"));
});

t('buildItems: chỉ nhận câu có bản dịch tiếng Việt để người chơi tự dịch', () => {
  const items = S.buildItems([
    { id: 1, word: 'パン', meaning: 'bánh mì', example_jp: '私はパンを食べます' },
    { id: 2, word: 'パン', meaning: 'bánh mì', example_jp: '私はパンを食べます', example_vi: 'Tôi ăn bánh mì.' },
  ], () => 0.5);
  assert.equal(items.length, 1);
  assert.equal(items[0].vi, 'Tôi ăn bánh mì.');
});

t('chế độ chơi: bỏ câu đã chơi, lượt cắt được hoặc lấy hết, lưu riêng cho Xây Câu', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const store = {};
  const get = (k, d) => (k in store ? store[k] : d);
  const set = (k, v) => { store[k] = v; };
  assert.deepEqual(S.pickMode(items, [2], 'fresh').map((x) => x.id), [1, 3]);
  assert.deepEqual(S.pickMode(items, [2], 'all').map((x) => x.id), [1, 2, 3]);
  assert.equal(S.takeRound(items, 2).length, 2);
  assert.equal(S.takeRound(items, 0).length, 3);
  S.writeXcPlayed(set, [1, 1, 2]);
  assert.deepEqual(S.readXcPlayed(get), [1, 2]);
  assert.ok(S.ROUND_SIZES.includes(0));
  assert.equal(store[S.XC_PLAYED_KEY], '[1,2]');
  assert.deepEqual(S.readXcPlayed(() => 'not json'), []);
});

t('src/ui/sentence-bridge.js: có chế độ fresh, nút chơi lại, và đánh dấu câu đã chơi khi đúng', () => {
  const s = read('src/ui/sentence-bridge.js');
  assert.ok(s.includes("useState('fresh')"));
  assert.ok(s.includes('Chơi lại từ đầu'));
  assert.ok(s.includes('writeXcPlayed(lsSet, [...readXcPlayed(lsGet), cur.id])'));
});

{ // backfill (bất đồng bộ, chạy trực tiếp)
  const { backfillExamples, needsExample } = await import('../src/features/auto-example.js');
  const vocab = [
    { id: 1, word: '学校', reading: 'がっこう', meaning: 'trường học' },
    { id: 2, word: 'パン', meaning: 'bánh mì', example_jp: '私はパンを食べます' },
    { id: 3, word: '猫', meaning: 'con mèo', example_jp: '猫です', example_vi: 'Là con mèo.' },
  ];
  assert.equal(needsExample(vocab[0]), 'new');
  assert.equal(needsExample(vocab[1]), 'translate');
  assert.equal(needsExample(vocab[2]), null);
  const calls = [];
  const askFn = async (prompt) => {
    calls.push(prompt);
    if (prompt.includes('学校')) return { example_jp: '毎日学校へ行きます', example_vi: 'Tôi đi học mỗi ngày.' };
    return { example_vi: 'Tôi ăn bánh mì.' };
  };
  const patches = {};
  const res = await backfillExamples(vocab, { askFn, delayMs: 0, onPatch: (id, p) => { patches[id] = p; } });
  assert.deepEqual(res, { total: 2, done: 2, filled: 2, errors: 0 });
  assert.deepEqual(patches[1], { example_jp: '毎日学校へ行きます', example_vi: 'Tôi đi học mỗi ngày.' });
  assert.deepEqual(patches[2], { example_vi: 'Tôi ăn bánh mì.' });
  assert.equal(calls.length, 2);

  const failing = async () => { throw new Error('no key'); };
  const many = Array.from({ length: 6 }, (_, i) => ({ id: i + 10, word: '猫' + i, meaning: 'x' }));
  const r2 = await backfillExamples(many, { askFn: failing, delayMs: 0, maxErrors: 3 });
  assert.equal(r2.errors, 3);
  assert.equal(r2.done, 2);
  passed++;
  console.log('ok - backfill: tạo câu, chỉ dịch khi có câu tiếng Nhật, dừng khi lỗi liên tiếp');
}

t('src/ui/sentence-bridge.js: không còn ô nhập key và không còn nút xóa key (bỏ tạo câu bằng AI ở màn này)', () => {
  const s = read('src/ui/sentence-bridge.js');
  assert.ok(!s.includes('Dán API key'));
  assert.ok(!s.includes("setRaw('mochi_ai_key'"));
});

t('thêm câu thủ công: chỉ nhận câu dùng được trong Xây Câu', () => {
  const v = { id: 1, kanji: '学校', reading: 'がっこう', meaning: 'trường học' };
  assert.equal(canUseSentence(v, '毎日学校へ行きます', 'Tôi đi học mỗi ngày.'), true);
  assert.equal(canUseSentence(v, '毎日家へ行きます', 'Tôi về nhà.'), false);
  assert.equal(canUseSentence(v, '毎日学校へ行きます', ''), false);
  assert.equal(canUseSentence(v, '', 'x'), false);
});

t('thêm hàng loạt: đọc dòng "câu | bản dịch" và ghép với từ còn thiếu', () => {
  const lines = parseBulkLines('毎日学校へ行きます | Tôi đi học mỗi ngày.\n\n私はパンを食べます\t Tôi ăn bánh mì.\n猫です | Là con mèo.');
  assert.deepEqual(lines.map((l) => l.jp), ['毎日学校へ行きます', '私はパンを食べます', '猫です']);
  assert.equal(lines[1].vi, 'Tôi ăn bánh mì.');
  const vocab = [
    { id: 1, kanji: '学校', reading: 'がっこう', meaning: 'trường học' },
    { id: 2, word: 'パン', meaning: 'bánh mì' },
    { id: 3, word: '猫', meaning: 'con mèo', example_jp: '猫です', example_vi: 'Là con mèo.' },
    { id: 4, word: '犬', meaning: 'con chó' },
  ];
  const r = matchBulk(lines, vocab);
  assert.deepEqual(r.pairs.map((p) => p.v.id), [1, 2]);
  assert.equal(r.skipped, 1);
  const dup = matchBulk(parseBulkLines('毎日学校へ行きます | a\n学校へ行く | b'), vocab);
  assert.equal(dup.pairs.length, 1);
});

t('src/ui/sentence-bridge.js: có mục thêm câu thủ công', () => {
  const s = read('src/ui/sentence-bridge.js');
  assert.ok(s.includes('Thêm câu thủ công'));
  assert.ok(s.includes('jl.updateVocab(v.id, { example_jp: jp, example_vi: vi })'));
});

t('src/ui/sentence-bridge.js: thay nút tạo câu bằng danh sách từ chưa có câu để sao chép', () => {
  const s = read('src/ui/sentence-bridge.js');
  assert.ok(!s.includes('backfillExamples(jl.vocab'));
  assert.ok(s.includes('buildMissingWordsText(jl.vocab)'));
  assert.ok(s.includes("'Mở danh sách ' + missingCount + ' từ để sao chép'"));
});

t('src/ui/sentence-bridge.js không lộ câu gốc khi đang chơi', () => {
  const s = read('src/ui/sentence-bridge.js');
  assert.ok(!s.includes("'Câu gốc: '"));
});

console.log(`\n${passed} kiểm thử đạt`);
