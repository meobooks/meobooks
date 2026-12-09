// Trang chi tiết một truyện trong Lantern Lane: ảnh bìa, tên, cấp độ JLPT, thể loại, tiến độ và danh sách chương.
// Chỉ hiển thị dữ liệu có sẵn từ story_series / story_chapters. Không có subtitle, mô tả hay nhãn ngữ pháp khi nguồn dữ liệu chưa tồn tại.
// Bấm chương gọi onOpenChapter(series, chapter), cùng luồng đọc chương đang dùng. onBack quay về danh sách Story Library.
import React from 'react';
import { STORY_GENRES } from '../data/story-meta.js';
import { StoryCover } from './story-cover.js';

export function StoryDetail({ theme: a, series: s, onBack, onOpenChapter }) {
  const E = React.createElement;
  const chapters = s.chapters || [];
  const total = chapters.length;
  const read = Math.min(s.readCount || 0, total);
  const pct = total ? Math.round(read * 100 / total) : 0;
  const next = chapters[read];
  const g = STORY_GENRES.find((x) => x.id === s.genre);
  const levelText = s.level === 'mixed' ? 'Mixed' : 'JLPT ' + String(s.level || '').toUpperCase();
  const card = { backgroundColor: a.card, borderColor: a.border, color: a.text };
  const tag = { backgroundColor: a.accentSoft, color: a.text };
  const doneStyle = { backgroundColor: '#dcfce7', color: '#166534' };

  return E('div', { className: 'space-y-4' },
    E('button', {
      type: 'button', onClick: onBack,
      className: 'tap-fx self-start px-3 py-1.5 rounded-xl text-xs font-extrabold',
      style: { backgroundColor: a.accentSoft, color: a.text },
    }, '← Quay lại Story Library'),
    E('div', { style: card, className: 'p-4 sm:p-5 rounded-3xl border flex flex-wrap gap-5' },
      E('div', { style: { flex: '0 1 240px', maxWidth: '100%', minWidth: 0 } },
        E(StoryCover, { key: s.cover || 'none', src: s.cover, title: s.title, a, ratio: '4 / 3' })),
      E('div', { className: 'min-w-0 space-y-3', style: { flex: '1 1 260px' } },
        E('h2', { className: 'font-extrabold text-xl leading-snug' }, s.title),
        E('div', { className: 'flex flex-wrap gap-1.5 text-[11px] font-extrabold' },
          E('span', { className: 'px-2 py-0.5 rounded-lg', style: tag }, levelText),
          g && E('span', { className: 'px-2 py-0.5 rounded-lg', style: tag }, g.title),
          total > 0 && read === total && E('span', { className: 'px-2 py-0.5 rounded-lg', style: doneStyle }, 'Hoàn thành')),
        E('div', { className: 'space-y-1.5' },
          E('div', { className: 'flex justify-between text-xs font-extrabold' },
            E('span', null, read + ' / ' + total + ' chương'),
            E('span', null, pct + '%')),
          E('div', { className: 'w-full h-2.5 rounded-full overflow-hidden', style: { backgroundColor: a.accentSoft } },
            E('div', { className: 'h-full rounded-full transition-all duration-500', style: { width: pct + '%', backgroundColor: a.accent } }))),
        total > 0 && next && E('button', {
          type: 'button', onClick: () => onOpenChapter && onOpenChapter(s, next),
          className: 'tap-fx w-full px-4 py-2.5 rounded-xl text-xs font-extrabold',
          style: { backgroundColor: a.accent, color: '#fff' },
        }, 'Tiếp tục chương kế tiếp ▶'))),
    E('div', { style: card, className: 'p-4 sm:p-5 rounded-3xl border space-y-2' },
      E('h3', { className: 'font-extrabold text-base' }, 'Danh sách chương'),
      chapters.map((c, i) => E('button', {
        key: c.id, type: 'button', onClick: () => onOpenChapter && onOpenChapter(s, c),
        className: 'tap-fx w-full text-left rounded-2xl px-4 py-3 flex items-center justify-between gap-3',
        style: { backgroundColor: a.accentSoft, color: a.text },
      },
        E('span', { className: 'min-w-0 font-bold text-sm' }, c.title || ('Chương ' + (i + 1))),
        i < read
          ? E('span', { className: 'shrink-0 px-2 py-0.5 rounded-lg text-[11px] font-extrabold', style: doneStyle }, 'Đã hoàn thành')
          : E('span', { className: 'shrink-0 text-xs font-extrabold' }, 'Đọc ▶')))));
}
