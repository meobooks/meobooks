// Cấu hình giao diện Story Library (Lantern Lane tiếng Nhật). Chỉ là nhãn lọc, không phải dữ liệu truyện.
// Danh sách series sẽ lấy từ nguồn dữ liệu riêng ở giai đoạn sau.

export const STORY_GENRES = [
  { id: 'isekai', title: 'Xuyên không', icon: '🌌' },
  { id: 'rebirth', title: 'Trọng sinh', icon: '🔁' },
  { id: 'comeback', title: 'Vả mặt, phản công', icon: '⚡' },
  { id: 'palace', title: 'Cung đấu', icon: '👑' },
  { id: 'detective', title: 'Trinh thám', icon: '🔍' },
  { id: 'school', title: 'Học đường', icon: '🎒' },
  { id: 'slice', title: 'Đời thường', icon: '🍵' },
  { id: 'fantasy', title: 'Fantasy', icon: '🧚' },
];

export const STORY_LEVELS = [
  { id: 'all', title: 'Tất cả' },
  { id: 'n2', title: 'N2' },
  { id: 'n1', title: 'N1' },
  { id: 'mixed', title: 'Mixed' },
];

// Lọc series theo thể loại và cấp độ ('all' = không lọc). Hàm thuần.
export function filterSeries(series, genre, level) {
  return (series || []).filter((s) =>
    (genre === 'all' || s.genre === genre) && (level === 'all' || s.level === level));
}
