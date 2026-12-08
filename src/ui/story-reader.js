// Story Reader: đọc một chương đã publish. Ngữ pháp bấm được qua AnnotatedStory; bản dịch tiếng Việt ẩn mặc định.
// Chỉ hiển thị: không ghi tiến độ, SRS hay XP.
import React from 'react';
import { AnnotatedStory } from './annotated-story.js';
import { chapterParagraphs } from '../features/story-data.js';
import { onAccentText } from './today.js';

export function StoryReader({ series, chapterId, inventory, theme: a, onBack, onOpenChapter, completed = false, canTrack = false, onMarkRead }) {
  const E = React.createElement;
  const [showVi, setShowVi] = React.useState(false);
  const idx = series.chapters.findIndex((c) => c.id === chapterId);
  const chapter = series.chapters[idx];
  const row = chapter ? chapter.row : {};
  const paragraphs = React.useMemo(() => chapterParagraphs(row.body_ja), [row.body_ja]);
  const viParagraphs = React.useMemo(() => chapterParagraphs(row.translation_vi), [row.translation_vi]);
  if (!chapter) return null;
  const next = series.chapters[idx + 1];
  const soft = { backgroundColor: a.accentSoft, color: a.text };
  const card = { backgroundColor: a.card, borderColor: a.border, color: a.text };

  return E('div', { className: 'space-y-4' },
    E('button', { type: 'button', onClick: onBack, className: 'tap-fx text-xs font-extrabold px-3 py-1.5 rounded-xl', style: soft }, '◀ Danh sách chương'),
    E('div', { className: 'space-y-1' },
      E('p', { className: 'text-[11px] font-extrabold opacity-80' }, series.title),
      E('h3', { className: 'font-extrabold text-lg', lang: 'ja' }, row.title_ja || chapter.title)),
    E('div', { style: card, className: 'p-4 sm:p-5 rounded-3xl border' },
      paragraphs.length > 0
        ? E(AnnotatedStory, { chapterId: chapter.id, paragraphs, inventory, theme: a })
        : E('p', { className: 'text-sm opacity-80' }, 'Chương này chưa có nội dung.')),
    viParagraphs.length > 0 && E('div', { className: 'space-y-2' },
      E('button', { type: 'button', 'aria-expanded': showVi, onClick: () => setShowVi(!showVi), className: 'tap-fx px-3 py-1.5 rounded-xl text-xs font-extrabold', style: soft },
        showVi ? 'Ẩn bản dịch' : 'Xem bản dịch'),
      showVi && E('div', { style: card, className: 'p-4 sm:p-5 rounded-3xl border space-y-2 text-sm' },
        viParagraphs.map((p, i) => E('p', { key: i }, p)))),
    E('div', { className: 'space-y-2' },
      completed
        ? E('p', { className: 'text-xs font-extrabold text-center', style: { color: a.accent } }, '✓ Bạn đã đọc xong chương này')
        : canTrack
          ? E('button', { type: 'button', onClick: onMarkRead, className: 'tap-fx w-full px-4 py-2.5 rounded-xl text-xs font-extrabold', style: soft }, 'Đánh dấu đã đọc xong')
          : E('p', { className: 'text-[11px] font-bold opacity-80 text-center' }, 'Đăng nhập để lưu tiến độ đọc.')),
    next && E('button', {
      type: 'button', onClick: () => onOpenChapter && onOpenChapter(series, next),
      className: 'tap-fx w-full px-4 py-2.5 rounded-xl text-xs font-extrabold',
      style: { backgroundColor: a.accent, color: onAccentText(a.accent) },
    }, 'Chương kế tiếp ▶'));
}
