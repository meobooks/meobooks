// Thẻ từ vựng lật cho bài tiếng Trung: mặt trước là chữ Hán + nội dung, mặt sau là ô viết nét (Hanzi Writer).
// Logic "Kho từ" dùng chung với VocabTable qua kho-tick.js.
import React from 'react';
import HanziWriter from 'hanzi-writer';
import { useKho, KhoPicker, KhoMsg } from './kho-tick.js';

const HAN = /\p{Script=Han}/u;

// Khối nội dung chỉ hiện khi có dữ liệu (không tự bịa).
function Block({ label, children, a }) {
  const E = React.createElement;
  return E("div", { className: "rounded-2xl px-4 py-3", style: { backgroundColor: a.accentSoft } },
    E("p", { className: "text-[11px] font-extrabold", style: { color: a.accent } }, label),
    E("div", { className: "text-sm mt-1 whitespace-pre-line" }, children));
}

// Ô viết 300×300: phát liền mạch, từng nét, lặp lại. Mọi thao tác chỉ tác động lên canvas, không lật thẻ.
function StrokePad({ char, theme: a, playToken }) {
  const E = React.createElement;
  const host = React.useRef(null);
  const writer = React.useRef(null);
  const loopRef = React.useRef(false);
  const curRef = React.useRef(0);
  const [loop, setLoop] = React.useState(false);
  const [total, setTotal] = React.useState(0);
  const [cur, setCur] = React.useState(0);
  const [err, setErr] = React.useState("");

  React.useEffect(() => {
    if (!host.current) return undefined;
    host.current.innerHTML = "";
    setErr(""); setTotal(0); setCur(0); curRef.current = 0;
    try {
      writer.current = HanziWriter.create(host.current, char, {
        width: 300, height: 300, padding: 10,
        showOutline: true, showCharacter: true,
        strokeAnimationSpeed: 1, delayBetweenStrokes: 300,
        onLoadCharDataSuccess: (d) => setTotal(d.strokes.length),
        onLoadCharDataError: () => setErr("Không tải được dữ liệu nét. Cần kết nối mạng để xem nét."),
      });
    } catch (e) {
      writer.current = null;
      setErr("Không khởi tạo được ô viết.");
    }
    return () => { loopRef.current = false; writer.current = null; };
  }, [char]);

  // Mỗi lần lật sang mặt sau thì tự phát liền mạch một lần, sau khi dữ liệu nét đã tải xong.
  React.useEffect(() => {
    if (playToken > 0 && total > 0) playAll();
  }, [playToken, total]);

  const goTo = (n) => { curRef.current = n; setCur(n); };
  const playAll = () => {
    const w = writer.current;
    if (!w) return;
    const go = () => w.animateCharacter({ onComplete: () => { if (loopRef.current) go(); } });
    go();
  };
  const playStroke = (i) => {
    const w = writer.current;
    if (!w) return;
    const go = () => {
      w.hideCharacter();
      w.animateStroke(i, { onComplete: () => { if (loopRef.current && curRef.current === i) go(); } });
    };
    go();
  };
  const toggleLoop = (v) => { loopRef.current = v; setLoop(v); };
  const btn = (label, fn, disabled) => E("button", { key: label, onClick: (e) => { e.stopPropagation(); fn(); }, disabled, className: "tap-fx px-3 py-2 rounded-xl text-xs font-extrabold disabled:opacity-40", style: { backgroundColor: a.accentSoft, color: a.text } }, label);

  return E("div", { className: "space-y-3 flex flex-col items-center" },
    E("div", { ref: host, style: { width: 300, height: 300, maxWidth: "100%", border: "1px dashed " + a.border, borderRadius: 16, backgroundColor: a.card } }),
    err && E("p", { className: "text-xs font-bold text-rose-600 text-center" }, err),
    E("p", { className: "text-xs font-extrabold" }, "Nét " + (total ? cur + 1 : 0) + " / " + total),
    E("div", { className: "flex flex-wrap gap-2 justify-center" },
      btn("Phát liền mạch", playAll, !!err || !total),
      btn("Nét trước", () => { const n = Math.max(0, cur - 1); goTo(n); playStroke(n); }, !total || cur === 0),
      btn("Nét sau", () => { const n = Math.min(total - 1, cur + 1); goTo(n); playStroke(n); }, !total || cur >= total - 1),
      btn("Xem nét này", () => playStroke(cur), !total)),
    E("label", { style: { display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 800, cursor: "pointer" }, onClick: (e) => e.stopPropagation() },
      E("input", { type: "checkbox", checked: loop, onChange: (e) => toggleLoop(e.target.checked), style: { margin: 0, width: 16, height: 16 } }),
      "Lặp lại liên tục"));
}

// Một thẻ: mặt trước và mặt sau dùng chung một ô grid (grid-area 1 / 1), không dùng position absolute.
function FlipCard({ row, theme: a, kho }) {
  const E = React.createElement;
  const [flipped, setFlipped] = React.useState(false);
  const [tok, setTok] = React.useState(0);
  const chars = Array.from(row.word || "").filter((c) => HAN.test(c));
  const [ci, setCi] = React.useState(0);
  const char = chars[ci] || chars[0] || "";
  const faceBase = { gridArea: "1 / 1", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", display: "flex", flexDirection: "column", gap: 12, justifyContent: "flex-start", borderRadius: 24, padding: 20, border: "1px solid " + a.border, backgroundColor: a.card, color: a.text, minWidth: 0 };
  const front = E("div", {
    role: "button", tabIndex: 0, "aria-hidden": flipped,
    onClick: () => { setFlipped(true); setTok((t) => t + 1); },
    onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFlipped(true); setTok((t) => t + 1); } },
    style: { ...faceBase, cursor: "pointer", pointerEvents: flipped ? "none" : "auto" },
  },
    E("label", { style: { alignSelf: "flex-end", display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 12, fontSize: 12, fontWeight: 800, backgroundColor: a.accentSoft, color: a.text, cursor: "pointer" }, onClick: (e) => e.stopPropagation() },
      E("input", { type: "checkbox", checked: !!kho.map[row.stt], disabled: kho.busy, onChange: () => kho.onTick(row.stt) }),
      "Kho từ"),
    E("div", { className: "vf-front-body" },
      E("div", { className: "vf-hanzi" },
        E("div", { style: { fontSize: "clamp(96px, 28vw, 180px)", fontWeight: 800, lineHeight: 1.05, whiteSpace: "nowrap" } }, row.word),
        row.pinyin && E("div", { className: "text-xl font-bold mt-2", style: { color: a.accent } }, row.pinyin)),
      E("div", { className: "vf-info" },
        row.meaning && E(Block, { label: "Nghĩa", a }, row.meaning),
        row.explanation && E(Block, { label: "Giải thích", a }, row.explanation),
        row.example && E(Block, { label: "✍️ Ví dụ", a },
          E("p", { className: "text-base font-bold" }, row.example),
          row.examplePinyin && E("p", { className: "opacity-80" }, row.examplePinyin),
          row.exampleMeaning && E("p", { className: "opacity-80" }, row.exampleMeaning)),
        row.usage && E(Block, { label: "Cách dùng", a }, row.usage)),
      E("p", { className: "text-[11px] opacity-60 self-end" }, "Nhấn thẻ để lật")));

  const back = E("div", {
    "aria-hidden": !flipped,
    onClick: () => setFlipped(false),
    style: { ...faceBase, cursor: "pointer", transform: "rotateY(180deg)", pointerEvents: flipped ? "auto" : "none", alignItems: "center" },
  },
    E("div", { className: "flex items-center justify-between w-full gap-2" },
      E("p", { className: "text-sm font-extrabold" }, "Luyện viết " + (char || "")),
      E("button", { onClick: () => setFlipped(false), className: "tap-fx px-3 py-2 rounded-xl text-xs font-extrabold", style: { backgroundColor: a.accent, color: "#fff" } }, "Về mặt trước")),
    chars.length > 1 && E("div", { className: "flex flex-wrap gap-2 justify-center" },
      chars.map((c, i) => E("button", { key: i, onClick: (e) => { e.stopPropagation(); setCi(i); }, className: "tap-fx px-3 py-1 rounded-lg text-sm font-extrabold", style: { backgroundColor: i === ci ? a.accent : a.accentSoft, color: i === ci ? "#fff" : a.text } }, c))),
    char
      ? E(StrokePad, { key: char, char, theme: a, playToken: tok })
      : E("p", { className: "text-sm opacity-70" }, "Không có chữ Hán để viết."));

  return E("div", { style: { perspective: 1200 } },
    E("div", { style: { display: "grid", transformStyle: "preserve-3d", transition: "transform .6s", transform: flipped ? "rotateY(180deg)" : "none" } }, front, back));
}

export function VocabFlip({ rows, lessonId, theme: a, khoAdd, khoRemove, notebooks }) {
  const E = React.createElement;
  const kho = useKho({ rows, lessonId, khoAdd, khoRemove, notebooks });
  const [idx, setIdx] = React.useState(0);
  const total = rows.length;
  const i = Math.min(idx, total - 1);
  const row = rows[i];
  const navBtn = (label, fn, disabled) => E("button", { onClick: fn, disabled, className: "tap-fx px-4 py-2 rounded-xl text-xs font-extrabold disabled:opacity-40", style: { backgroundColor: a.accentSoft, color: a.text } }, label);
  return E("div", { className: "space-y-3" },
    E("style", null, ".vf-front-body{display:flex;flex-direction:column;gap:16px;align-items:center;text-align:center;width:100%}" +
      ".vf-info{display:flex;flex-direction:column;gap:10px;width:100%;min-width:0;text-align:left}" +
      "@media (min-width:720px){.vf-front-body{flex-direction:row;align-items:center;gap:28px;text-align:left}.vf-hanzi{flex:0 0 auto;text-align:center}.vf-info{flex:1}}"),
    E(KhoPicker, { kho, theme: a }),
    E(KhoMsg, { kho }),
    row && E(FlipCard, { key: row.stt, row, theme: a, kho }),
    E("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", paddingBottom: 72 } },
      navBtn("← Thẻ trước", () => setIdx(Math.max(0, i - 1)), i === 0),
      E("span", { className: "text-xs font-extrabold" }, (i + 1) + " / " + total),
      navBtn("Thẻ sau →", () => setIdx(Math.min(total - 1, i + 1)), i >= total - 1)));
}
