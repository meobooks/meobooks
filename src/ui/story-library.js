// Story Library: khu vực Story trong Lantern Lane (tiếng Nhật).
// Trang này chỉ hiển thị lưới thẻ truyện nhỏ (ảnh bìa, tên, cấp độ JLPT, tiến độ). Không có accordion, không liệt kê chương.
// Bấm vào thẻ thì gọi onOpenStory(series): trang chi tiết (StoryDetail) do N2Roadmap quản lý qua hash #/roadmap/story/<slug>.
// Mỗi series: { id, slug, title, subtitle, cover, description, genre, level: 'n2'|'n1'|'mixed', chapters: [{id, title, completed}], readCount }.
import React from 'react';
import { STORY_GENRES, STORY_LEVELS, filterSeries } from '../data/story-meta.js';
import { onAccentText } from './today.js';
import { StoryCover } from './story-cover.js';

export function StoryLibrary({ theme: a, series = [], onOpenStory }) {
  const E = React.createElement;
  const [genre, setGenre] = React.useState('all');
  const [level, setLevel] = React.useState('all');
  const list = filterSeries(series, genre, level);
  const chip = (on) => ({ backgroundColor: on ? a.accent : a.accentSoft, color: on ? '#fff' : a.text });
  const card = { backgroundColor: a.card, borderColor: a.border, color: a.text };
  const tag = { backgroundColor: a.accentSoft, color: a.text };
  const genreOf = (id) => STORY_GENRES.find((g) => g.id === id);
  const genreButton = (id, title, icon) => {
    const on = genre === id;
    return E('button', {
      key: id, type: 'button', 'aria-pressed': on, onClick: () => setGenre(id),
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
        STORY_LEVELS.map((x) => E('button', { key: x.id, onClick: () => setLevel(x.id), className: 'tap-fx px-3 py-1.5 rounded-xl text-xs font-extrabold', style: chip(level === x.id) }, x.title)))),
    list.length === 0
      ? E('div', { style: card, className: 'p-8 rounded-3xl border text-center space-y-2' },
          E('div', { className: 'text-4xl', 'aria-hidden': true }, '🏮'),
          E('p', { className: 'text-sm font-bold opacity-80' }, series.length === 0 ? 'Những câu chuyện đầu tiên đang được thắp đèn, bạn quay lại sau nhé 🏮' : 'Chưa có truyện phù hợp với bộ lọc này.'))
      : E('div', {
          role: 'list', 'aria-label': 'Danh sách truyện',
          // Lưới tự động: số cột = số thẻ tối thiểu 156px vừa chiều rộng (1fr chia đều phần còn lại). Mỗi thẻ tối đa 200px. Khoảng cách đều 14px.
          style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))', gap: '14px', justifyContent: 'start' },
        }, list.map((s) => {
          const total = (s.chapters || []).length;
          const read = Math.min(s.readCount || 0, total);
          const pct = total ? Math.round(read * 100 / total) : 0;
          const levelText = s.level === 'mixed' ? 'Mixed' : 'JLPT ' + String(s.level || '').toUpperCase();
          const open = () => onOpenStory && onOpenStory(s);
          return E('div', {
            key: s.id, role: 'listitem', className: 'min-w-0',
            style: { width: '100%', maxWidth: '200px' },
          },
            E('div', {
              role: 'button', tabIndex: 0, 'aria-label': s.title + ', ' + levelText + ', ' + read + ' trên ' + total + ' chương',
              onClick: open,
              onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } },
              className: 'tap-fx h-full cursor-pointer rounded-3xl border overflow-hidden flex flex-col min-w-0',
              style: card,
            },
              E(StoryCover, { key: s.cover || 'none', src: s.cover, title: s.title, a, ratio: '4 / 3' }),
              E('div', { className: 'p-2.5 sm:p-3 flex flex-col gap-1.5 flex-1 min-w-0' },
                E('span', {
                  className: 'block font-extrabold text-sm leading-snug',
                  style: { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
                }, s.title),
                E('span', { className: 'inline-block self-start px-2 py-0.5 rounded-lg text-[10px] font-extrabold', style: tag }, levelText),
                E('div', { className: 'mt-auto pt-1 space-y-1' },
                  E('div', { className: 'flex justify-between text-[11px] font-extrabold opacity-80' },
                    E('span', null, read + ' / ' + total + ' chương'),
                    E('span', null, pct + '%')),
                  E('div', { className: 'w-full h-1.5 rounded-full overflow-hidden', style: { backgroundColor: a.accentSoft } },
                    E('div', { className: 'h-full rounded-full transition-all duration-500', style: { width: pct + '%', backgroundColor: a.accent } }))))));
        })));
}
