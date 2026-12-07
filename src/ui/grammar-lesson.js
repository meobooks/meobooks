// Mẫu ngữ pháp N2 bên trong Lantern Lane: Card + tab Lý thuyết/Bài tập.
// Dữ liệu là các dòng roadmap_lessons (đã ánh xạ ở src/features/grammar-page.js); bài tập ở src/data/grammar-exercises-n2.js.
// Màu lấy từ theme đang chọn của app (prop theme, xem THEMES trong src/data/ui-data.js).
import React from 'react';
import { initialStateFor, reduce, exKey, poolOf, scoreOf, answerText } from '../features/grammar-page.js';

const LABEL = { mcq: 'Trắc nghiệm', fill: 'Điền từ', order: 'Sắp xếp câu' };
// Chỉ dùng khi theme không truyền đủ màu (giống Pink Kitten)
const FALLBACK = { bg: '#FFFDF8', accent: '#E88BAE', accentSoft: '#FCECF3', card: '#FFFFFF', border: '#F3C6D8', text: '#5A4E63' };
// Màu đúng/sai là ngữ nghĩa, giữ cố định ở mọi theme
const OK = { color: '#2f7a5f', bg: '#dff1ea' };
const BAD = { color: '#a6405f', bg: '#fbe0e6' };
// Font Latin cho dấu ngoặc ASCII: font tiếng Nhật vẽ ( ) thành nét cong
const PAREN_FONT = '"Arial", "Helvetica Neue", sans-serif';

function hexToRgb(hex) {
  const h = String(hex).replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function alpha(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
// Chọn chữ tối hoặc trắng để đọc được trên nền accent (accent sáng ở theme tối, hoặc ngược lại)
function readableOn(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.18 ? '#2b2233' : '#ffffff';
}
function themeColors(theme) {
  const t = { ...FALLBACK, ...(theme || {}) };
  return {
    text: t.text,
    muted: alpha(t.text, 0.72),
    card: t.card,
    border: t.border,
    accent: t.accent,
    accentSoft: t.accentSoft,
    onAccent: readableOn(t.accent),
    bg: t.bg,
  };
}

// Tiêu đề: tách dấu ( ) ra để đặt font Latin
function titleNodes(E, title) {
  return String(title).split(/([()])/).filter(Boolean).map((part, i) => (/^[()]$/.test(part)
    ? E('span', { key: i, style: { fontFamily: PAREN_FONT, fontWeight: 400 } }, part)
    : part));
}

// Theo dõi một media query. Không có matchMedia thì coi là màn hình rộng.
function useMedia(query) {
  const get = () => (typeof window === 'undefined' || !window.matchMedia ? true : window.matchMedia(query).matches);
  const [matches, setMatches] = React.useState(get);
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

// Đọc câu tiếng Nhật: dùng file audio nếu có, không thì dùng giọng ja-JP của máy.
function speak(src, text, notify) {
  if (src) {
    new Audio(src).play().catch(() => speakJa(text, notify));
    return;
  }
  speakJa(text, notify);
}

function speakJa(text, notify) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    notify('Trình duyệt chưa hỗ trợ đọc tự động');
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  u.rate = 0.9;
  const voice = speechSynthesis.getVoices().find((v) => /^ja/i.test(v.lang));
  if (voice) u.voice = voice;
  else notify('Máy chưa có giọng tiếng Nhật, đang đọc bằng giọng mặc định');
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

export function makeGrammarLesson() {
  const E = React.createElement;

  // items: danh sách mẫu của quyển (theo thứ tự). startId: mẫu được mở đầu tiên.
  // theme: theme đang chọn của app. done: map { [lessonId]: true } từ Lantern Lane.
  // onDone(ids): đánh dấu đã đọc. onAddToBank(): thêm mẫu vào kho ôn tập. onBack: quay lại Lantern Lane.
  return function GrammarLesson({ items, startId, onBack, done = {}, onDone, onAddToBank, theme }) {
    const T = themeColors(theme);
    const [s, dispatch] = React.useReducer(
      (st, action) => reduce(st, action, items),
      undefined,
      () => initialStateFor(items, startId),
    );
    const wide = useMedia('(min-width: 768px)');
    const [note, setNote] = React.useState('');

    const notify = React.useCallback((msg) => setNote(msg), []);
    React.useEffect(() => {
      if (!note) return undefined;
      const timer = setTimeout(() => setNote(''), 2200);
      return () => clearTimeout(timer);
    }, [note]);

    const lesson = items[s.idx];
    if (!lesson) {
      return E('div', { style: { padding: 16, color: T.text } },
        E('p', null, 'Chưa có mẫu ngữ pháp nào.'),
        onBack && E('button', {
          onClick: onBack,
          style: { border: `1px solid ${T.border}`, borderRadius: 999, padding: '8px 14px', cursor: 'pointer', fontSize: 14, fontWeight: 600, background: T.card, color: T.text },
        }, '← Quay lại Lantern Lane'));
    }

    const go = (action) => dispatch(action);
    const isDone = !!done[lesson.id];

    // Các kiểu nút và khung, đều lấy từ theme
    const btn = (extra) => ({
      border: `1px solid ${T.border}`, borderRadius: 999, padding: '8px 14px', cursor: 'pointer', fontSize: 14, fontWeight: 600,
      background: T.card, color: T.text, ...extra,
    });
    const primary = { ...btn({}), background: T.accent, color: T.onAccent, border: 'none' };
    const card = { background: T.card, border: `1px solid ${T.border}`, borderRadius: 20, padding: 18, marginTop: 14 };
    const inner = { background: T.accentSoft, border: `1px solid ${T.border}`, borderRadius: 16, padding: 14 };
    const sectionTitle = { margin: '0 0 10px', fontSize: 16, fontWeight: 700, color: T.text };
    const disabledLook = { opacity: 0.5, cursor: 'not-allowed' };

    // ---- Đầu trang: quay lại ----
    const top = onBack && E('button', { onClick: onBack, style: btn({ marginBottom: 10 }) }, '← Lantern Lane');

    // ---- Hero: chọn mẫu, tiêu đề, nghĩa, badge và hành động ----
    const hero = E('section', {
      style: { background: `linear-gradient(135deg, ${T.accentSoft}, ${T.card})`, border: `1px solid ${T.border}`, borderRadius: 20, padding: '18px 20px', color: T.text },
    },
    E('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
      E('button', {
        onClick: () => go({ type: 'prev' }), disabled: s.idx === 0,
        style: { ...btn({}), ...(s.idx === 0 ? disabledLook : {}) },
      }, '← Trước'),
      E('select', {
        value: s.idx, 'aria-label': 'Chọn mẫu ngữ pháp',
        onChange: (e) => go({ type: 'goto', i: Number(e.target.value) }),
        style: { font: 'inherit', fontSize: 14, padding: '6px 10px', borderRadius: 12, border: `1px solid ${T.border}`, background: T.card, color: T.text, maxWidth: '60vw' },
      }, items.map((x, i) => E('option', { key: x.id, value: i, lang: 'ja' }, `${i + 1}. ${x.title}`))),
      E('button', {
        onClick: () => go({ type: 'next' }), disabled: s.idx === items.length - 1,
        style: { ...btn({}), ...(s.idx === items.length - 1 ? disabledLook : {}) },
      }, 'Tiếp →')),
    E('h1', { lang: 'ja', style: { fontSize: 'clamp(30px, 7vw, 44px)', margin: '10px 0 4px', color: T.text, lineHeight: 1.2 } },
      titleNodes(E, lesson.title)),
    E('div', { style: { fontSize: 16, color: T.text, fontWeight: 500 } }, lesson.meaning),
    E('div', { style: { marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
      E('span', { style: { background: T.card, border: `1px solid ${T.border}`, padding: '4px 12px', borderRadius: 999, fontWeight: 700, color: T.text, fontSize: 13 } },
        `${s.idx + 1} / ${items.length}`),
      onDone && (isDone
        ? E('span', { style: { background: T.accentSoft, border: `1px solid ${T.border}`, padding: '6px 12px', borderRadius: 999, fontWeight: 700, color: T.text, fontSize: 13 } }, '✓ Đã đọc')
        : E('button', { onClick: () => onDone([lesson.id]), style: { ...primary, padding: '6px 12px', fontSize: 13 } }, 'Đánh dấu đã đọc')),
      onAddToBank && E('button', {
        onClick: () => { onAddToBank(); notify('Đã thêm vào kho ôn tập'); },
        style: btn({ padding: '6px 12px', fontSize: 13 }),
      }, '+ Thêm vào kho ôn tập')));

    // ---- Thanh tab ----
    const tabs = E('div', {
      role: 'tablist',
      style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, background: T.card, border: `1px solid ${T.border}`, padding: 6, borderRadius: 999, marginTop: 14 },
    },
    [['theory', 'Lý thuyết'], ['practice', 'Bài tập']].map(([id, label]) => {
      const active = s.tab === id;
      return E('button', {
        key: id, role: 'tab', 'aria-selected': active,
        onClick: () => go({ type: 'tab', tab: id }),
        style: {
          border: 'none', padding: 10, borderRadius: 999, cursor: 'pointer', fontWeight: 700,
          background: active ? T.accent : 'transparent', color: active ? T.onAccent : T.text,
        },
      }, label);
    }));

    // ---- Tab Lý thuyết ----
    function theoryView() {
      const i = s.idx;
      const examples = lesson.examples.length
        ? lesson.examples.map((e, j) => {
          const key = `${i}-${j}`;
          const open = !!s.revealed[key];
          return E('div', {
            key, style: { ...inner, marginBottom: 10, borderLeft: `4px solid ${T.accent}` },
          },
          E('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 } },
            E('div', { lang: 'ja', style: { fontSize: 17, fontWeight: 600, lineHeight: 1.8, color: T.text } }, e.ja),
            E('button', {
              onClick: () => speak(e.audio, e.ja, notify), 'aria-label': 'Đọc câu này',
              style: { flex: 'none', width: 36, height: 36, borderRadius: '50%', border: `1px solid ${T.border}`, background: T.card, cursor: 'pointer', fontSize: 16 },
            }, '🔊')),
          E('button', {
            onClick: () => go({ type: 'reveal', key }), 'aria-expanded': open,
            style: btn({ marginTop: 8, padding: '6px 12px', fontSize: 13 }),
          }, open ? 'Ẩn nghĩa' : 'Hiện nghĩa tiếng Việt'),
          open && E('div', { style: { marginTop: 6, background: T.card, color: T.text, padding: '8px 10px', borderRadius: 12, fontSize: 15 } }, e.vi));
        })
        : E('p', { style: { margin: 0, color: T.muted, fontSize: 14 } }, 'Chưa có câu ví dụ.');

      const n = lesson.notes;
      const noteBox = (title, body) => E('div', { key: title, style: { ...inner } },
        E('h4', { style: { margin: '0 0 6px', fontSize: 14, fontWeight: 700, color: T.text } }, title), body);
      const list = (xs) => xs.length
        ? E('ul', { style: { margin: 0, paddingLeft: 18, fontSize: 14.5, color: T.text } }, xs.map((x) => E('li', { key: x, style: { marginTop: 4 } }, x)))
        : E('p', { style: { margin: 0, fontSize: 14.5, color: T.muted } }, 'Chưa có ghi chú.');
      const para = (text) => E('p', { style: { margin: 0, fontSize: 14.5, color: text ? T.text : T.muted } }, text || 'Chưa có ghi chú.');

      return E('section', { style: card },
        E('div', { style: { marginBottom: 22 } },
          E('h3', { style: sectionTitle }, 'Cách kết hợp'),
          E('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } },
            lesson.forms.length
              ? lesson.forms.map((f) => E('span', {
                key: f, style: { background: T.accentSoft, border: `1px solid ${T.border}`, color: T.text, padding: '6px 12px', borderRadius: 12, fontWeight: 600, fontSize: 15 },
              }, f))
              : E('span', { style: { color: T.muted, fontSize: 14 } }, 'Chưa có ghi chú.'))),
        E('div', { style: { marginBottom: 22, paddingTop: 18, borderTop: `1px dashed ${T.border}` } },
          E('h3', { style: sectionTitle }, 'Câu ví dụ'),
          examples),
        E('div', { style: { paddingTop: 18, borderTop: `1px dashed ${T.border}` } },
          E('h3', { style: sectionTitle }, 'Ghi chú & phân biệt'),
          E('div', { style: { display: 'grid', gap: 12, gridTemplateColumns: wide ? '1fr 1fr' : '1fr' } },
            noteBox('Ngữ cảnh sử dụng', para(n.context)),
            noteBox('Lỗi thường gặp', list(n.mistakes)),
            noteBox('Cấu trúc tương tự', list(n.similar)),
            noteBox('Điểm khác biệt', para(n.diff)),
            noteBox('Mẹo ghi nhớ', para(n.tip)))));
    }

    // ---- Tab Bài tập ----
    function questionView(ex, k) {
      const key = exKey(s.idx, k);
      const d = s.done[key];
      const draft = s.drafts[key] || '';
      const chosen = s.order[key] || [];

      let body;
      if (ex.type === 'mcq') {
        body = E('div', { style: { display: 'grid', gap: 8 } }, ex.options.map((o, v) => {
          let style = { textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: `1px solid ${T.border}`, cursor: d ? 'default' : 'pointer', fontSize: 15, background: T.accentSoft, color: T.text };
          if (d && v === ex.answer) style = { ...style, background: OK.bg, color: OK.color, fontWeight: 700, border: 'none' };
          else if (d && v === d.value) style = { ...style, background: BAD.bg, color: BAD.color, border: 'none' };
          return E('button', { key: v, lang: 'ja', disabled: !!d, onClick: () => go({ type: 'choose', key, value: v }), style }, o);
        }));
      } else if (ex.type === 'fill') {
        const check = () => {
          if (!draft.trim()) { notify('Nhập đáp án trước nhé'); return; }
          go({ type: 'fill', key });
        };
        body = E('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
          E('input', {
            lang: 'ja', autoComplete: 'off', placeholder: 'Nhập...', value: d ? d.value : draft, disabled: !!d,
            onChange: (e) => go({ type: 'draft', key, value: e.target.value }),
            onKeyDown: (e) => { if (e.key === 'Enter' && !d) check(); },
            style: { font: 'inherit', fontSize: 17, padding: '8px 10px', borderRadius: 12, border: `1px solid ${T.border}`, width: 140, background: T.card, color: T.text },
          }),
          !d && E('button', { onClick: check, style: primary }, 'Kiểm tra'));
      } else {
        const pool = poolOf(ex.words, chosen);
        body = E('div', null,
          E('div', {
            style: { minHeight: 54, border: `2px dashed ${T.border}`, borderRadius: 14, padding: 8, display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10, background: T.bg },
          }, chosen.length === 0
            ? E('span', { style: { color: T.muted, fontSize: 14 } }, 'Bấm các mảnh bên dưới để xếp vào đây')
            : chosen.map((v) => E('button', {
              key: v, lang: 'ja', disabled: !!d, onClick: () => go({ type: 'unpick', key, value: v }),
              style: { border: 'none', background: T.accent, color: T.onAccent, padding: '7px 11px', borderRadius: 12, cursor: 'pointer', fontSize: 15, fontWeight: 600 },
            }, ex.words[v]))),
          E('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } }, pool.map((v) => E('button', {
            key: v, lang: 'ja', disabled: !!d, onClick: () => go({ type: 'pick', key, value: v }),
            style: { border: `1px solid ${T.border}`, background: T.accentSoft, color: T.text, padding: '7px 11px', borderRadius: 12, cursor: 'pointer', fontSize: 15, fontWeight: 600 },
          }, ex.words[v]))),
          !d && E('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 } },
            E('button', { onClick: () => go({ type: 'checkOrder', key }), disabled: chosen.length === 0, style: { ...primary, ...(chosen.length ? {} : disabledLook) } }, 'Kiểm tra'),
            E('button', { onClick: () => go({ type: 'clearOrder', key }), style: btn({}) }, 'Xóa làm lại')));
      }

      const feedback = d && E('div', null,
        E('div', {
          style: { marginTop: 10, padding: '10px 12px', borderRadius: 12, fontSize: 14.5, background: d.ok ? OK.bg : BAD.bg, color: d.ok ? OK.color : BAD.color },
        },
        d.ok ? '✔ Chính xác! ' : E('span', null, '✘ Chưa đúng. Đáp án: ', E('b', { lang: 'ja' }, answerText(ex)), '. '),
        ex.why),
        E('div', { style: { marginTop: 8 } }, E('button', { onClick: () => go({ type: 'retry', key }), style: btn({ padding: '6px 12px', fontSize: 13 }) }, 'Làm lại câu này')));

      return E('div', { key, style: { ...inner, marginBottom: 12, background: T.card } },
        E('div', { style: { fontSize: 12, color: T.muted, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase' } },
          `Câu ${k + 1} · ${LABEL[ex.type]}`),
        E('div', { lang: 'ja', style: { fontSize: 17, fontWeight: 600, margin: '6px 0 10px', lineHeight: 1.9, color: T.text } }, ex.q),
        body,
        feedback);
    }

    function practiceView() {
      if (lesson.exercises.length === 0) {
        return E('section', { style: card },
          E('p', { style: { margin: 0, color: T.muted } }, 'Mẫu này chưa có bài tập. Bạn có thể đọc phần Lý thuyết và đánh dấu đã đọc.'));
      }
      const sc = scoreOf(s.idx, lesson.exercises, s.done);
      return E('section', { style: card },
        E('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 } },
          E('h3', { style: { ...sectionTitle, margin: 0 } }, 'Bài tập tương tác'),
          E('span', { style: { background: T.accentSoft, border: `1px solid ${T.border}`, padding: '6px 12px', borderRadius: 999, fontWeight: 700, color: T.text } }, `Đúng ${sc.correct}/${sc.total}`)),
        lesson.exercises.map((ex, k) => questionView(ex, k)));
    }

    return E('div', { style: { color: T.text, lineHeight: 1.7, maxWidth: 820, margin: '0 auto' } },
      top,
      hero,
      tabs,
      s.tab === 'theory' ? theoryView() : practiceView(),
      note && E('div', {
        role: 'status', 'aria-live': 'polite',
        style: {
          position: 'fixed', left: '50%', bottom: 20, transform: 'translateX(-50%)', background: T.text, color: T.card,
          padding: '10px 16px', borderRadius: 999, fontSize: 14, maxWidth: '90vw', textAlign: 'center', zIndex: 60,
        },
      }, note));
  };
}
