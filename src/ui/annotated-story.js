// Văn bản truyện có ngữ pháp bấm được + thẻ giải thích (Grammar Detail Card).
// Chỉ hiển thị: không gọi Supabase, không ghi tiến độ, SRS hay XP.
// Story Reader truyền vào: chapterId, paragraphs (văn bản có {{id|chữ}}), inventory (buildInventory), theme.
import React from 'react';
import { createPortal } from 'react-dom';
import { parseAnnotated, toggleOpen, cardPlacement } from '../features/story-grammar.js';
import { MochiMascot } from './mochi-mascot.js';

const E = React.createElement;

// Các mục trong thẻ, theo thứ tự. Mục không có dữ liệu thì ẩn.
const FIELDS = [
  ['meaning', 'Ý nghĩa'],
  ['connection', 'Cách kết nối'],
  ['context', 'Ngữ cảnh sử dụng'],
  ['mistake', 'Lưu ý khi sử dụng'],
];

export function GrammarDetailCard({ entry, theme: a, placement = 'bottom', onClose, fontFamily, styleClass = '' }) {
  const body = React.useRef(null);
  React.useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [entry.id]);
  const soft = { backgroundColor: a.accentSoft };
  return E('div', { className: styleClass },
    E('section', {
      className: 'sg-card rounded-3xl', 'data-placement': placement, role: 'dialog', 'aria-label': 'Giải thích ngữ pháp ' + entry.structure,
      style: { backgroundColor: a.card, borderColor: a.border, color: a.text, fontFamily },
    },
      E('header', { className: 'sg-head', style: soft },
        E('span', { className: 'sg-mochi', 'aria-hidden': true }, E(MochiMascot, { size: 44 })),
        E('div', { className: 'sg-title' },
          E('p', { className: 'sg-meta' },
            entry.level && E('span', { className: 'sg-level', style: { backgroundColor: a.card, borderColor: a.border } }, entry.level),
            E('span', { className: 'sg-id' }, entry.id)),
          E('h3', { lang: 'ja' }, entry.structure)),
        E('button', { type: 'button', className: 'sg-close tap-fx', onClick: onClose, 'aria-label': 'Đóng giải thích', style: { backgroundColor: a.card, borderColor: a.border, color: a.text } }, '✕')),
      E('div', { className: 'sg-body', ref: body },
        FIELDS.map(([k, label]) => entry[k] && E('div', { key: k, className: 'sg-field' },
          E('h4', null, label),
          E('p', null, entry[k]))),
        entry.example && E('div', { className: 'sg-example rounded-2xl', style: { ...soft, borderColor: a.border } },
          E('h4', null, 'Ví dụ'),
          E('p', { lang: 'ja', className: 'sg-ja' }, entry.example),
          entry.translation && E('p', { className: 'sg-vi' }, entry.translation)))));
}

// translations: bản dịch tiếng Việt theo cùng thứ tự đoạn (null nếu đang ẩn). Mỗi đoạn tiếng Nhật
// nằm trong một cặp (.story-pair), bản dịch ngay bên dưới. Bản dịch thừa so với tiếng Nhật được nối ở cuối.
export function AnnotatedStory({ chapterId, paragraphs = [], translations = null, inventory, theme }) {
  const [open, setOpen] = React.useState(null); // { key, id, chapterId, placement, fontFamily, styleClass }
  const anchor = React.useRef(null);
  const parsed = React.useMemo(() => paragraphs.map(parseAnnotated), [paragraphs]);
  // Sang chương khác thì thẻ cũ không còn hiển thị.
  const active = open && open.chapterId === chapterId ? open : null;
  const entry = active && inventory ? inventory.get(active.id) : null;
  React.useEffect(() => { setOpen(null); }, [chapterId]);

  const close = React.useCallback(() => {
    setOpen(null);
    const el = anchor.current;
    if (el && el.isConnected) el.focus({ preventScroll: true });
  }, []);

  React.useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, close]);

  const activate = (el, key, id) => {
    anchor.current = el;
    const r = el.getBoundingClientRect();
    // Thẻ nằm ở body nên mang theo font và kiểu giao diện (ui-*) đang áp cho trang đọc.
    const styled = el.closest('[class*="ui-"]');
    const styleClass = styled ? String(styled.className).split(/\s+/).filter((c) => c.startsWith('ui-')).join(' ') : '';
    const next = { key, id, chapterId, placement: cardPlacement(r.top, r.bottom, window.innerHeight), fontFamily: window.getComputedStyle(el).fontFamily, styleClass };
    setOpen((cur) => toggleOpen(cur, next));
  };

  const mark = (seg, key) => {
    // Id chưa có trong kho ngữ pháp: hiển thị như chữ thường, không đoán nội dung.
    if (!inventory || !inventory.has(seg.id)) return E('span', { key }, seg.text);
    const on = !!active && active.key === key;
    // span thay vì button để cụm dài vẫn xuống dòng tự nhiên trong câu.
    return E('span', {
      key, role: 'button', tabIndex: 0, className: 'sg-mark', 'data-grammar-id': seg.id,
      'aria-expanded': on, 'aria-haspopup': 'dialog',
      style: { '--sg-accent': theme.accent, '--sg-soft': theme.accentSoft },
      onClick: (e) => activate(e.currentTarget, key, seg.id),
      onKeyDown: (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        activate(e.currentTarget, key, seg.id);
      },
    }, seg.text);
  };

  return E(React.Fragment, null,
    E('div', { className: 'sg-text', 'data-card-open': entry ? active.placement : undefined },
      parsed.map((p, i) => E('div', { key: i, className: 'story-pair' },
        // Đoạn có ít nhất một marker ngữ pháp (phân tích từ {{id|chữ}}, không dò regex) được in đậm một lần.
        E('p', { className: p.segments.some((s) => s.type === 'grammar') ? 'story-ja story-ja--grammar' : 'story-ja' },
          p.segments.map((s, j) => (s.type === 'grammar' ? mark(s, chapterId + ':' + i + ':' + j) : E(React.Fragment, { key: j }, s.text)))),
        Array.isArray(translations) && translations[i] && E('p', { className: 'story-vi' }, translations[i]))),
      Array.isArray(translations) && translations.slice(parsed.length).map((t, k) => E('p', { key: 'vi-extra-' + k, className: 'story-vi' }, t))),
    entry && createPortal(
      E(GrammarDetailCard, { entry, theme, placement: active.placement, fontFamily: active.fontFamily, styleClass: active.styleClass, onClose: close }),
      document.body));
}
