// Story Library: khu vực Story trong Lantern Lane (tiếng Nhật).
// Chỉ hiển thị tìm kiếm và lưới thẻ truyện; bộ lọc được hoãn sang một khu vực riêng.
import React from 'react';
import { StoryCover } from './story-cover.js';

export function StoryLibrary({ theme: a, series = [], onOpenStory }) {
  const E = React.createElement;
  const [query, setQuery] = React.useState('');
  // Mặc định chỉ hiện nút kính lúp nhỏ; bấm vào mới mở ô nhập.
  const [searchOpen, setSearchOpen] = React.useState(false);
  const inputRef = React.useRef(null);
  const buttonRef = React.useRef(null);
  const normalizedQuery = query.trim().toLocaleLowerCase();

  React.useEffect(() => {
    if (searchOpen && inputRef.current) inputRef.current.focus();
  }, [searchOpen]);

  // Thu gọn lại khi rời ô mà chưa nhập gì; đang có từ khóa thì giữ mở để thấy mình đang lọc.
  const collapseIfEmpty = () => { if (!query.trim()) setSearchOpen(false); };
  const closeSearch = () => {
    setQuery('');
    setSearchOpen(false);
    if (buttonRef.current) buttonRef.current.focus();
  };

  const magnifier = (size) => E('svg', {
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  },
    E('circle', { cx: 11, cy: 11, r: 7 }),
    E('line', { x1: 16.5, y1: 16.5, x2: 21, y2: 21 }));

  const list = normalizedQuery
    ? series.filter((s) =>
        [s.title, s.slug, s.row?.title_ja, s.row?.title_vi]
          .some((value) =>
            String(value || '').toLocaleLowerCase().includes(normalizedQuery)))
    : series;

  const card = {
    backgroundColor: a.card,
    borderColor: a.border,
    color: a.text,
  };
  const tag = { backgroundColor: a.accentSoft, color: a.text };

  return E('div', { className: 'space-y-4' },
    searchOpen
      ? E('label', { className: 'relative block' },
          E('span', { className: 'sr-only' }, 'Tìm kiếm truyện'),
          E('span', {
            className: 'absolute left-4 top-1/2 -translate-y-1/2 opacity-60 pointer-events-none',
            style: { color: a.text },
            'aria-hidden': true,
          }, magnifier(18)),
          E('input', {
            ref: inputRef,
            type: 'search',
            value: query,
            onChange: (event) => setQuery(event.target.value),
            onBlur: collapseIfEmpty,
            onKeyDown: (event) => { if (event.key === 'Escape') closeSearch(); },
            placeholder: 'Tìm tên truyện...',
            'aria-label': 'Tìm kiếm truyện',
            className: 'w-full rounded-2xl border-2 py-3.5 pl-12 pr-5 text-sm font-normal outline-none focus:ring-2',
            style: {
              backgroundColor: a.card,
              borderColor: a.border,
              color: a.text,
              '--tw-ring-color': a.accent,
            },
          }))
      : E('button', {
          ref: buttonRef,
          type: 'button',
          onClick: () => setSearchOpen(true),
          'aria-label': 'Mở ô tìm kiếm truyện',
          'aria-expanded': false,
          className: 'tap-fx flex items-center justify-center w-11 h-11 rounded-2xl border-2',
          style: { backgroundColor: a.card, borderColor: a.border, color: a.text },
        }, magnifier(20)),

    list.length === 0
      ? E('div', {
          style: card,
          className: 'p-8 rounded-3xl border text-center space-y-2',
        },
          E('div', { className: 'text-4xl', 'aria-hidden': true }, '🏮'),
          E('p', { className: 'text-sm font-bold opacity-80' },
            normalizedQuery
              ? 'Không tìm thấy truyện phù hợp.'
              : 'Những câu chuyện đầu tiên đang được thắp đèn, bạn quay lại sau nhé 🏮'))
      : E('div', {
          role: 'list',
          'aria-label': 'Danh sách truyện',
          // Lưới tự động: thẻ tối thiểu 156px, tối đa 200px.
          style: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))',
            gap: '14px',
            justifyContent: 'start',
          },
        }, list.map((s) => {
          const total = (s.chapters || []).length;
          const read = Math.min(s.readCount || 0, total);
          const pct = total ? Math.round(read * 100 / total) : 0;
          const levelText = s.level === 'mixed'
            ? 'Mixed'
            : 'JLPT ' + String(s.level || '').toUpperCase();
          const open = () => onOpenStory && onOpenStory(s);

          return E('div', {
            key: s.id,
            role: 'listitem',
            className: 'min-w-0',
            style: { width: '100%', maxWidth: '200px' },
          },
            E('div', {
              role: 'button',
              tabIndex: 0,
              'aria-label': s.title + ', ' + levelText + ', ' + read + ' trên ' + total + ' chương',
              onClick: open,
              onKeyDown: (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  open();
                }
              },
              className: 'tap-fx h-full cursor-pointer rounded-3xl border overflow-hidden flex flex-col min-w-0',
              style: card,
            },
              E(StoryCover, {
                key: s.cover || 'none',
                src: s.cover,
                title: s.title,
                a,
                ratio: '4 / 3',
              }),
              E('div', {
                className: 'p-2.5 sm:p-3 flex flex-col gap-1.5 flex-1 min-w-0',
              },
                E('span', {
                  className: 'block font-extrabold text-sm leading-snug',
                  style: {
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  },
                }, s.title),
                E('span', {
                  className: 'inline-block self-start px-2 py-0.5 rounded-lg text-[10px] font-extrabold',
                  style: tag,
                }, levelText),
                E('div', { className: 'mt-auto pt-1 space-y-1' },
                  E('div', {
                    className: 'flex justify-between text-[11px] font-extrabold opacity-80',
                  },
                    E('span', null, read + ' / ' + total + ' chương'),
                    E('span', null, pct + '%')),
                  E('div', {
                    className: 'w-full h-1.5 rounded-full overflow-hidden',
                    style: { backgroundColor: a.accentSoft },
                  },
                    E('div', {
                      className: 'h-full rounded-full transition-all duration-500',
                      style: {
                        width: pct + '%',
                        backgroundColor: a.accent,
                      },
                    }))))));
        })));
}
