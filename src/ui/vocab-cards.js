// Thẻ từ vựng cho bài tiếng Nhật: 1 từ / 1 thẻ, nút "Từ tiếp theo", chế độ danh sách để lướt nhanh.
// Logic "Kho từ" dùng chung với VocabTable và VocabFlip qua kho-tick.js (giữ khóa localStorage và luồng tick cũ).
// Dữ liệu mỗi dòng giống VocabTable: cột "pinyin" của bài tiếng Nhật chính là cách đọc hiragana/katakana.
import React from 'react';
import { useKho, KhoPicker, KhoMsg } from './kho-tick.js';
import { splitByWord, usageLines } from '../features/vocab-card.js';

const HIDE_KEY = 'rm_card_hide_reading';

// Phát âm: ưu tiên file audio của dòng (nếu có), không thì Web Speech API ja-JP. Trả về true nếu đã phát.
let audioEl = null;
export function speak(text, audioUrl) {
  try {
    if (audioUrl && typeof Audio !== 'undefined') {
      if (audioEl) audioEl.pause();
      audioEl = new Audio(audioUrl);
      audioEl.play().catch(() => {});
      return true;
    }
    const synth = typeof window !== 'undefined' && window.speechSynthesis;
    if (!synth || !text) return false;
    synth.cancel();
    const u = new window.SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = 0.9;
    const v = (synth.getVoices() || []).find((x) => /^ja/i.test(x.lang));
    if (v) u.voice = v;
    synth.speak(u);
    return true;
  } catch (e) { return false; }
}

const readHide = () => { try { return window.localStorage.getItem(HIDE_KEY) === '1'; } catch (e) { return false; } };
const writeHide = (v) => { try { window.localStorage.setItem(HIDE_KEY, v ? '1' : '0'); } catch (e) {} };

const CSS = [
  '.vc-wrap{display:flex;flex-direction:column;gap:12px;touch-action:pan-y}',
  '.vc-card{display:flex;flex-direction:column;gap:16px;border-radius:28px;padding:20px;border:1px solid var(--vc-border);background:var(--vc-card);color:var(--vc-text);min-width:0}',
  '.vc-in-next{animation:vc-next .28s ease-out both}',
  '.vc-in-prev{animation:vc-prev .28s ease-out both}',
  '@keyframes vc-next{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}',
  '@keyframes vc-prev{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}',
  '.vc-bar{height:10px;border-radius:999px;overflow:hidden;background:var(--vc-soft)}',
  '.vc-bar>i{display:block;height:100%;border-radius:999px;background:var(--vc-accent);transition:width .4s ease}',
  '.vc-word{font-size:clamp(44px,13vw,76px);font-weight:800;line-height:1.15;word-break:keep-all;overflow-wrap:anywhere}',
  '.vc-btn{min-height:44px;border-radius:16px;font-weight:800;font-size:14px;padding:0 16px;cursor:pointer;border:0}',
  '.vc-btn:disabled{opacity:.4;cursor:default}',
  '.vc-nav{display:grid;grid-template-columns:1fr 2fr;gap:10px}',
  '.vc-nav .vc-btn{min-height:54px;font-size:15px}',
  '.vc-list{display:grid;grid-template-columns:1fr;gap:8px}',
  '@media (min-width:768px){.vc-card{padding:28px 32px}.vc-list{grid-template-columns:1fr 1fr}}',
  '@media (prefers-reduced-motion:reduce){.vc-in-next,.vc-in-prev{animation:none}.vc-bar>i{transition:none}}',
].join('');

export function VocabCards({ rows, lessonId, theme: a, khoAdd, khoRemove, notebooks, badge, onFinish }) {
  const E = React.createElement;
  const kho = useKho({ rows, lessonId, khoAdd, khoRemove, notebooks });
  const [idx, setIdx] = React.useState(0);
  const [dir, setDir] = React.useState('');
  const [mode, setMode] = React.useState('card');
  const [hideRead, setHideRead] = React.useState(readHide);
  const [peek, setPeek] = React.useState(false);
  const [finished, setFinished] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const root = React.useRef(null);
  const touch = React.useRef(null);

  const total = rows.length;
  const i = Math.min(idx, Math.max(0, total - 1));
  const row = rows[i];
  const last = i >= total - 1;

  const go = (n) => {
    const t = Math.max(0, Math.min(total - 1, n));
    if (t === i) return;
    setDir(t > i ? 'next' : 'prev');
    setIdx(t);
    setPeek(false);
    setFinished(false);
  };
  const next = () => { if (last) { setFinished(true); if (onFinish) onFinish(); } else go(i + 1); };
  const prev = () => go(i - 1);

  // Phím mũi tên (desktop): chỉ khi đang ở chế độ thẻ, thẻ đang hiện trên màn hình và không gõ trong ô nhập.
  const keyRef = React.useRef({});
  keyRef.current = { mode, next, prev };
  React.useEffect(() => {
    const onKey = (e) => {
      const k = keyRef.current;
      if (k.mode !== 'card' || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target;
      const tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      const el = root.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > (window.innerHeight || 0)) return;
      e.preventDefault();
      if (e.key === 'ArrowRight') k.next(); else k.prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onTouchStart = (e) => { const p = e.touches && e.touches[0]; touch.current = p ? { x: p.clientX, y: p.clientY } : null; };
  const onTouchEnd = (e) => {
    const s = touch.current; touch.current = null;
    const p = e.changedTouches && e.changedTouches[0];
    if (!s || !p) return;
    const dx = p.clientX - s.x, dy = p.clientY - s.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) next(); else prev();
  };

  const toggleHide = () => { const v = !hideRead; setHideRead(v); writeHide(v); setPeek(false); };

  const vars = { '--vc-card': a.card, '--vc-border': a.border, '--vc-text': a.text, '--vc-accent': a.accent, '--vc-soft': a.accentSoft };
  const mint = a.dark ? 'rgba(140,215,185,.14)' : '#E6F5EE';
  const peach = a.dark ? 'rgba(255,190,160,.14)' : '#FFEDE3';
  const soft = { backgroundColor: a.accentSoft, color: a.text };
  const prim = { backgroundColor: a.accent, color: '#fff' };
  const hasKho = (stt) => !!kho.map[stt];

  const segBtn = (id, label) => E('button', {
    key: id, onClick: () => setMode(id), 'aria-pressed': mode === id, className: 'vc-btn tap-fx',
    style: mode === id ? prim : soft,
  }, label);

  const header = E('div', { className: 'space-y-2' },
    E('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' } },
      E('div', { style: { display: 'flex', gap: 8 } }, segBtn('card', 'Học từng thẻ'), segBtn('list', 'Xem danh sách')),
      E('span', { 'aria-live': 'polite', className: 'text-sm font-extrabold' }, total ? (i + 1) + ' / ' + total : '0 / 0')),
    E('div', { className: 'vc-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': total ? i + 1 : 0 },
      E('i', { style: { width: total ? Math.round(((i + 1) * 100) / total) + '%' : '0%' } })));

  let body = null;
  if (!total) {
    body = E('p', { className: 'text-sm opacity-70' }, 'Bài này chưa có từ vựng.');
  } else if (mode === 'list') {
    const q = query.trim().toLowerCase();
    const shown = rows.map((r, k) => ({ r, k })).filter(({ r }) => !q || [r.word, r.pinyin, r.meaning].some((x) => String(x || '').toLowerCase().includes(q)));
    body = E('div', { className: 'space-y-3' },
      E('input', {
        type: 'search', value: query, onChange: (e) => setQuery(e.target.value), placeholder: 'Tìm từ, cách đọc hoặc nghĩa…', 'aria-label': 'Tìm trong bài',
        className: 'w-full px-4 py-3 rounded-2xl border text-sm', style: { borderColor: a.border, backgroundColor: a.card, color: a.text },
      }),
      shown.length === 0 && E('p', { className: 'text-sm opacity-70' }, 'Không có từ nào khớp.'),
      E('div', { className: 'vc-list' }, shown.map(({ r, k }) => E('div', {
        key: r.stt, style: { display: 'flex', alignItems: 'stretch', gap: 6 },
      },
        E('button', {
          onClick: () => { setDir(k >= i ? 'next' : 'prev'); setIdx(k); setPeek(false); setFinished(false); setMode('card'); },
          className: 'tap-fx', style: { flex: 1, minWidth: 0, textAlign: 'left', padding: '10px 14px', borderRadius: 18, border: '1px solid ' + a.border, backgroundColor: a.card, color: a.text, cursor: 'pointer' },
        },
          E('div', { style: { display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' } },
            E('span', { className: 'text-[11px] font-extrabold', style: { color: a.accent } }, r.stt),
            E('span', { className: 'text-lg font-extrabold' }, r.word),
            r.pinyin && E('span', { className: 'text-xs opacity-75' }, r.pinyin)),
          E('div', { className: 'text-sm mt-0.5' }, r.meaning)),
        E('button', {
          onClick: () => kho.onTick(r.stt), disabled: kho.busy, 'aria-pressed': hasKho(r.stt), 'aria-label': hasKho(r.stt) ? 'Bỏ khỏi Kho từ' : 'Lưu vào Kho từ',
          className: 'vc-btn tap-fx', style: { ...(hasKho(r.stt) ? prim : soft), minWidth: 44, padding: 0, borderRadius: 18, fontSize: 18 },
        }, hasKho(r.stt) ? '★' : '☆')))));
  } else {
    const parts = splitByWord(row.example, row.word);
    const extra = usageLines(row.usage);
    const saved = hasKho(row.stt);
    const readText = row.pinyin || row.word;
    body = E('div', { className: 'vc-wrap' },
      E('div', { key: row.stt, className: 'vc-card ' + (dir === 'next' ? 'vc-in-next' : dir === 'prev' ? 'vc-in-prev' : ''), onTouchStart, onTouchEnd },
        E('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 } },
          E('span', { className: 'text-xs font-extrabold', style: { padding: '6px 12px', borderRadius: 999, backgroundColor: peach, color: a.text } }, badge || ('Từ ' + row.stt)),
          E('div', { style: { display: 'flex', gap: 8 } },
            E('button', { onClick: () => speak(readText, row.audio), 'aria-label': 'Nghe phát âm', className: 'vc-btn tap-fx', style: { ...soft, minWidth: 44, padding: 0, fontSize: 18 } }, '🔊'),
            E('button', {
              onClick: () => kho.onTick(row.stt), disabled: kho.busy, 'aria-pressed': saved, 'aria-label': saved ? 'Bỏ khỏi Kho từ' : 'Lưu vào Kho từ',
              className: 'vc-btn tap-fx', style: { ...(saved ? prim : soft), padding: '0 14px', fontSize: 14 },
            }, saved ? '★ Đã lưu' : '☆ Lưu kho'))),
        E('div', { style: { textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' } },
          row.pinyin && (hideRead && !peek
            ? E('button', { onClick: () => setPeek(true), className: 'vc-btn tap-fx', style: { ...soft, minHeight: 34, fontSize: 12 } }, 'Chạm để xem cách đọc')
            : E('div', { className: 'text-xl font-bold', style: { color: a.accent } }, row.pinyin)),
          E('div', { className: 'vc-word' }, row.word),
          row.pinyin && E('button', { onClick: toggleHide, 'aria-pressed': hideRead, className: 'text-xs font-extrabold opacity-75', style: { background: 'none', border: 0, cursor: 'pointer', color: a.text, textDecoration: 'underline', minHeight: 32 } }, hideRead ? 'Luôn hiện cách đọc' : 'Ẩn cách đọc để tự kiểm tra')),
        row.meaning && E('p', { className: 'text-center text-lg font-extrabold', style: { lineHeight: 1.4 } }, row.meaning),
        row.example && E('div', { style: { borderRadius: 20, padding: '14px 16px', backgroundColor: mint } },
          E('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 } },
            E('p', { className: 'text-[11px] font-extrabold', style: { color: a.accent } }, '✍️ Câu ví dụ'),
            E('button', { onClick: () => speak(row.example), 'aria-label': 'Nghe câu ví dụ', className: 'vc-btn tap-fx', style: { ...soft, minHeight: 32, minWidth: 40, padding: 0, fontSize: 14 } }, '🔊')),
          E('p', { className: 'text-base font-bold mt-1', style: { lineHeight: 1.7 } }, parts.map((p, k) => p.hit
            ? E('mark', { key: k, style: { backgroundColor: a.dark ? 'rgba(232,139,174,.35)' : '#FFD9E6', color: 'inherit', borderRadius: 6, padding: '0 3px' } }, p.t)
            : E(React.Fragment, { key: k }, p.t))),
          row.exampleMeaning && E('p', { className: 'text-sm mt-1 opacity-85' }, row.exampleMeaning)),
        (row.explanation || extra.length > 0) && E('details', { style: { borderRadius: 20, padding: '10px 16px', backgroundColor: a.accentSoft } },
          E('summary', { className: 'text-xs font-extrabold', style: { cursor: 'pointer', minHeight: 28, display: 'flex', alignItems: 'center' } }, 'Giải thích & cách dùng'),
          row.explanation && E('p', { className: 'text-sm mt-2 whitespace-pre-line' }, row.explanation),
          extra.length > 0 && E('ul', { className: 'text-sm mt-2 space-y-1', style: { listStyle: 'disc', paddingLeft: 18 } }, extra.map((x, k) => E('li', { key: k }, x))))),
      E('div', { className: 'vc-nav' },
        E('button', { onClick: prev, disabled: i === 0, className: 'vc-btn tap-fx', style: soft }, '← Trước'),
        E('button', { onClick: next, className: 'vc-btn tap-fx', style: prim }, last ? 'Hoàn thành bài 🎉' : 'Từ tiếp theo →')),
      finished && E('p', { className: 'text-sm font-extrabold text-center', style: { color: a.accent } }, 'Bạn đã xem hết ' + total + ' từ. Làm bài tập bên dưới để hoàn thành nhé!'));
  }

  return E('div', { ref: root, className: 'space-y-3', style: { ...vars, paddingBottom: 8 } },
    E('style', null, CSS),
    header,
    E(KhoPicker, { kho, theme: a }),
    E(KhoMsg, { kho }),
    body);
}
