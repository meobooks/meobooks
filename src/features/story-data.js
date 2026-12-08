// Dữ liệu truyện từ Supabase (story_series, story_chapters) -> dạng Story Library và Story Reader dùng.
// Hàm thuần: không React, không mạng. RLS đã chỉ trả bản ghi published; lọc lại ở đây để không phụ thuộc vào đó.

const str = (v) => String(v == null ? '' : v).trim();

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
      return {
        id: s.id,
        slug: s.slug,
        title: str(s.title_vi) || str(s.title_ja),
        cover: s.cover_path && coverUrl ? coverUrl(s.cover_path) : null,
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
