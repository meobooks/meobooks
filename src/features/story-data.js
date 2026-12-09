// Dữ liệu truyện từ Supabase (story_series, story_chapters) -> dạng Story Library và Story Reader dùng.
// Hàm thuần: không React, không mạng. RLS đã chỉ trả bản ghi published; lọc lại ở đây để không phụ thuộc vào đó.

const str = (v) => String(v == null ? '' : v).trim();

// Ảnh bìa nằm trong bucket story-covers với object key 'story-covers/<tên file>'.
// cover_path chỉ lưu tên file (theo COVER_RE của tools/story-sql/generate.mjs).
const COVER_FOLDER = 'story-covers';
const COVER_FILE_RE = /^[a-z0-9][a-z0-9._-]*\.(jpe?g|png|webp)$/i;

// Trả về object key đầy đủ để tạo public URL, hoặc null nếu cover_path trống/sai định dạng.
// Chuẩn hóa: trim, bỏ '/' đầu, bỏ mọi tiền tố 'story-covers/' lặp lại để không ghép folder hai lần.
export function coverObjectKey(coverPath) {
  let p = str(coverPath).replace(/^\/+/, '');
  while (p.startsWith(COVER_FOLDER + '/')) p = p.slice(COVER_FOLDER.length + 1).replace(/^\/+/, '');
  if (!COVER_FILE_RE.test(p)) return null;
  return COVER_FOLDER + '/' + p;
}

// series: mảng dòng story_series; chapters: mảng dòng story_chapters.
// Series không có chương published thì không hiện. Chương xếp theo chapter_number.
// completed: Set các chapter id đã đọc xong. readCount = số chương đã đọc liên tiếp từ chương 1,
// để Story Library hiển thị "x/N" và chọn đúng chương kế tiếp.
// coverUrl(path) -> URL công khai của ảnh bìa; không truyền thì cover là null.
export function toStorySeries(seriesRows, chapterRows, completed = new Set(), coverUrl = null) {
  const bySeries = new Map();
  for (const c of chapterRows || []) {
    if (c.status !== 'published' || !c.series_id) continue;
    const list = bySeries.get(c.series_id) || [];
    list.push(c);
    bySeries.set(c.series_id, list);
  }
  return (seriesRows || [])
    .filter((s) => s.status === 'published')
    .map((s) => {
      const chapters = (bySeries.get(s.id) || [])
        .slice()
        .sort((a, b) => (a.chapter_number || 0) - (b.chapter_number || 0))
        .map((c) => ({
          id: c.id,
          title: str(c.title_vi) || str(c.title_ja) || 'Chương ' + c.chapter_number,
          row: c,
          completed: completed.has(c.id),
        }));
      let readCount = 0;
      while (readCount < chapters.length && chapters[readCount].completed) readCount++;
      const coverKey = coverObjectKey(s.cover_path);
      return {
        id: s.id,
        slug: s.slug,
        title: str(s.title_vi) || str(s.title_ja),
        cover: coverKey && coverUrl ? coverUrl(coverKey) : null,
        genre: s.genre || null,
        level: s.level,
        sort: s.sort || 0,
        chapters,
        readCount,
      };
    })
    .filter((s) => s.chapters.length > 0)
    .sort((a, b) => a.sort - b.sort);
}

// Mỗi dòng trong body_ja / translation_vi là một đoạn. Dòng trống bị bỏ.
export function chapterParagraphs(text) {
  return String(text == null ? '' : text)
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
