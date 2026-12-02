// Trò chơi Xây Câu: đọc nghĩa câu ví dụ, tìm từ được đánh dấu, rồi chạm các cụm theo đúng thứ tự để lát ván qua con sông.
// Sai thứ tự thì mất một mạng nhưng không lộ đáp án. Mochi nhỏ đi qua cầu theo số cụm đã lát.
import React, { useMemo, useState } from 'react';
import {
  LIVES, ROUND_SIZES, buildItems, shuffleTiles, judgeTap, sentenceScore, bridgeXp,
  readXcPlayed, writeXcPlayed, pickMode, takeRound,
} from '../features/sentence-bridge.js';
import { ntSnd } from '../features/sound.js';
import { needsExample, backfillExamples, canUseSentence, parseBulkLines, matchBulk, buildMissingWordsText } from '../features/auto-example.js';
import { JLoading } from './shared.js';

const E = React.createElement;

const HOW = [
  'Đọc nghĩa của câu và tìm từ được đánh dấu.',
  'Chạm các cụm từ theo đúng thứ tự để lát ván qua con sông — mỗi cụm là một từ kèm các trợ từ đi sau nó.',
  'Chọn sai sẽ mất một mạng nhưng không bao giờ lộ đáp án — bạn vẫn tiếp tục tự giải.',
  'Hoàn thành câu và Mochi sẽ sang bờ bên kia — rồi câu tiếp theo bắt đầu.',
];

// Bảng màu cảnh: cố định để giống ảnh tham chiếu, không đổi theo giao diện
const SCENE = {
  sky: 'linear-gradient(180deg, #8fd0f5 0%, #cfeaff 60%, #e6f5ff 100%)',
  grass: '#7fc96a',
  grassDark: '#5aa64c',
  bank: '#6b4a32',
  water: 'linear-gradient(180deg, #5fb8ea 0%, #2f8fd0 100%)',
  plank: '#fff4dc',
  plankEdge: '#d9a441',
  amber: '#f5b82e',
  amberEdge: '#c98a0c',
  ink: '#3b2b1d',
};

export function SentenceBridge({ jl, theme: a, onXp = () => {}, toast = () => {}, Mochi = null }) {
  const [screen, setScreen] = useState('intro'); // intro | play | end
  const [size, setSize] = useState(10);
  const [mode, setMode] = useState('fresh'); // fresh: bỏ câu đã chơi | all: tất cả
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualShow, setManualShow] = useState(10);
  const [drafts, setDrafts] = useState({});
  const [bulkText, setBulkText] = useState(''); // {done,total} khi đang tạo câu cho cả kho
  const [items, setItems] = useState([]);
  const [idx, setIdx] = useState(0);
  const [placed, setPlaced] = useState(0);
  const [tiles, setTiles] = useState([]);
  const [lives, setLives] = useState(LIVES);
  const [wrong, setWrong] = useState(0);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(0);
  const [msg, setMsg] = useState(null);

  const all = useMemo(() => (jl.ready ? buildItems(jl.vocab) : []), [jl.vocab, jl.ready, tick]);
  const lsGet = (k, d) => window.meobooksServices.localStore.getRaw(k, d);
  const lsSet = (k, v) => window.meobooksServices.localStore.setRaw(k, v);
  const playedIds = readXcPlayed(lsGet);
  const freshCount = all.filter((x) => !playedIds.includes(x.id)).length;
  const missingCount = jl.ready ? jl.vocab.filter((v) => needsExample(v)).length : 0;

  const missingList = jl.ready ? jl.vocab.filter((v) => needsExample(v)) : [];
  // Sao chép danh sách từ chưa có câu (kèm hướng dẫn) để đưa sang AI bên ngoài
  const copyMissing = async () => {
    const { text, count } = buildMissingWordsText(jl.vocab);
    if (!count) { toast('Không có từ nào chưa có câu.'); return; }
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); document.body.removeChild(ta);
      } catch (e2) { ok = false; }
    }
    toast(ok ? 'Đã sao chép ' + count + ' từ chưa có câu. Dán vào AI, rồi dán câu trả lời vào ô "Thêm hàng loạt".' : 'Không sao chép được, hãy thử lại.');
  };
  const setDraft = (id, field, value) => setDrafts((d) => ({ ...d, [id]: { ...d[id], [field]: value } }));
  // Lưu câu tự nhập. Chỉ nhận câu mà trò chơi dùng được.
  const saveManual = (v) => {
    const d = drafts[v.id] || {};
    const jp = String(d.jp ?? v.example_jp ?? '').trim();
    const vi = String(d.vi ?? v.example_vi ?? '').trim();
    if (!canUseSentence(v, jp, vi)) {
      toast('Câu cần có bản dịch tiếng Việt, và phải chứa từ "' + (v.kanji || v.word || '') + '" để cắt được thành cụm.');
      return;
    }
    jl.updateVocab(v.id, { example_jp: jp, example_vi: vi });
    setDrafts((x) => { const n = { ...x }; delete n[v.id]; return n; });
    toast('Đã lưu câu.');
  };
  // Dán nhiều câu cùng lúc. Mỗi dòng: câu tiếng Nhật | bản dịch. Dòng không khớp bị bỏ qua và được báo lại.
  const saveBulk = () => {
    const { pairs, skipped } = matchBulk(parseBulkLines(bulkText), jl.vocab);
    if (!pairs.length) { toast('Không dòng nào khớp từ còn thiếu. Kiểm tra: câu chứa đúng từ và có bản dịch sau dấu |.'); return; }
    pairs.forEach(({ v, jp, vi }) => jl.updateVocab(v.id, { example_jp: jp, example_vi: vi }));
    setBulkText('');
    toast('Đã lưu ' + pairs.length + ' câu, bỏ qua ' + skipped + ' dòng.');
  };
  const hasKey = !!window.meobooksServices.localStore.getAiKey();
  // Xóa key đã lưu trên trình duyệt này
  const clearKey = () => {
    window.meobooksServices.localStore.setRaw('mochi_ai_key', '');
    setTick((t) => t + 1);
    toast('Đã xóa API key trên trình duyệt này.');
  };

  const runBackfill = async () => {
    if (!window.meobooksServices.localStore.getAiKey()) { toast('Chưa có API key Anthropic trên trình duyệt này.'); return; }
    setBusy({ done: 0, total: missingCount });
    const res = await backfillExamples(jl.vocab, {
      onPatch: (id, patch) => jl.updateVocab(id, patch),
      onProgress: (done, total) => setBusy({ done, total }),
    });
    setBusy(null);
    setTick((t) => t + 1);
    toast('Đã tạo ' + res.filled + '/' + res.total + ' câu' + (res.errors ? ' · lỗi ' + res.errors + ', kiểm tra API key' : '') + '.');
  };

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
    const list = takeRound(pickMode(buildItems(jl.vocab), readXcPlayed(lsGet), mode), size);
    if (!list.length) {
      toast(all.length ? 'Đã chơi hết câu. Bấm "Chơi lại từ đầu" để bắt đầu lại.' : 'Chưa có câu ví dụ nào để xây cầu.');
      return;
    }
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
        writeXcPlayed(lsSet, [...readXcPlayed(lsGet), cur.id]);
        setTick((t) => t + 1);
        setMsg({ ok: true, complete: true, text: 'Cầu đã nối xong! Mochi sang bờ bên kia.' });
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
            E('span', null, t)))),
      ),
      E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 16, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' } },
        E('span', { style: { fontSize: 13, fontWeight: 800 } }, 'Chế độ:'),
        [['fresh', 'Chỉ câu chưa chơi'], ['all', 'Tất cả câu']].map(([k, label]) => E('button', {
          key: k,
          onClick: () => setMode(k),
          style: { ...chip, border: '2px solid ' + (mode === k ? a.accent : 'transparent'), cursor: 'pointer' },
        }, label)),
        E('span', { style: { fontSize: 13, fontWeight: 800, marginLeft: 8 } }, 'Số câu:'),
        ROUND_SIZES.map((n) => E('button', {
          key: n,
          onClick: () => setSize(n),
          style: { ...chip, border: '2px solid ' + (size === n ? a.accent : 'transparent'), cursor: 'pointer' },
        }, n > 0 ? n + ' câu' : 'Tất cả'))),
      E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 14, fontSize: 13, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' } },
        E('span', null, 'Có ' + all.length + ' câu · đã chơi ' + (all.length - freshCount) + ' · còn chưa chơi ' + freshCount),
        E('button', {
          onClick: () => { writeXcPlayed(lsSet, []); setTick((t) => t + 1); toast('Đã đặt lại. Bắt đầu từ đầu.'); },
          className: 'tap-fx',
          style: { ...chip, marginLeft: 'auto', cursor: 'pointer' },
        }, 'Chơi lại từ đầu')),
      (missingCount > 0 || busy) && E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 14, fontSize: 13, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' } },
        E('span', null, 'Còn ' + missingCount + ' từ chưa có câu hoặc bản dịch.'),
        E('button', {
          onClick: runBackfill,
          disabled: !!busy,
          className: 'tap-fx',
          style: { ...chip, marginLeft: 'auto', cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.7 : 1 },
        }, busy ? 'Đang tạo câu… ' + busy.done + '/' + busy.total : 'Tạo câu cho các từ còn thiếu'),
        missingCount > 0 && E('button', { onClick: copyMissing, className: 'tap-fx', style: { ...chip, cursor: 'pointer' } }, 'Sao chép từ chưa có câu (đưa sang AI)'),
        hasKey && E('button', { onClick: clearKey, className: 'tap-fx', style: { ...chip, cursor: 'pointer', background: '#fff1f1', color: '#b00020' } }, 'Xóa API key')),
      missingList.length > 0 && E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 14, fontSize: 13, display: 'grid', gap: 10 } },
        E('button', {
          onClick: () => setManualOpen((o) => !o),
          className: 'tap-fx',
          style: { ...chip, justifySelf: 'start', cursor: 'pointer' },
        }, (manualOpen ? '▾ ' : '▸ ') + 'Thêm câu thủ công (' + missingList.length + ' từ còn thiếu)'),
        manualOpen && E('div', { style: { display: 'grid', gap: 8, border: '1px dashed ' + a.border, borderRadius: 14, padding: 10 } },
          E('div', { style: { fontWeight: 800 } }, 'Thêm hàng loạt'),
          E('div', { style: { fontSize: 12, opacity: 0.75 } }, 'Mỗi dòng: câu tiếng Nhật | bản dịch tiếng Việt. Câu phải chứa đúng từ cần học.'),
          E('textarea', {
            value: bulkText,
            rows: 5,
            placeholder: '毎日学校へ行きます | Tôi đi học mỗi ngày.',
            onChange: (e) => setBulkText(e.target.value),
            style: { padding: '8px 10px', borderRadius: 10, border: '1px solid ' + a.border, fontSize: 13, color: a.text, background: a.card, width: '100%' },
          }),
          E('button', { onClick: saveBulk, className: 'tap-fx', style: { ...chip, justifySelf: 'start', cursor: 'pointer' } }, 'Lưu hàng loạt')),
        manualOpen && missingList.slice(0, manualShow).map((v) => {
          const d = drafts[v.id] || {};
          const inputStyle = { padding: '8px 10px', borderRadius: 10, border: '1px solid ' + a.border, fontSize: 13, color: a.text, background: a.card, width: '100%' };
          return E('div', { key: v.id, style: { border: '1px solid ' + a.border, borderRadius: 14, padding: 10, display: 'grid', gap: 6 } },
            E('div', { style: { fontWeight: 800 } }, (v.kanji || v.word || '') + (v.meaning ? ' — ' + v.meaning : '')),
            E('input', {
              value: d.jp ?? v.example_jp ?? '',
              placeholder: 'Câu tiếng Nhật, chứa từ trên',
              onChange: (e) => setDraft(v.id, 'jp', e.target.value),
              style: inputStyle,
            }),
            E('input', {
              value: d.vi ?? v.example_vi ?? '',
              placeholder: 'Bản dịch tiếng Việt',
              onChange: (e) => setDraft(v.id, 'vi', e.target.value),
              style: inputStyle,
            }),
            E('button', { onClick: () => saveManual(v), className: 'tap-fx', style: { ...chip, justifySelf: 'start', cursor: 'pointer' } }, 'Lưu câu'));
        }),
        manualOpen && missingList.length > manualShow && E('button', {
          onClick: () => setManualShow((n) => n + 10),
          className: 'tap-fx',
          style: { ...chip, justifySelf: 'start', cursor: 'pointer' },
        }, 'Hiện thêm 10 từ')),
      all.length === 0
        ? E('p', { style: { fontSize: 13, opacity: 0.8 } }, 'Thêm câu ví dụ (tiếng Nhật, có bản dịch tiếng Việt) vào từ vựng để bắt đầu xây cầu.')
        : E('button', { onClick: start, className: 'tap-fx', style: bigBtn }, 'Bắt đầu xây cầu'));
  }

  // ---------- màn kết thúc ----------
  if (screen === 'end') {
    return E('div', { className: 'space-y-4', style: { color: a.text } },
      E('div', { style: { ...card, border: '1px solid ' + a.border, borderRadius: 18, padding: 20, textAlign: 'center' } },
        Mochi ? E('div', { style: { display: 'flex', justifyContent: 'center' } }, E(Mochi, { mood: 'happy', size: 96 })) : E('div', { style: { fontSize: 40 } }, '🐱'),
        E('h3', { style: { fontSize: 20, fontWeight: 800, marginTop: 6 } }, lives > 0 ? 'Qua sông rồi!' : 'Cầu chưa xong'),
        E('p', { style: { fontSize: 14, marginTop: 8 } }, 'Đã xây ' + done + ' / ' + items.length + ' câu · Điểm ' + total),
        E('p', { style: { fontSize: 12, opacity: 0.75, marginTop: 4 } }, 'XP nhận: ' + bridgeXp(done)),
        E('div', { style: { display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' } },
          E('button', { onClick: start, className: 'tap-fx', style: bigBtn }, 'Chơi lại'),
          E('button', { onClick: () => setScreen('intro'), className: 'tap-fx', style: { ...chip, padding: '12px 20px' } }, 'Đổi số câu'))));
  }

  // ---------- màn chơi ----------
  const n = cur.chunks.length;
  const solved = !!msg?.complete;
  const trayTiles = tiles.filter((k) => k >= placed);
  const mochiAction = msg?.complete ? 'smile' : (msg && !msg.ok) ? 'angry' : placed > 0 ? 'walk' : 'happy';
  // Mochi đứng trên bờ trái lúc đầu, rồi đi dần sang bờ phải theo số cụm đã lát
  const mochiLeft = 6 + (placed / n) * 76;

  const bankStyle = (side) => ({
    position: 'absolute',
    top: '42%',
    bottom: 0,
    [side]: 0,
    width: '34%',
    background: 'linear-gradient(180deg, ' + SCENE.grass + ' 0%, ' + SCENE.grassDark + ' 100%)',
    borderTop: '6px solid ' + SCENE.bank,
    borderRadius: side === 'left' ? '0 40px 0 0' : '40px 0 0 0',
  });

  return E('div', { className: 'space-y-3', style: { color: a.text } },
    E('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, justifyContent: 'space-between' } },
      E('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
        E('span', { style: chip }, '❤️ ' + lives),
        E('span', { style: chip }, 'Câu ' + (idx + 1) + ' / ' + items.length),
        E('span', { style: chip }, 'Điểm ' + total))),

    // Cảnh chơi: nền trời, đồi, hai bờ, dòng sông và cây cầu ván
    E('div', {
      style: {
        position: 'relative',
        width: '100%',
        height: 360,
        borderRadius: 22,
        overflow: 'hidden',
        background: SCENE.sky,
        boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
        border: '3px solid ' + SCENE.plankEdge,
      },
    },
      // Đồi xa
      E('div', { style: { position: 'absolute', left: '-10%', right: '-10%', top: '22%', height: '40%', borderRadius: '50%', background: '#5fa856' } }),
      E('div', { style: { position: 'absolute', left: '25%', right: '-20%', top: '30%', height: '40%', borderRadius: '50%', background: '#4b9446' } }),
      // Hai bờ và sông
      E('div', { style: bankStyle('left') }),
      E('div', { style: bankStyle('right') }),
      E('div', {
        style: {
          position: 'absolute',
          top: '42%',
          bottom: 0,
          left: '34%',
          right: '34%',
          background: SCENE.water,
          borderTop: '6px solid ' + SCENE.bank,
        },
      }),

      // HUD: đề bài là câu tiếng Việt để người chơi tự dịch. Câu tiếng Nhật chỉ hiện khi xây đúng xong.
      E('div', {
        style: {
          position: 'absolute',
          top: 10,
          left: 10,
          right: 10,
          backgroundColor: 'rgba(255,255,255,0.88)',
          borderRadius: 16,
          padding: '8px 12px',
          border: '1px solid ' + SCENE.plankEdge,
        },
      },
        E('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12, fontWeight: 800, color: SCENE.ink } },
          E('span', { style: { opacity: 0.7 } }, 'Từ:'),
          E('span', { style: { backgroundColor: SCENE.amber, color: SCENE.ink, borderRadius: 8, padding: '2px 10px', fontSize: 15 } }, cur.target),
          E('span', { style: { opacity: 0.75, fontWeight: 700 } }, solved ? 'Đã dịch đúng' : 'Dịch câu này sang tiếng Nhật')),
        E('div', {
          style: {
            marginTop: 6,
            backgroundColor: 'rgba(59,43,29,0.82)',
            color: '#fff',
            borderRadius: 10,
            padding: '6px 10px',
            fontSize: 14,
            fontWeight: 800,
            lineHeight: 1.45,
          },
        }, solved ? [cur.sentence, E('br', { key: 'br' }), cur.vi] : cur.vi)),

      // Ván cầu: các cụm đã lát và ô trống chờ
      E('div', {
        style: {
          position: 'absolute',
          top: '52%',
          left: '6%',
          right: '6%',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 6,
        },
      },
        cur.chunks.map((text, k) => k < placed
          ? E('span', {
            key: k,
            style: {
              backgroundColor: SCENE.plank,
              border: '2px solid ' + SCENE.plankEdge,
              borderRadius: 8,
              padding: '6px 10px',
              fontSize: 15,
              fontWeight: 800,
              color: SCENE.ink,
              boxShadow: '0 3px 0 ' + SCENE.plankEdge,
            },
          }, text)
          : E('span', {
            key: k,
            style: {
              border: '2px dashed ' + SCENE.amber,
              borderRadius: 8,
              padding: '6px 14px',
              minWidth: 48,
              textAlign: 'center',
              fontSize: 15,
              fontWeight: 800,
              color: SCENE.amberEdge,
              backgroundColor: 'rgba(255,255,255,0.35)',
            },
          }, '?'))),

      // Mochi nhỏ đứng trên ván, đi dần qua cầu
      Mochi && E('div', {
        style: {
          position: 'absolute',
          top: '36%',
          left: mochiLeft + '%',
          transform: 'translateX(-50%)',
          transition: 'left 0.6s ease',
          width: 56,
          height: 56,
          pointerEvents: 'none',
        },
      }, E(Mochi, { mood: 'happy', action: mochiAction, size: 56 })),
    ),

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

    // Khay cụm từ xáo trộn: chạm đúng thứ tự
    !msg?.complete && E('div', {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 10,
        justifyContent: 'center',
        padding: '12px 8px',
        borderRadius: 18,
        backgroundColor: 'rgba(59,43,29,0.08)',
      },
    },
      trayTiles.map((k) => E('button', {
        key: k,
        onClick: () => tap(k),
        className: 'tap-fx',
        style: {
          backgroundColor: SCENE.amber,
          border: 'none',
          borderBottom: '4px solid ' + SCENE.amberEdge,
          borderRadius: 14,
          padding: '10px 16px',
          fontSize: 17,
          fontWeight: 800,
          color: SCENE.ink,
          cursor: 'pointer',
        },
      }, cur.chunks[k]))),

    msg?.complete && E('div', { style: { display: 'flex', justifyContent: 'center' } },
      E('button', { onClick: next, className: 'tap-fx', style: bigBtn },
        idx + 1 >= items.length ? 'Xem kết quả' : 'Qua cầu tiếp →')));
}
