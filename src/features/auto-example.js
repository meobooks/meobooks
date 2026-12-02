// Tự tạo câu ví dụ cho từ mới thêm vào kho (qua AI, dùng API key đã nhập). Dựng prompt và kiểm tra kết quả là hàm thuần.
// Câu chỉ được nhận khi Xây Câu có thể cắt được, để trò chơi dùng được ngay.
import { askClaude } from './lookup.js';
import { buildItems, findTarget, splitExample } from './sentence-bridge.js';

const LATIN_RE = /[A-Za-zÀ-ỹĐđ]/;

export const buildExamplePrompt = (v) => {
  const word = String(v.kanji || v.word || '').trim();
  const reading = String(v.reading || '').trim();
  const meaning = String(v.meaning || '').trim();
  return [
    'Viết MỘT câu ví dụ tiếng Nhật tự nhiên, ngắn (khoảng 6–14 ký tự), trình độ JLPT N3–N2.',
    'Từ cần dùng, viết đúng nguyên văn: "' + word + '"' + (reading ? ' (' + reading + ')' : '') + (meaning ? ', nghĩa: ' + meaning : '') + '.',
    'Câu chỉ dùng chữ Nhật, không có chữ Latin. Có trợ từ (は、が、を、に、で、と、も、へ、の) để tách được thành nhiều cụm.',
    'Kèm bản dịch tiếng Việt tự nhiên.',
    'Chỉ trả về JSON, không kèm giải thích: {"example_jp":"...","example_vi":"..."}',
  ].join('\n');
};

// Kiểm tra câu AI trả về: có đủ hai trường, câu tiếng Nhật không lẫn chữ Latin, chứa từ, và cắt được thành cụm.
// Trả về { example_jp, example_vi } nếu dùng được, ngược lại null.
export const validateExample = (obj, v) => {
  const jp = String(obj?.example_jp || '').trim();
  const vi = String(obj?.example_vi || '').trim();
  if (!jp || !vi || LATIN_RE.test(jp)) return null;
  const ok = buildItems([{ ...v, example_jp: jp, example_vi: vi }]).length === 1;
  return ok ? { example_jp: jp, example_vi: vi } : null;
};

// Gọi AI tạo câu cho từ v. Không ném lỗi: nếu chưa có API key hoặc AI lỗi thì trả về null.
export const autoExample = async (v) => {
  try {
    const obj = await askClaude(buildExamplePrompt(v));
    return validateExample(obj, v);
  } catch {
    return null;
  }
};

// Từ cần bổ sung: 'new' chưa có câu; 'translate' có câu tiếng Nhật nhưng thiếu bản dịch; null nếu đủ.
// Bản dịch nối liền trong example_jp (vd "câu。(Vấn đề…)") được tính là đã có bản dịch.
export const needsExample = (v) => {
  const { jp, vi } = splitExample(v);
  if (!jp) return 'new';
  if (!vi) return 'translate';
  return null;
};

export const buildTranslatePrompt = (v) => [
  'Dịch câu tiếng Nhật sau sang tiếng Việt tự nhiên. Không đổi câu tiếng Nhật.',
  'Câu: ' + String(v.example_jp || '').trim(),
  'Chỉ trả về JSON, không kèm giải thích: {"example_vi":"..."}',
].join('\n');

// Trả về phần cần lưu cho một từ, hoặc null nếu AI cho kết quả không dùng được. Lỗi gọi AI được ném ra.
export const fillOne = async (v, askFn = askClaude) => {
  const mode = needsExample(v);
  if (!mode) return null;
  if (mode === 'new') return validateExample(await askFn(buildExamplePrompt(v)), v);
  const vi = String((await askFn(buildTranslatePrompt(v)))?.example_vi || '').trim();
  return vi ? { example_vi: vi } : null;
};

// Chạy tuần tự cho cả kho. Dừng sớm khi lỗi liên tiếp (thường là sai hoặc thiếu API key).
export const backfillExamples = async (vocab, { askFn = askClaude, onPatch, onProgress, delayMs = 300, maxErrors = 3 } = {}) => {
  const todo = (vocab || []).filter((v) => needsExample(v));
  let done = 0, filled = 0, errors = 0, consecutive = 0;
  for (const v of todo) {
    let patch = null;
    try {
      patch = await fillOne(v, askFn);
      consecutive = 0;
    } catch {
      errors++;
      consecutive++;
      if (consecutive >= maxErrors) break;
    }
    if (patch) {
      filled++;
      if (onPatch) await onPatch(v.id, patch);
    }
    done++;
    if (onProgress) onProgress(done, todo.length);
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
  }
  return { total: todo.length, done, filled, errors };
};

// Văn bản để sao chép sang AI bên ngoài: liệt kê các từ chưa có câu ('new') và các từ có câu nhưng thiếu bản dịch ('translate').
// AI trả lời mỗi từ một dòng "câu tiếng Nhật | bản dịch tiếng Việt" để dán thẳng vào ô "Thêm hàng loạt" (parseBulkLines/matchBulk).
export const buildMissingWordsText = (vocab) => {
  const list = (vocab || []).filter((v) => needsExample(v) && String(v.kanji || v.word || '').trim());
  if (!list.length) return { text: '', count: 0 };
  const nNew = list.filter((v) => needsExample(v) === 'new').length;
  const lines = list.map((v, i) => {
    const word = String(v.kanji || v.word || '').trim();
    const reading = String(v.reading || '').trim();
    const meaning = String(v.meaning || '').trim();
    const head = (i + 1) + '. ' + word + (reading && reading !== word ? ' (' + reading + ')' : '') + (meaning ? ' — ' + meaning : '');
    return needsExample(v) === 'translate' ? head + ' | Câu có sẵn: ' + splitExample(v).jp : head;
  });
  const text = [
    'Với mỗi từ dưới đây, hãy trả lời đúng MỘT dòng.',
    '- Từ KHÔNG kèm "Câu có sẵn": viết một câu ví dụ tiếng Nhật tự nhiên, ngắn (khoảng 6–14 ký tự), trình độ JLPT N3–N2. Câu phải chứa đúng từ đó, viết ĐÚNG NGUYÊN VĂN ở dạng từ điển như trong danh sách: KHÔNG chia đuôi, KHÔNG đổi thể (không dùng ます/ない/た/て/ば/được động/sai khiến…, ví dụ từ 偏る thì viết 偏る chứ không viết 偏らない hay 偏った); nếu từ có nhiều cách viết ngăn bằng dấu cách thì chỉ dùng đúng MỘT cách viết, giữ nguyên chữ. Có thể dùng dạng từ điển ngay trước danh từ hoặc trước ように、ために、こと、の. Chỉ dùng chữ Nhật, không có chữ Latin, có trợ từ (は、が、を、に、で、と、も、へ、の) để tách được thành nhiều cụm. Kèm bản dịch tiếng Việt tự nhiên.',
    '- Từ CÓ "Câu có sẵn": GIỮ NGUYÊN câu tiếng Nhật đó (không sửa), chỉ dịch sang tiếng Việt tự nhiên.',
    'Định dạng mỗi dòng: câu tiếng Nhật | bản dịch tiếng Việt',
    'Giữ đúng thứ tự danh sách. Không đánh số, không giải thích, không thêm dòng nào khác.',
    '',
    'Danh sách ' + list.length + ' từ (' + nNew + ' từ chưa có câu, ' + (list.length - nNew) + ' từ cần dịch):',
    ...lines,
  ].join('\n');
  return { text, count: list.length };
};

// Câu do người dùng nhập có dùng được trong Xây Câu không: có từ đánh dấu và cắt được thành cụm.
export const canUseSentence = (v, jp, vi) => {
  if (!String(jp || '').trim() || !String(vi || '').trim()) return false;
  return buildItems([{ ...v, example_jp: String(jp).trim(), example_vi: String(vi).trim() }]).length === 1;
};

// Đọc nhiều dòng "câu tiếng Nhật | bản dịch" (ngăn bằng | hoặc tab). Dòng trống bị bỏ qua.
export const parseBulkLines = (text) =>
  String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const parts = l.split(/\s*\|\s*|\t/);
    return { jp: (parts[0] || '').trim(), vi: parts.slice(1).join(' | ').trim() };
  }).filter((x) => x.jp);

// Ghép mỗi dòng với một từ còn thiếu (kiểu 'new') có mặt trong câu và dùng được. Mỗi từ chỉ nhận một câu.
export const matchBulk = (lines, vocab) => {
  const list = vocab || [];
  const used = new Set();
  const pairs = [];
  const skippedLines = [];
  const skippedInfo = [];
  let ptr = -1; // AI trả lời theo thứ tự danh sách: ưu tiên từ đứng sau từ vừa khớp, tránh dòng bị từ khác giành mất
  const norm = (x) => String(x || '').replace(/\s+/g, '');
  lines.forEach(({ jp, vi }) => {
    const ok = (x) => !used.has(x.id) && needsExample(x) === 'new' && findTarget(x, jp) && canUseSentence(x, jp, vi);
    let idx = list.findIndex((x, i) => i > ptr && ok(x));
    if (idx < 0) idx = list.findIndex(ok);
    if (idx >= 0) { const v = list[idx]; used.add(v.id); ptr = idx; pairs.push({ v, jp, vi }); return; }
    // Từ đã có câu tiếng Nhật nhưng thiếu bản dịch: nhận dòng có đúng câu đó kèm bản dịch, chỉ cập nhật bản dịch
    const t = vi && list.find((x) => !used.has(x.id) && needsExample(x) === 'translate' && norm(splitExample(x).jp) === norm(jp));
    if (t) { used.add(t.id); pairs.push({ v: t, jp: splitExample(t).jp, vi, translateOnly: true }); return; }
    // Không khớp: ghi lý do để báo cho người dùng
    let reason = 'không có từ nào còn thiếu nằm trong câu (kiểm tra chính tả)';
    if (!String(vi || '').trim()) reason = 'thiếu bản dịch sau dấu |';
    else if (list.some((x) => needsExample(x) === 'new' && !used.has(x.id) && findTarget(x, jp))) reason = 'câu không chia được thành 2–8 cụm hoặc có chữ Latin';
    else if (list.some((x) => !needsExample(x) && findTarget(x, jp))) reason = 'từ trong câu đã có câu ví dụ rồi';
    skippedLines.push(jp);
    skippedInfo.push({ jp, reason });
  });
  const skipped = skippedLines.length;
  return { pairs, skipped, skippedLines, skippedInfo };
};
