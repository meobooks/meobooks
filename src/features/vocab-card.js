// Logic thuần của thẻ từ vựng (VocabCards): tách câu ví dụ để tô từ mục tiêu, tách dòng "Cách dùng".
const KANJI = /[一-鿿々]/;
const KANA_TAIL = /[぀-ゟ゠-ヿー]+$/;

// Tách câu ví dụ thành các đoạn, đánh dấu đoạn khớp từ vựng mục tiêu.
// Thử nguyên từ trước; nếu không có (động từ/tính từ chia đuôi) thì thử phần gốc Kanji (bỏ okurigana cuối).
export function splitByWord(sentence, word) {
  const s = String(sentence || '');
  const w = String(word || '').replace(/[～〜~\s]/g, '');
  if (!s) return [];
  if (!w) return [{ t: s, hit: false }];
  let target = s.includes(w) ? w : '';
  if (!target && KANJI.test(w)) {
    const stem = w.replace(KANA_TAIL, '');
    if (stem && stem !== w && s.includes(stem)) target = stem;
  }
  if (!target) return [{ t: s, hit: false }];
  const at = s.indexOf(target);
  const out = [];
  if (at > 0) out.push({ t: s.slice(0, at), hit: false });
  out.push({ t: target, hit: true });
  if (at + target.length < s.length) out.push({ t: s.slice(at + target.length), hit: false });
  return out;
}

// "Cách dùng" trong dữ liệu được nối bằng " ／ ": tách lại thành từng dòng để dễ đọc.
export function usageLines(text) {
  return String(text || '').split(/\s*／\s*/).map((x) => x.trim()).filter(Boolean);
}
