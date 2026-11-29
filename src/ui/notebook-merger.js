// Khối "Gộp sổ" trong màn Quản lý sổ tay: chọn nhiều sổ tự do rồi gộp các trang lại.
import React, { useState } from 'react';

export function NotebookMerger({ theme: n, notebooks = [], onMerge }) {
  const h = React.createElement;
  const [picked, setPicked] = useState([]);
  const [confirming, setConfirming] = useState(false);

  const toggle = (id) => {
    setConfirming(false);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };
  const run = () => {
    if (picked.length < 2) return;
    if (!confirming) { setConfirming(true); return; }
    onMerge(picked);
    setPicked([]);
    setConfirming(false);
  };

  return h('div', { style: { backgroundColor: n.card, borderColor: n.border, borderRadius: 24, padding: 20, border: '2px solid ' + n.border, display: 'flex', flexDirection: 'column', gap: 12 } },
    h('div', { style: { fontWeight: 800 } }, 'Gộp sổ'),
    h('p', { style: { fontSize: 13, opacity: 0.75 } },
      'Chọn ít nhất hai sổ. Các trang sẽ xếp theo ngày xuất hiện. Sổ được tạo sớm nhất sẽ giữ lại, các sổ còn lại sẽ bị xóa sau khi gộp.'),
    notebooks.length === 0
      ? h('p', { style: { fontSize: 13, opacity: 0.7 } }, 'Chưa có sổ tự do nào để gộp.')
      : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } }, notebooks.map((x) => h('label', {
          key: x.id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', cursor: 'pointer', fontSize: 14, fontWeight: 600 },
        },
          h('input', { type: 'checkbox', checked: picked.includes(x.id), onChange: () => toggle(x.id), style: { accentColor: n.accent, width: 18, height: 18 } }),
          x.title || 'Không tên'))),
    h('div', { style: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' } },
      h('button', {
        type: 'button', onClick: run, disabled: picked.length < 2,
        style: { backgroundColor: picked.length < 2 ? n.accentSoft : n.accent, color: picked.length < 2 ? n.text : '#fff', borderRadius: 12, padding: '8px 14px', fontSize: 12, fontWeight: 700, opacity: picked.length < 2 ? 0.6 : 1 },
      }, confirming ? `Xác nhận gộp ${picked.length} sổ` : `Gộp ${picked.length} sổ đã chọn`),
      confirming && h('button', { type: 'button', onClick: () => setConfirming(false), style: { fontSize: 12, fontWeight: 700, padding: '8px 10px' } }, 'Hủy')));
}
