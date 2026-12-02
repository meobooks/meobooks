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

// câu dùng dạng chia của động từ / tính từ vẫn khớp từ ở dạng từ điển; câu viết sai chính tả thì bị bỏ và được báo
{
  const mk = (id, kanji, reading, meaning) => ({ id, kanji, reading, meaning });
  const vs = [mk('1', '焦げる', 'こげる', 'cháy'), mk('2', '漏らす', 'もらす', 'làm lộ'), mk('3', '整う', 'ととのう', 'chuẩn bị xong'),
    mk('4', '荒らす', 'あらす', 'lục lọi'), mk('5', '荒れる', 'あれる', 'động'), mk('6', '偏る', 'かたよる', 'lệch'), mk('7', 'しょっちゅう', 'しょっちゅう', 'suốt ngày')];
  const text = 'パンが焦げてしまった。 | Bánh mì bị cháy.\n秘密を漏らさないで。 | Đừng làm lộ.\n準備が整って出発する。 | Sẵn sàng thì xuất phát.\n部屋を荒らされた。 | Phòng bị lục.\n海が荒れて船が出ない。 | Biển động.\n栄養が偏らないようにする。 | Đừng lệch.\n彼はしょっしゅう文句を言う。 | Suốt ngày phàn nàn.';
  const m = matchBulk(parseBulkLines(text), vs);
  assert.deepEqual(m.pairs.map((p) => p.v.id).sort(), ['1', '2', '3', '4', '5', '6']);
  assert.equal(m.pairs.find((p) => p.v.id === '4').jp, '部屋を荒らされた。'); // 荒らす không bị 荒れる giành mất
  assert.equal(m.skipped, 1);
  assert.deepEqual(m.skippedLines, ['彼はしょっしゅう文句を言う。']);
}
{
  const { findTarget } = await import('../src/features/sentence-bridge.js');
  assert.equal(findTarget({ kanji: '終わる', reading: 'おわる' }, '宿題はほぼ終わった。'), '終わ');
  assert.equal(findTarget({ kanji: '整う', reading: 'ととのう' }, '整理をする。'), ''); // gốc 1 ký tự phải đi liền kana
  assert.equal(findTarget({ kanji: 'デモ', reading: 'でも' }, 'デ'), '');
  assert.equal(findTarget({ kanji: '食べる' }, '食べる'), '食べる'); // nguyên văn vẫn ưu tiên
}
console.log('conjugated match ok');

// thứ tự danh sách: dòng không bị từ khác đứng trước giành mất; lý do bỏ dòng được nêu rõ
{
  const vs = [{ id: 'a', kanji: '栄養', reading: 'えいよう', meaning: 'dinh dưỡng' }, { id: 'b', kanji: '偏る', reading: 'かたよる', meaning: 'lệch' },
    { id: 'c', kanji: '準備', reading: 'じゅんび', meaning: 'chuẩn bị', example_jp: '準備をする。', example_vi: 'Chuẩn bị.' }];
  // câu chứa cả 栄養 và 偏る: dòng 1 là của 栄養, dòng 2 là của 偏る
  const m = matchBulk(parseBulkLines('栄養を取る。 | Bổ sung dinh dưỡng.\n栄養が偏らないようにする。 | Không để dinh dưỡng lệch.\n準備が整った。 | Chuẩn bị xong.\nこれは別の文です。 | Đây là câu khác.\n水を飲む。'), vs);
  assert.equal(m.pairs.find((p) => p.v.id === 'a').jp, '栄養を取る。');
  assert.equal(m.pairs.find((p) => p.v.id === 'b').jp, '栄養が偏らないようにする。');
  assert.equal(m.skipped, 3);
  assert.ok(m.skippedInfo.find((x) => x.jp.startsWith('準備')).reason.includes('đã có câu'));
  assert.ok(m.skippedInfo.find((x) => x.jp.startsWith('これ')).reason.includes('chính tả'));
  assert.ok(m.skippedInfo.find((x) => x.jp.startsWith('水')).reason.includes('bản dịch'));
}
console.log('order + reasons ok');

// ô từ ghi nhiều cách viết "偏る　片寄る": khớp từng cách viết, kể cả dạng chia; prompt dặn AI giữ dạng từ điển
{
  const { findTarget } = await import('../src/features/sentence-bridge.js');
  const v = { id: 'x', kanji: '偏る　片寄る', reading: 'かたよる', meaning: 'dồn về 1 phía' };
  assert.equal(findTarget(v, '栄養が偏る原因を調べる。'), '偏る');
  assert.equal(findTarget(v, '栄養が偏らないようにする。'), '偏');
  assert.equal(findTarget(v, '重心が片寄っている。'), '片寄');
  assert.equal(findTarget({ kanji: '整う　調う', reading: 'ととのう' }, '準備が整う。'), '整う');
  assert.equal(matchBulk(parseBulkLines('栄養が偏る原因を調べる。 | Tìm nguyên nhân dinh dưỡng bị lệch.'), [v]).pairs.length, 1);
  const { text } = buildMissingWordsText([v]);
  assert.ok(text.includes('ĐÚNG NGUYÊN VĂN ở dạng từ điển') && text.includes('KHÔNG chia đuôi'));
}
console.log('multi-form words ok');
