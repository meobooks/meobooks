// Logic "Kho từ" dùng chung cho bảng từ vựng (VocabTable) và thẻ từ vựng lật (VocabFlip).
// Giữ nguyên khóa localStorage "rm_kho_" + lessonId và luồng: tick mở chọn sổ, bỏ tick xóa khỏi kho.
import React from 'react';

export const khoKey = (lessonId) => "rm_kho_" + lessonId;

function readKhoMap(lessonId) {
  try {
    const v = JSON.parse(window.meobooksServices.localStore.getRaw(khoKey(lessonId), "{}"));
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch (e) { return {}; }
}

// Trạng thái tick của một bài: map { stt: id trong kho }, dòng đang chờ chọn sổ, và thao tác thêm/xóa.
export function useKho({ rows, lessonId, khoAdd, khoRemove, notebooks }) {
  const key = khoKey(lessonId);
  const [map, setMap] = React.useState(() => readKhoMap(lessonId));
  const [pending, setPending] = React.useState(null);
  const [nbId, setNbId] = React.useState(() => {
    const l = notebooks || [];
    const c = l.find(n => n.subject === "Chinese") || l[0];
    return c ? c.id : "";
  });
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState("");
  const write = (m) => {
    setMap(m);
    try { window.meobooksServices.localStore.setRaw(key, JSON.stringify(m)) } catch (e) {}
  };
  const pendingRow = pending && rows.find(r => r.stt === pending);
  const nbList = notebooks || [];
  const confirmAdd = async () => {
    if (!pending || !nbId || !khoAdd) return;
    const row = rows.find(r => r.stt === pending);
    setBusy(true);
    const id = await khoAdd(row, nbId);
    setBusy(false);
    if (!id) { setMsg("Chưa thêm được \"" + row.word + "\", thử lại sau."); return }
    write({ ...map, [pending]: id });
    setPending(null);
    setMsg("Đã thêm \"" + row.word + "\" vào kho.");
  };
  const onTick = async (stt) => {
    if (map[stt]) {
      if (!khoRemove) return;
      setBusy(true);
      try { await khoRemove(map[stt]) } catch (e) {}
      const m = { ...map }; delete m[stt];
      write(m); setBusy(false); setMsg("Đã xóa khỏi kho.");
      return;
    }
    setPending(stt); setMsg("");
  };
  const cancel = () => setPending(null);
  return { map, pendingRow, nbId, setNbId, nbList, busy, msg, confirmAdd, onTick, cancel };
}

// Thanh chọn sổ hiện khi người dùng vừa tick một từ.
export function KhoPicker({ kho, theme: a }) {
  const E = React.createElement;
  const { pendingRow, nbId, setNbId, nbList, busy, confirmAdd, cancel } = kho;
  if (!pendingRow) return null;
  return E("div", { className: "flex flex-wrap items-center gap-2 p-3 rounded-2xl border", style: { borderColor: a.border, backgroundColor: a.accentSoft } },
    E("span", { className: "text-xs font-bold" }, "Thêm \"" + pendingRow.word + "\" vào sổ:"),
    nbList.length ? E("select", { value: nbId, onChange: e => setNbId(e.target.value), className: "text-xs rounded-lg px-2 py-1 border", style: { backgroundColor: a.card, color: a.text, borderColor: a.border } }, nbList.map(n => E("option", { key: n.id, value: n.id }, n.title))) : E("span", { className: "text-xs" }, "Chưa có sổ nào. Hãy tạo sổ trước."),
    E("button", { onClick: confirmAdd, disabled: busy || !nbList.length, className: "tap-fx px-3 py-1 rounded-lg text-xs font-extrabold disabled:opacity-40", style: { backgroundColor: a.accent, color: "#fff" } }, busy ? "Đang lưu…" : "Thêm"),
    E("button", { onClick: cancel, className: "tap-fx px-3 py-1 rounded-lg text-xs font-extrabold", style: { backgroundColor: a.card, color: a.text } }, "Hủy"));
}

// Thông báo kết quả thao tác kho (dùng chung).
export function KhoMsg({ kho }) {
  return kho.msg ? React.createElement("p", { className: "text-xs font-bold opacity-80" }, kho.msg) : null;
}
