// Story Library: khu vực Story trong Lantern Lane (tiếng Nhật). Giai đoạn này chỉ có giao diện thư viện,
// chưa có đọc truyện, bảng Supabase hay mini quiz. `series` mặc định rỗng và sẽ được nạp ở giai đoạn sau.
// Mỗi series: { id, title, cover, description, genre, level: 'n2'|'n1'|'mixed', chapters: [{id, title}], readCount }.
// Danh sách series hiển thị dạng accordion giống các sách của N2/N1: mặc định đóng, mở một thẻ thì thẻ khác tự đóng.
import React from 'react';
import { STORY_GENRES, STORY_LEVELS, filterSeries } from '../data/story-meta.js';
import { onAccentText } from './today.js';

export function StoryLibrary({ theme: a, series = [], onOpenChapter }) {
  const E = React.createElement;
  const [genre, setGenre] = React.useState('all');
  const [level, setLevel] = React.useState('all');
  const [openId, setOpenId] = React.useState(null);
  const list = filterSeries(series, genre, level);
  const chip = (on) => ({ backgroundColor: on ? a.accent : a.accentSoft, color: on ? '#fff' : a.text });
  const card = { backgroundColor: a.card, borderColor: a.border, color: a.text };
  const genreOf = (id) => STORY_GENRES.find((g) => g.id === id);
  const pick = (setter) => (v) => { setter(v); setOpenId(null); };
  const setGenreClosed = pick(setGenre);
  const setLevelClosed = pick(setLevel);
  const genreButton = (id, title, icon) => {
    const on = genre === id;
    return E('button', {
      key: id, type: 'button', 'aria-pressed': on, onClick: () => setGenreClosed(id),
      className: 'story-genre-btn tap-fx rounded-xl border-2 font-extrabold',
      style: { backgroundColor: on ? a.accent : a.card, borderColor: on ? a.accent : a.border, color: on ? onAccentText(a.accent) : a.text },
    },
      icon && E('span', { className: 'story-genre-icon', 'aria-hidden': true }, icon),
      E('span', { className: 'story-genre-label' }, title));
  };

  return E('div', { className: 'space-y-4' },
    E('div', { style: card, className: 'p-4 rounded-3xl border flex items-center gap-3' },
      E('div', { className: 'text-3xl', 'aria-hidden': true }, '📖'),
      E('div', { className: 'space-y-0.5' },
        E('h3', { className: 'font-extrabold text-base' }, 'Story Library'),
        E('p', { className: 'text-xs font-bold opacity-80' }, 'Học ngữ pháp qua những câu chuyện: truyện kể bằng tiếng Việt, thoại tiếng Nhật có dịch và giải thích.'))),
    E('div', { className: 'space-y-2' },
      E('div', { className: 'story-genre-grid', role: 'group', 'aria-label': 'Thể loại' },
        genreButton('all', 'Mọi thể loại'),
        STORY_GENRES.map((g) => genreButton(g.id, g.title, g.icon))),
      E('div', { className: 'flex flex-wrap gap-2', role: 'group', 'aria-label': 'Cấp độ' },
        STORY_LEVELS.map((x) => E('button', { key: x.id, onClick: () => setLevelClosed(x.id), className: 'tap-fx px-3 py-1.5 rounded-xl text-xs font-extrabold', style: chip(level === x.id) }, x.title)))),
    list.length === 0
      ? E('div', { style: card, className: 'p-8 rounded-3xl border text-center space-y-2' },
          E('div', { className: 'text-4xl', 'aria-hidden': true }, '🏮'),
          E('p', { className: 'text-sm font-bold opacity-80' }, series.length === 0 ? 'Những câu chuyện đầu tiên đang được thắp đèn, bạn quay lại sau nhé 🏮' : 'Chưa có truyện phù hợp với bộ lọc này.'))
      : list.map((s) => {
          const chapters = s.chapters || [];
          const total = chapters.length;
          const read = Math.min(s.readCount || 0, total);
          const pct = total ? Math.round(read * 100 / total) : 0;
          const isClosed = openId !== s.id;
          const g = genreOf(s.genre);
          const next = chapters[read];
          return E('div', { key: s.id, style: card, className: 'p-4 sm:p-5 rounded-3xl border space-y-3' },
            E('button', { onClick: () => setOpenId(isClosed ? s.id : null), 'aria-expanded': !isClosed, className: 'w-full flex items-center justify-between gap-2 text-left' },
              E('span', { className: 'min-w-0 space-y-1' },
                E('span', { className: 'block font-extrabold text-base' }, s.title),
                E('span', { className: 'flex flex-wrap gap-1.5 text-[11px] font-extrabold' },
                  g && E('span', { className: 'px-2 py-0.5 rounded-lg', style: { backgroundColor: a.accentSoft } }, g.title),
                  E('span', { className: 'px-2 py-0.5 rounded-lg', style: { backgroundColor: a.accentSoft } }, s.level === 'mixed' ? 'Mixed' : String(s.level || '').toUpperCase()))),
              E('span', { className: 'text-xs font-extrabold flex items-center gap-1.5 shrink-0' },
                E('span', null, total && read === total ? '✓ Hoàn thành' : read + '/' + total + ' chương'),
                E('span', { 'aria-hidden': true, className: 'inline-block transition-transform duration-200', style: { transform: isClosed ? 'rotate(0deg)' : 'rotate(90deg)' } }, '▸'))),
            E('div', { className: 'space-y-1' },
              E('div', { className: 'w-full h-2.5 rounded-full overflow-hidden', style: { backgroundColor: a.accentSoft } },
                E('div', { className: 'h-full rounded-full transition-all duration-500', style: { width: pct + '%', backgroundColor: a.accent } })),
              E('p', { className: 'text-[11px] font-extrabold opacity-80 text-right' }, pct + '%')),
            !isClosed && E('div', { className: 'space-y-3' },
              s.cover && E('img', { src: s.cover, alt: s.title, loading: 'lazy', className: 'w-full max-h-48 object-cover rounded-2xl' }),
              s.description && E('p', { className: 'text-xs opacity-80' }, s.description),
              total > 1 && next && E('button', { onClick: () => onOpenChapter && onOpenChapter(s, next), className: 'tap-fx w-full px-4 py-2.5 rounded-xl text-xs font-extrabold', style: { backgroundColor: a.accent, color: '#fff' } }, 'Tiếp tục chương kế tiếp ▶'),
              E('div', { className: 'max-h-80 overflow-y-auto pr-1 space-y-2' }, chapters.map((c, i) =>
                E('button', { key: c.id, onClick: () => onOpenChapter && onOpenChapter(s, c), className: 'tap-fx w-full text-left rounded-2xl px-4 py-3 flex items-center justify-between gap-2', style: { backgroundColor: a.accentSoft, color: a.text } },
                  E('span', { className: 'font-bold text-sm' }, c.title || ('Chương ' + (i + 1))),
                  E('span', { className: 'text-xs font-extrabold' }, i < read ? '✓ Xong' : 'Đọc ▶'))))));
        }));
}
