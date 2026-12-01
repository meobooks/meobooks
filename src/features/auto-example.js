// Tự tạo câu ví dụ cho từ mới thêm vào kho (qua AI, dùng API key đã nhập). Dựng prompt và kiểm tra kết quả là hàm thuần.
// Câu chỉ được nhận khi Xây Câu có thể cắt được, để trò chơi dùng được ngay.
import { askClaude } from './lookup.js';
import { buildItems } from './sentence-bridge.js';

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
