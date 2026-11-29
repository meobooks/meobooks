// Tab "Sổ ghi chép" cố định: lịch tháng, việc cần làm của ngày đã chọn, và bảng tiến độ học tập.
// Không có trang hay sổ tay mới; việc cần làm dùng chung với tab Mục tiêu và Home (prop `tasks`).
import React, { useState } from 'react';

const WEEK = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const keyOf = (d) => d.toLocaleDateString('sv-SE');
const fmtKey = (k) => { const [y, m, d] = k.split('-'); return `${d}/${m}/${y}`; };

export function NotebookPlanner({ theme: n, tasks = [], activity = {}, suggestions = [], routines = [], dailyDone = {}, onAddRoutine, onToggleRoutine, onDeleteRoutine, onAdd, onToggle, onDelete, now }) {
  const h = React.createElement;
  const base = now ? new Date(now) : new Date();
  const todayK = keyOf(base);
  const [cursor, setCursor] = useState(() => new Date(base.getFullYear(), base.getMonth(), 1));
  const [sel, setSel] = useState(todayK);
  const [title, setTitle] = useState('');
  const [routineTitle, setRoutineTitle] = useState('');

  const y = cursor.getFullYear();
  const m = cursor.getMonth();
  const first = new Date(y, m, 1).getDay();
  const total = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let d = 1; d <= total; d++) cells.push(new Date(y, m, d));

  const tasksOn = (k) => tasks.filter((t) => t.deadline === k);
  const dayList = tasksOn(sel);
  const selDate = new Date(sel + 'T00:00:00');
  const selLabel = selDate.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const monthPrefix = `${y}-${String(m + 1).padStart(2, '0')}-`;
  const progress = Object.keys(activity || {})
    .filter((k) => k.startsWith(monthPrefix) && k <= todayK)
    .sort((a, b) => b.localeCompare(a))
    .map((k) => ({ k, ...(activity[k] || {}) }));

  const card = { backgroundColor: n.card, borderColor: n.border };
  const btn = { backgroundColor: n.accent };

  const submit = (e) => {
    e.preventDefault();
    const v = title.trim();
    if (!v) return;
    onAdd(v, sel);
    setTitle('');
  };

  const submitRoutine = (e) => {
    e.preventDefault();
    const v = routineTitle.trim();
    if (!v) return;
    onAddRoutine(v);
    setRoutineTitle('');
  };

  const doneOn = dailyDone[sel] || {};
  const routineRow = (r) => h('div', {
    key: 'r' + r.id, className: 'flex items-center gap-3 py-2 border-b border-dashed', style: { borderColor: n.border },
  },
    h('input', { type: 'checkbox', checked: !!doneOn[r.id], onChange: () => onToggleRoutine(r.id, sel), style: { accentColor: n.accent, width: 18, height: 18 } }),
    h('span', { className: 'flex-1 text-sm font-semibold', style: { textDecoration: doneOn[r.id] ? 'line-through' : 'none', opacity: doneOn[r.id] ? 0.5 : 1 } }, r.title),
    h('button', { type: 'button', onClick: () => onDeleteRoutine(r.id), 'aria-label': 'Xóa thói quen', style: { color: '#e11d48', fontWeight: 700, padding: '0 8px' } }, '×'));

  const dayCell = (d, i) => {
    if (!d) return h('div', { key: 'e' + i });
    const k = keyOf(d);
    const isSel = k === sel;
    const has = tasksOn(k).length > 0;
    return h('button', {
      key: k, type: 'button', onClick: () => setSel(k),
      className: 'py-2 rounded-xl text-sm font-bold relative',
      style: isSel ? { backgroundColor: n.accent, color: '#fff' } : { color: n.text },
    },
      d.getDate(),
      has && h('span', { style: { position: 'absolute', left: '50%', bottom: 2, transform: 'translateX(-50%)', width: 4, height: 4, borderRadius: 2, backgroundColor: isSel ? '#fff' : n.accent } }));
  };

  const taskRow = (t) => h('div', {
    key: t.id, className: 'flex items-center gap-3 py-2 border-b border-dashed', style: { borderColor: n.border },
  },
    h('input', { type: 'checkbox', checked: !!t.completed, onChange: () => onToggle(t.id), style: { accentColor: n.accent, width: 18, height: 18 } }),
    h('span', { className: 'flex-1 text-sm font-semibold', style: { textDecoration: t.completed ? 'line-through' : 'none', opacity: t.completed ? 0.5 : 1 } }, t.title),
    h('button', { type: 'button', onClick: () => onDelete(t.id), 'aria-label': 'Xóa việc', className: 'text-rose-500 font-bold px-2' }, '×'));

  return h('div', { className: 'space-y-6' },
    h('div', { style: card, className: 'p-6 rounded-3xl border-2 space-y-4' },
      h('div', { className: 'flex items-center justify-between' },
        h('h2', { className: 'text-xl font-extrabold' }, 'Sổ ghi chép'),
        h('div', { className: 'flex items-center gap-2' },
          h('button', { type: 'button', onClick: () => setCursor(new Date(y, m - 1, 1)), className: 'px-3 py-1 rounded-lg bg-white/80 text-sm font-bold', 'aria-label': 'Tháng trước' }, '‹'),
          h('span', { className: 'text-sm font-extrabold' }, `Tháng ${m + 1} / ${y}`),
          h('button', { type: 'button', onClick: () => setCursor(new Date(y, m + 1, 1)), className: 'px-3 py-1 rounded-lg bg-white/80 text-sm font-bold', 'aria-label': 'Tháng sau' }, '›'))),
      h('div', { className: 'text-center text-xs font-extrabold opacity-60', style: { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' } }, WEEK.map((w) => h('div', { key: w, className: 'py-1' }, w))),
      h('div', { className: 'gap-1', style: { display: 'grid', gap: 4, gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' } }, cells.map(dayCell))),

    h('div', { style: card, className: 'p-6 rounded-3xl border-2 space-y-4' },
      h('p', { className: 'text-sm font-extrabold' }, 'Việc cần làm · ' + selLabel),
      h('div', { className: 'space-y-2' },
        h('p', { style: { fontSize: 13, fontWeight: 800, opacity: 0.8 } }, 'Thói quen hằng ngày'),
        routines.length === 0
          ? h('p', { className: 'text-sm opacity-70 py-1' }, 'Chưa có thói quen nào. Thêm bên dưới, ví dụ: Ôn 100 từ vựng.')
          : h('div', null, routines.map(routineRow)),
        h('form', { onSubmit: submitRoutine, style: { display: 'flex', gap: 8 } },
          h('input', { value: routineTitle, onChange: (e) => setRoutineTitle(e.target.value), placeholder: 'Thêm thói quen mỗi ngày...', className: 'flex-1 px-3 py-2 rounded-xl border text-sm', style: { borderColor: n.border } }),
          h('button', { type: 'submit', style: { backgroundColor: n.accent, color: '#fff', borderRadius: 12, padding: '8px 14px', fontSize: 12, fontWeight: 700 } }, 'Thêm thói quen'))),
      (sel === todayK && suggestions.length > 0) && h('div', null, suggestions.map((text) => h('div', {
        key: 'g' + text, className: 'flex items-center gap-3 py-2 border-b border-dashed', style: { borderColor: n.border },
      },
        h('span', { className: 'flex-1 text-sm font-semibold' }, text),
        h('span', { style: { fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, backgroundColor: n.accentSoft } }, 'Gợi ý')))),
      dayList.length === 0 && !(sel === todayK && suggestions.length > 0)
        ? h('p', { className: 'text-sm opacity-70 py-2' }, 'Chưa có việc nào trong ngày này.')
        : h('div', null, dayList.map(taskRow)),
      h('form', { onSubmit: submit, className: 'flex gap-2' },
        h('input', { value: title, onChange: (e) => setTitle(e.target.value), placeholder: 'Thêm việc cần làm...', className: 'flex-1 px-3 py-2 rounded-xl border text-sm', style: { borderColor: n.border } }),
        h('button', { type: 'submit', style: btn, className: 'px-4 py-2 rounded-xl text-white text-xs font-bold' }, 'Thêm'))),

    h('div', { style: card, className: 'p-6 rounded-3xl border-2 space-y-3' },
      h('p', { className: 'text-sm font-extrabold' }, `Tiến độ học tập · Tháng ${m + 1}/${y}`),
      progress.length === 0
        ? h('p', { className: 'text-sm opacity-70' }, 'Chưa có hoạt động nào trong tháng này.')
        : h('table', { className: 'w-full text-sm', style: { borderCollapse: 'collapse' } },
            h('thead', null, h('tr', { style: { backgroundColor: n.accentSoft } },
              ['Ngày', 'Lượt học', 'Phút tập trung', 'XP', 'Ghi chép'].map((c) => h('th', { key: c, className: 'text-left px-3 py-2 font-extrabold' }, c)))),
            h('tbody', null, progress.map((r) => h('tr', { key: r.k, className: 'border-t', style: { borderColor: n.border } },
              h('td', { className: 'px-3 py-2 font-bold' }, fmtKey(r.k)),
              h('td', { className: 'px-3 py-2' }, r.cards || 0),
              h('td', { className: 'px-3 py-2' }, r.mins || 0),
              h('td', { className: 'px-3 py-2' }, r.xp || 0),
              h('td', { className: 'px-3 py-2' }, r.notes || 0)))))));
}
