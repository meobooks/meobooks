import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildMissingWordsText, parseBulkLines, matchBulk, needsExample } from '../src/features/auto-example.js';

const vocab = [
  { id: 'a', kanji: '食べる', reading: 'たべる', meaning: 'ăn' },
  { id: 'b', word: 'がっこう', meaning: 'trường học' },
  { id: 'c', kanji: '行く', reading: 'いく', meaning: 'đi', example_jp: '学校へ行く。', example_vi: 'Đi học.' },
  { id: 'd', kanji: '飲む', reading: 'のむ', meaning: 'uống', example_jp: '水を飲む。' }, // thiếu bản dịch: không thuộc danh sách "chưa có câu"
  { id: 'e', kanji: '', word: '' },
];

// chỉ liệt kê từ chưa có câu
const { text, count } = buildMissingWordsText(vocab);
assert.equal(count, 3);
assert.ok(text.includes('1. 食べる (たべる) — ăn'));
assert.ok(text.includes('2. がっこう — trường học'));
assert.ok(!text.includes('行く'));
assert.ok(text.includes('3. 飲む (のむ) — uống | Câu có sẵn: 水を飲む。'));
assert.ok(text.includes('Danh sách 3 từ (2 từ chưa có câu, 1 từ cần dịch)'));
assert.ok(text.includes('câu tiếng Nhật | bản dịch tiếng Việt'));

// không có từ nào: rỗng
assert.deepEqual(buildMissingWordsText([vocab[2]]), { text: '', count: 0 });
assert.deepEqual(buildMissingWordsText(undefined), { text: '', count: 0 });

// định dạng AI trả về dán lại được vào "Thêm hàng loạt"
const reply = '毎日ご飯を食べる。 | Mỗi ngày tôi ăn cơm.\n私はがっこうへ行きます。 | Tôi đi đến trường.';
const lines = parseBulkLines(reply);
assert.equal(lines.length, 2);
const todo = vocab.filter((v) => needsExample(v) === 'new' && (v.kanji || v.word));
assert.equal(matchBulk(lines, todo).pairs.length >= 1, true);

// nối vào giao diện
const ui = readFileSync(new URL('../src/ui/sentence-bridge.js', import.meta.url), 'utf8');
assert.ok(ui.includes('buildMissingWordsText'));
assert.ok(ui.includes("'Mở danh sách ' + missingCount + ' từ để sao chép'"));
assert.ok(ui.includes("'Sao chép toàn bộ'"));
assert.ok(!ui.includes('Tạo câu cho các từ còn thiếu'), 'đã bỏ nút tạo câu bằng AI');
assert.ok(!ui.includes('backfillExamples') && !ui.includes('Xóa API key'));

// từ thiếu bản dịch: dòng có đúng câu sẵn + bản dịch chỉ cập nhật bản dịch, không đổi câu
const m = matchBulk(parseBulkLines('水を　飲む。 | Uống nước.\n毎日ご飯を食べる。 | Mỗi ngày tôi ăn cơm.\n水を飲む。 | '), vocab.filter((v) => v.kanji || v.word));
const tr = m.pairs.find((p) => p.v.id === 'd');
assert.ok(tr && tr.translateOnly && tr.vi === 'Uống nước.' && tr.jp === '水を飲む。');
assert.ok(m.pairs.some((p) => p.v.id === 'a' && !p.translateOnly));
assert.equal(m.skipped, 1); // dòng thiếu bản dịch bị bỏ qua
assert.ok(ui.includes('translateOnly ? { example_vi: vi }'));
console.log('missing-words-export ok');

// bản dịch nối liền trong example_jp được tính là đã có bản dịch
{
  const { splitExample, buildItems } = await import('../src/features/sentence-bridge.js');
  const w = { id: 'z', kanji: '単純', reading: 'たんじゅん', meaning: 'đơn giản', example_jp: '問題は思ったより単純だった。(Vấn đề đơn giản hơn tôi nghĩ.)', example_vi: '' };
  const sp = splitExample(w);
  assert.equal(sp.jp, '問題は思ったより単純だった。');
  assert.equal(sp.vi, 'Vấn đề đơn giản hơn tôi nghĩ.');
  assert.equal(sp.embedded, true);
  assert.equal(needsExample(w), null);
  assert.equal(buildItems([w]).length, 1);
  assert.equal(buildItems([w])[0].vi, 'Vấn đề đơn giản hơn tôi nghĩ.');
  assert.equal(buildMissingWordsText([w]).count, 0);
  // example_vi riêng luôn được ưu tiên; câu không có bản dịch vẫn là 'translate'; không có câu là 'new'
  assert.equal(splitExample({ example_jp: '水を飲む。', example_vi: 'Uống nước.' }).vi, 'Uống nước.');
  assert.equal(needsExample({ example_jp: '水を飲む。' }), 'translate');
  assert.equal(needsExample({}), 'new');
  assert.equal(splitExample({ example_jp: '水を飲む。' }).jp, '水を飲む。');
}
console.log('embedded translation ok');
