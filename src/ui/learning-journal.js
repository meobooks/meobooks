// Sổ "Learning Journal": nhật ký học tập do hệ thống tự tổng hợp, không chỉnh sửa thủ công.
// Hôm nay hiển thị số liệu hiện tại; các ngày trước lấy từ bản tổng kết đã chụp (prefs.journal).
import React from 'react';

const fmtKey = (k) => { const [y, m, d] = k.split('-'); return `${d}/${m}/${y}`; };
const line = (s) => `Học ${s.learned || 0} từ mới, ôn ${s.due || 0} từ đến hạn. Nhiệm vụ: ${s.done || 0}/${s.total || 0} hoàn thành.`;

export function LearningJournal({ theme: n, summary = {}, history = {}, subtitle = '', todayKey }) {
  const h = React.createElement;
  const tile = (label, value) => h('div', {
    key: label, style: { backgroundColor: '#fff', borderRadius: 16, padding: '12px 8px', textAlign: 'center', flex: '1 1 0', minWidth: 110 },
  },
    h('div', { style: { fontSize: 12, fontWeight: 700, opacity: 0.7 } }, label),
    h('div', { style: { fontSize: 20, fontWeight: 800, marginTop: 4 } }, value));

  const past = Object.keys(history || {})
    .filter((k) => k !== todayKey)
    .sort((a, b) => b.localeCompare(a));
  const isRest = !(summary.learned > 0) && !(summary.done > 0);

  return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 20 } },
    h('div', null,
      h('h2', { style: { fontSize: 20, fontWeight: 800 } }, 'Learning Journal'),
      subtitle && h('p', { style: { fontSize: 13, opacity: 0.7, marginTop: 4 } }, subtitle)),

    h('div', { style: { backgroundColor: n.accentSoft, borderRadius: 24, padding: 20, border: '2px solid ' + n.border, display: 'flex', flexDirection: 'column', gap: 12 } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
        h('span', { style: { fontWeight: 800 } }, 'Tổng kết · ' + fmtKey(todayKey)),
        h('span', { style: { fontSize: 12, fontWeight: 700, backgroundColor: '#fff', padding: '4px 10px', borderRadius: 999 } }, 'Đang cập nhật')),
      h('p', { style: { fontWeight: 700 } }, line(summary)),
      isRest && h('p', { style: { fontSize: 14, opacity: 0.8 } }, 'Ngày nghỉ cũng là một phần của hành trình 🐾'),
      h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
        tile('Từ mới', summary.learned || 0),
        tile('Đến hạn', summary.due || 0),
        tile('Quá hạn', summary.overdue || 0),
        tile('Nhiệm vụ', `${summary.done || 0}/${summary.total || 0}`))),

    h('div', null,
      h('p', { style: { fontSize: 14, fontWeight: 800, marginBottom: 8 } }, 'Các ngày trước'),
      past.length === 0
        ? h('p', { style: { fontSize: 13, opacity: 0.7 } }, 'Chưa có ngày nào được tổng kết.')
        : past.map((k) => h('div', { key: k, style: { borderBottom: '1px dashed ' + n.border, padding: '10px 0' } },
            h('div', { style: { fontWeight: 800, fontSize: 14 } }, fmtKey(k)),
            h('div', { style: { fontSize: 13, opacity: 0.8, marginTop: 2 } }, line(history[k]))))));
}
