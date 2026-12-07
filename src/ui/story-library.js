// Story Library: khu vực Story trong Lantern Lane (tiếng Nhật). Giai đoạn này chỉ có giao diện thư viện,
// chưa có đọc truyện, bảng Supabase hay mini quiz. `series` mặc định rỗng và sẽ được nạp ở giai đoạn sau.
// Mỗi series: { id, title, cover, description, genre, level: 'n2'|'n1'|'mixed', chapters: [{id}], readCount }.
import React from 'react';
import { STORY_GENRES, STORY_LEVELS, filterSeries } from '../data/story-meta.js';

export function StoryLibrary({ theme: a, series = [], onOpenSeries }) {
  const E = React.createElement;
  const [genre, setGenre] = React.useState('all');
  const [level, setLevel] = React.useState('all');
  const list = filterSeries(series, genre, level);
  const chip = (on) => ({ backgroundColor: on ? a.accent : a.accentSoft, color: on ? '#fff' : a.text });
  const card = { backgroundColor: a.card, borderColor: a.border, color: a.text };
  const genreOf = (id) => STORY_GENRES.find((g) => g.id === id);

  return E('div', { className: 'space-y-4' },
    E('div', { style: card, className: 'p-5 rounded-3xl border flex items-center gap-4' },
      E('div', { className: 'text-4xl', 'aria-hidden': true }, '📖'),
      E('div', { className: 'space-y-1' },
        E('h3', { className: 'font-extrabold text-base' }, 'Story Library'),
        E('p', { className: 'text-xs font-bold opacity-80' }, 'Học ngữ pháp qua những câu chuyện: truyện kể bằng tiếng Việt, thoại tiếng Nhật có dịch và giải thích.'))),
    E('div', { className: 'space-y-2' },
      E('div', { className: 'flex flex-wrap gap-2', role: 'group', 'aria-label': 'Thể loại' },
        E('button', { onClick: () => setGenre('all'), className: 'tap-fx px-3 py-1.5 rounded-xl text-xs font-extrabold', style: chip(genre === 'all') }, 'Mọi thể loại'),
        STORY_GENRES.map((g) => E('button', { key: g.id, onClick: () => setGenre(g.id), className: 'tap-fx px-3 py-1.5 rounded-xl text-xs font-extrabold', style: chip(genre === g.id) }, g.icon + ' ' + g.title))),
      E('div', { className: 'flex flex-wrap gap-2', role: 'group', 'aria-label': 'Cấp độ' },
        STORY_LEVELS.map((x) => E('button', { key: x.id, onClick: () => setLevel(x.id), className: 'tap-fx px-3 py-1.5 rounded-xl text-xs font-extrabold', style: chip(level === x.id) }, x.title)))),
    list.length === 0
      ? E('div', { style: card, className: 'p-8 rounded-3xl border text-center space-y-2' },
          E('div', { className: 'text-4xl', 'aria-hidden': true }, '🏮'),
          E('p', { className: 'text-sm font-bold opacity-80' }, series.length === 0 ? 'Những câu chuyện đầu tiên đang được thắp đèn, bạn quay lại sau nhé 🏮' : 'Chưa có truyện phù hợp với bộ lọc này.'))
      : E('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-4' }, list.map((s) => {
          const total = (s.chapters || []).length;
          const read = Math.min(s.readCount || 0, total);
          const pct = total ? Math.round(read * 100 / total) : 0;
          const g = genreOf(s.genre);
          return E('button', { key: s.id, onClick: () => onOpenSeries && onOpenSeries(s), style: card, className: 'tap-fx text-left rounded-3xl border overflow-hidden flex flex-col' },
            s.cover
              ? E('img', { src: s.cover, alt: s.title, loading: 'lazy', className: 'w-full h-40 object-cover' })
              : E('div', { className: 'w-full h-40 flex items-center justify-center text-5xl', style: { backgroundColor: a.accentSoft }, 'aria-hidden': true }, (g && g.icon) || '📖'),
            E('div', { className: 'p-4 space-y-2' },
              E('h4', { className: 'font-extrabold text-sm' }, s.title),
              E('div', { className: 'flex flex-wrap gap-1.5 text-[11px] font-extrabold' },
                g && E('span', { className: 'px-2 py-0.5 rounded-lg', style: { backgroundColor: a.accentSoft } }, g.title),
                E('span', { className: 'px-2 py-0.5 rounded-lg', style: { backgroundColor: a.accentSoft } }, s.level === 'mixed' ? 'Mixed' : String(s.level || '').toUpperCase())),
              s.description && E('p', { className: 'text-xs opacity-80' }, s.description),
              E('div', { className: 'space-y-1' },
                E('div', { className: 'w-full h-2 rounded-full overflow-hidden', style: { backgroundColor: a.accentSoft } },
                  E('div', { className: 'h-full rounded-full transition-all duration-500', style: { width: pct + '%', backgroundColor: a.accent } })),
                E('p', { className: 'text-[11px] font-extrabold opacity-80 text-right' }, read + '/' + total + ' chương'))));
        })));
}
