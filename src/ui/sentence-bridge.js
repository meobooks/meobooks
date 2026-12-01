// Trò chơi Xây Câu: đọc nghĩa câu ví dụ, tìm từ được đánh dấu, rồi chạm các cụm theo đúng thứ tự để lát ván qua hẻm núi.
// Sai thứ tự thì mất một mạng nhưng không lộ đáp án.
import React, { useMemo, useState } from 'react';
import {
  LIVES, PRACTICE_SIZES, buildItems, shuffleTiles, judgeTap, sentenceScore, bridgeXp,
} from '../features/sentence-bridge.js';
import { ntSnd } from '../features/sound.js';
import { JLoading } from './shared.js';

const E = React.createElement;

const HOW = [
  ['Đọc nghĩa của câu và tìm từ được đánh dấu.'],
  ['Chạm các cụm từ theo đúng thứ tự để lát ván qua hẻm núi — mỗi cụm là một từ kèm các trợ từ đi sau nó.'],
  ['Chọn sai sẽ mất một mạng nhưng không bao giờ lộ đáp án — bạn vẫn tiếp tục tự giải.'],
  ['Hoàn thành câu và chú mèo sẽ nhảy sang bờ bên kia — rồi câu tiếp theo bắt đầu.'],
];

export function SentenceBridge({ jl, theme: a, onXp = () => {}, toast = () => {} }) {
  const [screen, setScreen] = useState('intro'); // intro | play | end
  const [size, setSize] = useState(5);
  const [items, setItems] = useState([]);
  const [idx, setIdx] = useState(0);
  const [placed, setPlaced] = useState(0);
  const [tiles, setTiles] = useState([]);
  const [lives, setLives] = useState(LIVES);
  const [wrong, setWrong] = useState(0);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(0);
  const [msg, setMsg] = useState(null);

  const available = useMemo(() => (jl.ready ? buildItems(jl.vocab).length : 0), [jl.vocab, jl.ready]);

  if (!jl.ready) return E(JLoading, { theme: a });

  const card = { backgroundColor: a.card, borderColor: a.border, color: a.text };
  const chip = { backgroundColor: a.accentSoft, color: a.text, borderRadius: 99, padding: '5px 12px', fontSize: 12, fontWeight: 800 };
  const onAcc = a.dark ? a.bg : '#fff';
  const bigBtn = { backgroundColor: a.accent, color: onAcc, padding: '12px 28px', fontWeight: 800, fontSize: 15, borderRadius: 14, border: 'none' };
  const cur = items[idx];

  const finish = (d) => {
    ntSnd.end();
    onXp(bridgeXp(d));
    setScreen('end');
  };

  const start = () => {
    const list = buildItems(jl.vocab).slice(0, size);
    if (!list.length) { toast('Chưa có câu ví dụ nào để xây cầu.'); return; }
    setItems(list);
    setIdx(0);
    setPlaced(0);
    setTiles(shuffleTiles(list[0].chunks.length));
    setLives(LIVES);
    setWrong(0);
    setTotal(0);
    setDone(0);
    setMsg(null);
    setScreen('play');
  };

  const tap = (k) => {
    if (!cur || msg?.complete) return;
    if (judgeTap(placed, k) === 'ok') {
      ntSnd.tap();
      const np = placed + 1;
      setPlaced(np);
      if (np === cur.chunks.length) {
        ntSnd.ok();
        const d = done + 1;
        setTotal((t) => t + sentenceScore({ n: cur.chunks.length, wrong }));
        setDone(d);
        setMsg({ ok: true, complete: true, text: 'Cầu đã nối xong! Chú mèo sang bờ bên kia.' });
      } else {
        setMsg(null);
      }
      return;
    }
    ntSnd.bad();
    setWrong((w) => w + 1);
    const left = lives - 1;
    setLives(left);
    if (left <= 0) {
      setMsg({ ok: false, text: 'Hết mạng rồi!' });
      finish(done);
      return;
    }
    setMsg({ ok: false, text: 'Sai thứ tự, mất 1 mạng. Thử cụm khác nhé!' });
  };

  const next = () => {
    const ni = idx + 1;
    if (ni >= items.length) { finish(done); return; }
    setIdx(ni);
    setPlaced(0);
    setTiles(shuffleTiles(items[ni].chunks.length));
    setWrong(0);
    setMsg(null);
  };

  const back = () => E('button', {
    onClick: () => setScreen('intro'),
    className: 'tap-fx',
    style: { backgroundColor: a.accentSoft, color: a.text, borderRadius: 12, padding: '6px 14px', fontSize: 12, fontWeight: 800 },
  }, '← Trò chơi');

  // ---------- màn giới thiệu ----------
  if (screen === 'intro') {
    return E('div', { className: 'space-y-4', style: { color: a.text } },
      E('div', null,
        E('h2', { style: { fontSize: 22, fontWeight: 800 } }, 'Xây Câu'),
        E('p', { style: { fontSize: 13, opacity: 0.75, marginTop: 4 } }, 'Dạy từ vựng theo đúng cách bạn sẽ gặp chúng: trong một câu tiếng Nhật thực tế.')),
      E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 16 } },
        E('div', { style: { fontSize: 15, fontWeight: 800, marginBottom: 10 } }, 'Cách chơi'),
        E('ol', { style: { display: 'grid', gap: 8, paddingLeft: 0, listStyle: 'none' } },
          HOW.map((t, i) => E('li', { key: i, style: { display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.5 } },
            E('span', { style: { flex: 'none', width: 24, height: 24, borderRadius: 99, background: a.accent, color: onAcc, fontWeight: 800, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' } }, i + 1),
            E('span', null, t[0]))))),
      E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 16, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' } },
        E('span', { style: { fontSize: 13, fontWeight: 800 } }, 'Số câu mỗi lượt:'),
        PRACTICE_SIZES.map((n) => E('button', {
          key: n,
          onClick: () => setSize(n),
          style: { ...chip, border: '2px solid ' + (size === n ? a.accent : 'transparent'), cursor: 'pointer' },
        }, n + ' câu')),
        E('span', { style: { fontSize: 12, opacity: 0.7, marginLeft: 'auto' } }, 'Có ' + available + ' câu ví dụ sẵn')),
      available === 0
        ? E('p', { style: { fontSize: 13, opacity: 0.8 } }, 'Thêm câu ví dụ (tiếng Nhật) vào từ vựng để bắt đầu xây cầu.')
        : E('button', { onClick: start, className: 'tap-fx', style: bigBtn }, 'Bắt đầu xây cầu'));
  }

  // ---------- màn kết thúc ----------
  if (screen === 'end') {
    return E('div', { className: 'space-y-4', style: { color: a.text } },
      back(),
      E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 20, textAlign: 'center' } },
        E('div', { style: { fontSize: 40 } }, '🐱'),
        E('h3', { style: { fontSize: 20, fontWeight: 800, marginTop: 6 } }, lives > 0 ? 'Qua hẻm núi rồi!' : 'Cầu chưa xong'),
        E('p', { style: { fontSize: 14, marginTop: 8 } }, 'Đã xây ' + done + ' / ' + items.length + ' câu · Điểm ' + total),
        E('p', { style: { fontSize: 12, opacity: 0.75, marginTop: 4 } }, 'XP nhận: ' + bridgeXp(done)),
        E('div', { style: { display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' } },
          E('button', { onClick: start, className: 'tap-fx', style: bigBtn }, 'Chơi lại'),
          E('button', { onClick: () => setScreen('intro'), className: 'tap-fx', style: { ...chip, padding: '12px 20px' } }, 'Đổi số câu'))));
  }

  // ---------- màn chơi ----------
  const trayTiles = tiles.filter((k) => k >= placed);
  const planks = cur.chunks.map((text, k) => ({ text, k }));

  return E('div', { className: 'space-y-4', style: { color: a.text } },
    E('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, justifyContent: 'space-between' } },
      back(),
      E('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
        E('span', { style: chip }, '❤️ ' + lives),
        E('span', { style: chip }, 'Câu ' + (idx + 1) + ' / ' + items.length),
        E('span', { style: chip }, 'Điểm ' + total))),

    E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 14 } },
      E('div', { style: { fontSize: 12, opacity: 0.7, fontWeight: 700 } }, 'Nghĩa của câu'),
      E('div', { style: { fontSize: 16, fontWeight: 800, marginTop: 4, lineHeight: 1.5 } },
        cur.vi || ('(chưa có bản dịch câu) · Nghĩa từ: ' + (cur.meaning || '?'))),
      E('div', { style: { fontSize: 13, marginTop: 8 } },
        'Từ được đánh dấu: ',
        E('b', { style: { color: a.accent, fontSize: 15 } }, cur.target),
        cur.meaning ? E('span', { style: { opacity: 0.75 } }, ' — ' + cur.meaning) : null)),

    // Hẻm núi và ván cầu: các cụm đã lát hiện trên cầu, chú mèo đứng ở đầu ván
    E('div', {
      style: {
        borderRadius: 18,
        padding: '18px 14px',
        background: 'linear-gradient(180deg, ' + a.accentSoft + ' 0%, #bfe0f7 55%, #9ccbee 100%)',
        border: '1px solid ' + a.border,
      },
    },
      E('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, minHeight: 64 } },
        E('span', { style: { fontSize: 26, marginRight: 4 } }, '🐱'),
        planks.map(({ text, k }) => k < placed
          ? E('span', {
            key: k,
            style: {
              backgroundColor: '#fff',
              border: '2px solid ' + a.accent,
              borderRadius: 10,
              padding: '6px 10px',
              fontSize: 16,
              fontWeight: 800,
              boxShadow: '0 2px 0 ' + a.border,
            },
          }, text)
          : E('span', {
            key: k,
            style: {
              border: '2px dashed #7aa9d6',
              borderRadius: 10,
              padding: '6px 14px',
              minWidth: 48,
              textAlign: 'center',
              fontSize: 16,
              opacity: 0.5,
              color: '#3c6a98',
            },
          }, '?')),
        E('span', { style: { fontSize: 22, marginLeft: 'auto' } }, '🏁'))),

    msg && E('div', {
      style: {
        borderRadius: 12,
        padding: '8px 12px',
        fontSize: 13,
        fontWeight: 800,
        backgroundColor: msg.ok ? a.accentSoft : '#fff1f1',
        color: msg.ok ? a.text : '#b00020',
        border: '1px solid ' + (msg.ok ? a.border : '#f5c2c7'),
      },
    }, msg.text),

    // Khay các cụm xáo trộn: chạm đúng thứ tự
    !msg?.complete && E('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' } },
      trayTiles.map((k) => E('button', {
        key: k,
        onClick: () => tap(k),
        className: 'tap-fx',
        style: {
          ...card,
          border: '2px solid ' + a.border,
          borderRadius: 14,
          padding: '10px 16px',
          fontSize: 18,
          fontWeight: 800,
          color: a.text,
          boxShadow: '0 3px 0 ' + a.border,
        },
      }, cur.chunks[k]))),

    msg?.complete && E('div', { style: { display: 'flex', justifyContent: 'center' } },
      E('button', { onClick: next, className: 'tap-fx', style: bigBtn },
        idx + 1 >= items.length ? 'Xem kết quả' : 'Qua cầu tiếp →')));
}
