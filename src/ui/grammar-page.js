// Trang ngữ pháp N2 (giao diện React, dùng React.createElement như các file trong src/ui/).
// Trạng thái và chấm bài nằm ở src/features/grammar-page.js; dữ liệu nằm ở src/data/grammar-n2.js.
// Giao diện dùng màu pastel tím nhạt - hồng - kem; bố cục đổi theo màn hình (dưới 768px: ngăn trượt).
import React from 'react';
import { GRAMMAR_N2 } from '../data/grammar-n2.js';
import { initialState, reduce, exKey, poolOf, scoreOf, answerText } from '../features/grammar-page.js';

const C = {
  cream: '#fdf6ec', paper: '#fffaf3', lilac: '#e6dbf6', lilacD: '#7a64a6', pink: '#fbd9e7', pinkD: '#d9739c',
  ink: '#5a4a6b', muted: '#8e8199', line: '#eadff5', ok: '#2f7a5f', okBg: '#dff1ea', bad: '#a6405f', badBg: '#fbe0e6',
};
const LABEL = { mcq: 'Trắc nghiệm', fill: 'Điền từ', order: 'Sắp xếp câu' };

// Theo dõi một media query (ví dụ màn hình rộng). Không có matchMedia thì coi là màn hình rộng.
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

export function makeGrammarPage({ lessons = GRAMMAR_N2 } = {}) {
  const E = React.createElement;

  function GrammarPage() {
    const [s, dispatch] = React.useReducer((st, action) => reduce(st, action, lessons), undefined, initialState);
    const wide = useMedia('(min-width: 768px)');
    const [menuOpen, setMenuOpen] = React.useState(false);
    const [note, setNote] = React.useState('');

    const notify = React.useCallback((msg) => setNote(msg), []);
    React.useEffect(() => {
      if (!note) return undefined;
      const timer = setTimeout(() => setNote(''), 2200);
      return () => clearTimeout(timer);
    }, [note]);
    React.useEffect(() => {
      const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, []);

    const lesson = lessons[s.idx];
    if (!lesson) return E('p', { style: { padding: 16 } }, 'Chưa có mẫu ngữ pháp nào.');

    const go = (action) => dispatch(action);
    const pick = (i) => { go({ type: 'goto', i }); setMenuOpen(false); };

    // ---- Thanh bên (danh sách mẫu) ----
    const sideItems = lessons.map((g, i) => E('button', {
      key: g.id,
      onClick: () => pick(i),
      'aria-current': i === s.idx ? 'true' : undefined,
      style: {
        display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: 14, border: 'none', cursor: 'pointer', marginBottom: 6,
        background: i === s.idx ? C.lilac : C.paper, fontWeight: i === s.idx ? 700 : 500, color: C.ink, fontSize: 15,
      },
    }, `${i + 1}. ${g.title}`));

    const drawerStyle = wide
      ? { position: 'sticky', top: 76, alignSelf: 'start' }
      : {
        position: 'fixed', top: 0, bottom: 0, left: 0, width: 270, maxWidth: '82vw', padding: '20px 16px', zIndex: 40,
        background: C.paper, overflow: 'auto', boxShadow: '8px 0 30px rgba(90,74,107,.18)',
        transform: menuOpen ? 'none' : 'translateX(-105%)', transition: 'transform .25s ease',
      };
    const drawer = E('aside', { style: drawerStyle, id: 'grammar-drawer' },
      E('div', { style: { fontSize: 14, color: C.muted, marginBottom: 10, fontWeight: 600 } }, 'Danh sách mẫu ngữ pháp'),
      E('nav', null, sideItems));

    // ---- Phần đầu: chỉ số mẫu và nút chuyển ----
    const btn = (extra) => ({
      border: 'none', borderRadius: 999, padding: '8px 14px', cursor: 'pointer', fontSize: 14, fontWeight: 600,
      background: '#fff', color: C.ink, boxShadow: `inset 0 0 0 1px ${C.line}`, ...extra,
    });
    const primary = { ...btn({}), background: C.lilacD, color: '#fff', boxShadow: 'none' };
    const card = { background: C.paper, borderRadius: 20, padding: 18, boxShadow: '0 6px 24px rgba(122,100,166,.1)', marginTop: 14 };
    const sectionTitle = { margin: '0 0 10px', fontSize: 16, color: C.lilacD };

    const hero = E('section', { style: { background: `linear-gradient(135deg, ${C.lilac}, ${C.pink})`, borderRadius: 20, padding: '18px 20px' } },
      E('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 } },
        E('button', { onClick: () => go({ type: 'prev' }), disabled: s.idx === 0, style: { ...btn({}), opacity: s.idx === 0 ? 0.45 : 1 } }, '← Trước'),
        E('span', { style: { background: '#fff', padding: '6px 14px', borderRadius: 999, fontWeight: 700, color: C.lilacD, whiteSpace: 'nowrap' } },
          `${s.idx + 1} / ${lessons.length}`),
        E('button', { onClick: () => go({ type: 'next' }), disabled: s.idx === lessons.length - 1, style: { ...btn({}), opacity: s.idx === lessons.length - 1 ? 0.45 : 1 } }, 'Tiếp →')),
      E('h1', { lang: 'ja', style: { fontSize: 'clamp(30px, 7vw, 44px)', margin: '10px 0 4px', color: '#4b3a63', lineHeight: 1.2 } }, lesson.title),
      E('div', { style: { fontSize: 16, color: '#4b3a63', fontWeight: 500 } }, lesson.meaning));

    const tabs = E('div', { role: 'tablist', style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, background: '#fff', padding: 6, borderRadius: 999, boxShadow: `inset 0 0 0 1px ${C.line}`, marginTop: 14 } },
      [['theory', 'Lý thuyết'], ['practice', 'Bài tập']].map(([id, label]) => E('button', {
        key: id, role: 'tab', 'aria-selected': s.tab === id,
        onClick: () => go({ type: 'tab', tab: id }),
        style: {
          border: 'none', padding: 10, borderRadius: 999, cursor: 'pointer', fontWeight: 600,
          background: s.tab === id ? C.lilacD : 'none', color: s.tab === id ? '#fff' : C.muted,
        },
      }, label)));

    // ---- Tab Lý thuyết ----
    function theoryView() {
      const i = s.idx;
      const examples = lesson.examples.map((e, j) => {
        const key = `${i}-${j}`;
        const open = !!s.revealed[key];
        return E('div', {
          key, style: { background: '#fff', borderRadius: 16, padding: '12px 14px', marginBottom: 10, borderLeft: `4px solid ${C.pinkD}` },
        },
        E('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 } },
          E('div', { lang: 'ja', style: { fontSize: 17, fontWeight: 600, lineHeight: 1.8 } }, e.ja),
          E('button', {
            onClick: () => speak(e.audio, e.ja, notify), 'aria-label': 'Đọc câu này',
            style: { flex: 'none', width: 36, height: 36, borderRadius: '50%', border: 'none', background: C.lilac, cursor: 'pointer', fontSize: 16 },
          }, '🔊')),
        E('button', {
          onClick: () => go({ type: 'reveal', key }), 'aria-expanded': open,
          style: { ...btn({ marginTop: 8, padding: '6px 12px', fontSize: 13 }) },
        }, open ? 'Ẩn nghĩa' : 'Hiện nghĩa tiếng Việt'),
        open && E('div', { style: { marginTop: 6, background: C.cream, padding: '8px 10px', borderRadius: 12, fontSize: 15 } }, e.vi));
      });

      const n = lesson.notes;
      const noteBox = (title, body) => E('div', { key: title, style: { background: '#fff', borderRadius: 16, padding: 14 } },
        E('h4', { style: { margin: '0 0 6px', fontSize: 14, color: C.pinkD } }, title), body);
      const list = (items) => E('ul', { style: { margin: 0, paddingLeft: 18, fontSize: 14.5 } },
        items.map((x) => E('li', { key: x, style: { marginTop: 4 } }, x)));
      const para = (text) => E('p', { style: { margin: 0, fontSize: 14.5 } }, text);

      return E('section', { style: card },
        E('div', { style: { marginBottom: 22 } },
          E('h3', { style: sectionTitle }, 'Cách kết hợp'),
          E('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } },
            lesson.forms.map((f) => E('span', {
              key: f, style: { background: C.pink, color: '#7a3a5b', padding: '6px 12px', borderRadius: 12, fontWeight: 600, fontSize: 15 },
            }, f)))),
        E('div', { style: { marginBottom: 22, paddingTop: 18, borderTop: `1px dashed ${C.line}` } },
          E('h3', { style: sectionTitle }, 'Câu ví dụ'),
          examples),
        E('div', { style: { paddingTop: 18, borderTop: `1px dashed ${C.line}` } },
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
          let style = { textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: 'none', cursor: d ? 'default' : 'pointer', fontSize: 15, background: C.cream, color: C.ink };
          if (d && v === ex.answer) style = { ...style, background: C.okBg, color: C.ok, fontWeight: 700 };
          else if (d && v === d.value) style = { ...style, background: C.badBg, color: C.bad };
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
            style: { font: 'inherit', fontSize: 17, padding: '8px 10px', borderRadius: 12, border: `1px solid #d9c9ec`, width: 140, background: '#fff' },
          }),
          !d && E('button', { onClick: check, style: primary }, 'Kiểm tra'));
      } else {
        const pool = poolOf(ex.words, chosen);
        body = E('div', null,
          E('div', {
            'data-placeholder': 'Bấm các mảnh bên dưới để xếp vào đây',
            style: { minHeight: 54, border: `2px dashed #d3c2e8`, borderRadius: 14, padding: 8, display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10, background: '#fcf9ff' },
          }, chosen.length === 0
            ? E('span', { style: { color: C.muted, fontSize: 14 } }, 'Bấm các mảnh bên dưới để xếp vào đây')
            : chosen.map((v) => E('button', {
              key: v, lang: 'ja', disabled: !!d, onClick: () => go({ type: 'unpick', key, value: v }),
              style: { border: 'none', background: C.pink, color: '#6b2f4e', padding: '7px 11px', borderRadius: 12, cursor: 'pointer', fontSize: 15, fontWeight: 600 },
            }, ex.words[v]))),
          E('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } }, pool.map((v) => E('button', {
            key: v, lang: 'ja', disabled: !!d, onClick: () => go({ type: 'pick', key, value: v }),
            style: { border: 'none', background: C.lilac, color: '#3f2f5c', padding: '7px 11px', borderRadius: 12, cursor: 'pointer', fontSize: 15, fontWeight: 600 },
          }, ex.words[v]))),
          !d && E('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 } },
            E('button', { onClick: () => go({ type: 'checkOrder', key }), disabled: chosen.length === 0, style: { ...primary, opacity: chosen.length ? 1 : 0.45 } }, 'Kiểm tra'),
            E('button', { onClick: () => go({ type: 'clearOrder', key }), style: btn({}) }, 'Xóa làm lại')));
      }

      const feedback = d && E('div', null,
        E('div', {
          style: { marginTop: 10, padding: '10px 12px', borderRadius: 12, fontSize: 14.5, background: d.ok ? C.okBg : C.badBg, color: d.ok ? C.ok : C.bad },
        },
        d.ok ? '✔ Chính xác! ' : E('span', null, '✘ Chưa đúng. Đáp án: ', E('b', { lang: 'ja' }, answerText(ex)), '. '),
        ex.why),
        E('div', { style: { marginTop: 8 } }, E('button', { onClick: () => go({ type: 'retry', key }), style: btn({ padding: '6px 12px', fontSize: 13 }) }, 'Làm lại câu này')));

      return E('div', { key, style: { background: '#fff', borderRadius: 16, padding: 14, marginBottom: 12 } },
        E('div', { style: { fontSize: 12, color: C.muted, fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase' } },
          `Câu ${k + 1} · ${LABEL[ex.type]}`),
        E('div', { lang: 'ja', style: { fontSize: 17, fontWeight: 600, margin: '6px 0 10px', lineHeight: 1.9 } }, ex.q),
        body,
        feedback);
    }

    function practiceView() {
      const sc = scoreOf(s.idx, lesson.exercises, s.done);
      return E('section', { style: card },
        E('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 } },
          E('h3', { style: { ...sectionTitle, margin: 0 } }, 'Bài tập tương tác'),
          E('span', { style: { background: '#fff', padding: '6px 12px', borderRadius: 999, fontWeight: 700, color: C.lilacD } }, `Đúng ${sc.correct}/${sc.total}`)),
        lesson.exercises.map((ex, k) => questionView(ex, k)));
    }

    // ---- Khung chính ----
    const header = E('header', {
      style: { position: 'sticky', top: 0, zIndex: 20, background: 'rgba(255,250,243,.92)', borderBottom: `1px solid ${C.line}` },
    },
    E('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', maxWidth: 1100, margin: '0 auto' } },
      !wide && E('button', {
        onClick: () => setMenuOpen((o) => !o), 'aria-label': 'Mở danh sách mẫu', 'aria-expanded': menuOpen,
        'aria-controls': 'grammar-drawer',
        style: { width: 40, height: 40, borderRadius: 12, border: 'none', background: '#fff', boxShadow: `inset 0 0 0 1px ${C.line}`, cursor: 'pointer', fontSize: 18 },
      }, '☰'),
      E('div', { style: { fontWeight: 700, color: C.lilacD, fontSize: 17, flex: 1 } },
        "🍡 Mochi's Diary",
        E('div', { style: { color: C.muted, fontWeight: 400, fontSize: 12 } }, 'Ngữ pháp N2'))));

    return E('div', {
      style: {
        minHeight: '100vh', color: C.ink, lineHeight: 1.7,
        fontFamily: 'system-ui, -apple-system, "Segoe UI", "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif',
        background: `linear-gradient(160deg, ${C.cream} 0%, #f8e9f3 55%, #ece4f8 100%)`,
      },
    },
    header,
    !wide && menuOpen && E('div', { onClick: () => setMenuOpen(false), style: { position: 'fixed', inset: 0, background: 'rgba(90,74,107,.25)', zIndex: 35 } }),
    E('div', {
      style: { maxWidth: 1100, margin: '0 auto', padding: 16, display: 'grid', gap: 16, gridTemplateColumns: wide ? '240px 1fr' : '1fr', alignItems: 'start' },
    },
    drawer,
    E('main', { style: { minWidth: 0 } }, hero, tabs, s.tab === 'theory' ? theoryView() : practiceView())),
    note && E('div', {
      role: 'status', 'aria-live': 'polite',
      style: {
        position: 'fixed', left: '50%', bottom: 20, transform: 'translateX(-50%)', background: C.ink, color: '#fff',
        padding: '10px 16px', borderRadius: 999, fontSize: 14, maxWidth: '90vw', textAlign: 'center', zIndex: 60,
      },
    }, note));
  }

  return GrammarPage;
}
