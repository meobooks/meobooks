// Interactive Grammar trong truyện: logic thuần (không React, không DOM, không mạng).
//
// Annotation tường minh nằm ngay trong văn bản truyện:   {{grammar-id|đoạn chữ hiển thị}}
// Ví dụ cú pháp:  若い{{n1-shiori-2|がゆえ}}の失敗
// Không dò chuỗi tự động: chỉ đoạn được đánh dấu mới tương tác.
//
// Kiến thức KHÔNG được chép vào truyện. Mỗi lần hiển thị đều tra theo id trong các dòng
// roadmap_lessons đang có, nên sửa bài gốc là mọi vị trí trong truyện đổi theo.
import { isGrammarLesson } from './grammar-review.js';

const MARK = /\{\{([^{}|]*)\|([^{}|]*)\}\}/g;
const str = (v) => String(v == null ? '' : v).trim();

// Tách một đoạn văn thành các phần chữ thường và phần ngữ pháp.
// start/end là phạm vi trong văn bản ĐÃ bỏ ký hiệu (văn bản người đọc thấy).
// Đánh dấu hỏng (thiếu id, thiếu chữ, thiếu ngoặc) được báo trong errors, không đoán.
export function parseAnnotated(source) {
  const raw = String(source == null ? '' : source);
  const segments = [];
  const errors = [];
  let plain = '';
  let last = 0;
  const pushText = (text) => {
    if (!text) return;
    if (text.includes('{{') || text.includes('}}')) errors.push('Ký hiệu đánh dấu không khép đúng: ' + text.trim().slice(0, 40));
    segments.push({ type: 'text', text, start: plain.length, end: plain.length + text.length });
    plain += text;
  };
  for (const m of raw.matchAll(MARK)) {
    pushText(raw.slice(last, m.index));
    last = m.index + m[0].length;
    const id = m[1].trim();
    const text = m[2];
    if (!id || !text.trim()) {
      errors.push('Đánh dấu thiếu Grammar ID hoặc thiếu chữ: ' + m[0]);
      pushText(text);
      continue;
    }
    segments.push({ type: 'grammar', id, text, start: plain.length, end: plain.length + text.length });
    plain += text;
  }
  pushText(raw.slice(last));
  return { segments, plain, errors };
}

// Một mục kiến thức lấy nguyên từ bài học gốc. Không sửa, không bổ sung nội dung.
export function entryFromLesson(lesson, book) {
  const f = lesson.fields || {};
  return {
    id: String(lesson.id),
    level: str(book && book.level).toUpperCase(),
    structure: str(lesson.title),
    meaning: str(f.meaning),
    connection: str(f.connection),
    context: str(f.context),
    mistake: str(f.mistake),
    similar: str(f.similar),
    difference: str(f.difference),
    tip: str(f.tip),
    example: str(f.example),
    translation: str(f.translation),
  };
}

// Bảng tra id -> mục kiến thức, dựng từ roadmap_lessons + roadmap_books.
export function buildInventory(lessons, books) {
  const bookById = new Map((books || []).map((b) => [b.id, b]));
  const map = new Map();
  for (const l of lessons || []) {
    if (isGrammarLesson(l)) map.set(String(l.id), entryFromLesson(l, bookById.get(l.book_id)));
  }
  return map;
}

// Kiểm tra một chương trước khi xuất bản: id nào dùng, id nào thiếu, mục nào thiếu dữ liệu.
export function auditChapter(paragraphs, inventory) {
  const used = new Map();
  const errors = [];
  (paragraphs || []).forEach((p, i) => {
    const r = parseAnnotated(p);
    r.errors.forEach((e) => errors.push('Đoạn ' + (i + 1) + ': ' + e));
    r.segments.filter((s) => s.type === 'grammar').forEach((s) => used.set(s.id, (used.get(s.id) || 0) + 1));
  });
  const REQUIRED = ['level', 'structure', 'meaning', 'connection', 'context', 'example', 'translation'];
  const missingIds = [];
  const incomplete = [];
  for (const id of used.keys()) {
    const e = inventory.get(id);
    if (!e) { missingIds.push(id); continue; }
    const fields = REQUIRED.filter((k) => !e[k]);
    if (fields.length) incomplete.push({ id, fields });
  }
  return { used: Object.fromEntries(used), missingIds, incomplete, errors };
}

// Bấm lại đúng vị trí đang mở thì đóng; bấm chỗ khác (kể cả cùng id) thì chuyển sang chỗ đó.
export function toggleOpen(open, next) {
  return open && open.key === next.key ? null : next;
}

// Thẻ đặt ở nửa màn hình đối diện với cụm từ vừa bấm để không che chính cụm từ đó.
export function cardPlacement(anchorTop, anchorBottom, viewportHeight) {
  return (anchorTop + anchorBottom) / 2 > viewportHeight / 2 ? 'top' : 'bottom';
}
