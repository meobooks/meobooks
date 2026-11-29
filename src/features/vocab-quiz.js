// Kiểm tra từ vựng trong trang ghi chép (chuyển từ PageRead của app cũ). Hàm thuần, không đụng DOM.
// mode: "w2m" = Từ → Nghĩa (đề là từ, nhập nghĩa); "m2w" = Nghĩa → Từ (đề là nghĩa, nhập từ).

export const normQ = (x) =>
  String(x || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[\s.,;:!?'"。，、；：！？]/g, '');

export function quizOk(row, mode, value) {
  const a = normQ(value);
  if (!a) return false;
  if (mode === 'w2m') {
    return normQ(row.meaning) === a
      || String(row.meaning || '').split(/[;,；，、\/]/).some((x) => normQ(x) === a);
  }
  return a === normQ(row.word) || (!!row.reading && a === normQ(row.reading));
}

export const quizExpected = (row, mode) => (mode === 'w2m' ? (row.meaning || '') : (row.word || ''));

export function quizScore(rows, mode, ans) {
  return rows.filter((r) => quizOk(r, mode, (ans || {})[r.id])).length;
}
