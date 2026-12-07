// Các khối của Dashboard (Home): biểu đồ "Lộ trình học tập" nối dữ liệu thật, lịch học, mục tiêu trong ngày,
// nút đi nhanh và khung thu gọn trên mobile. Mọi màu lấy từ theme (không hardcode màu).
import React from 'react';
import { onAccentText } from './today.js';
import {
  METRICS, RANGES, GRAMMAR_GOALS, buildSeries, summarize, niceScale, tickIndexes, nearestIndex,
  goalPct, continueTarget, shortDate, weekdayOf,
} from '../features/dashboard.js';

const h = React.createElement;
const todayKey = () => new Date().toLocaleDateString('sv-SE');

const chipStyle = (n, on) => ({
  backgroundColor: on ? n.accent : n.accentSoft,
  color: on ? onAccentText(n.accent) : n.text,
  border: '1px solid ' + (on ? n.accent : n.border),
  minHeight: 32, padding: '4px 12px', borderRadius: 12, fontSize: 12, fontWeight: 800, cursor: 'pointer',
});

// Khung card có nút thu gọn/mở rộng. Nút chỉ hiện ở màn hẹp (CSS trong global.css); trên desktop luôn mở.
export function CollapsibleCard({ theme: n, id, title, children }) {
  const key = 'meo.home.collapsed.' + id;
  const [collapsed, setCollapsed] = React.useState(() => {
    try { return localStorage.getItem(key) === '1'; } catch { return false; }
  });
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(key, next ? '1' : '0'); } catch { /* bỏ qua nếu không có localStorage */ }
  };
  return h('section', {
    className: 'dash-collapsible p-5 rounded-3xl border', 'data-collapsed': String(collapsed),
    style: { backgroundColor: n.card, borderColor: n.border, color: n.text },
  },
  h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 } },
    h('h3', { className: 'font-extrabold text-base' }, title),
    h('button', {
      type: 'button', className: 'dash-toggle', 'aria-expanded': !collapsed, 'aria-controls': id, onClick: toggle,
      style: { ...chipStyle(n, false), fontSize: 11 },
    }, collapsed ? 'Mở rộng ▾' : 'Thu gọn ▴')),
  h('div', { id, className: 'dash-body', style: { marginTop: 12 } }, children));
}

const W = 400, H = 190, PL = 34, PR = 10, PT = 12, PB = 26;

// Biểu đồ đường: số lượt học/ôn (hoặc XP, phút) mỗi ngày trong 7/14/30 ngày gần nhất, đọc từ prefs.activity.
export function LearningChart({ theme: n, activity, onStart }) {
  const [metric, setMetric] = React.useState('cards');
  const [range, setRange] = React.useState(14);
  const [hover, setHover] = React.useState(null);
  const gid = 'lcg' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const series = React.useMemo(() => buildSeries(activity, metric, range, todayKey()), [activity, metric, range]);
  const sum = summarize(series);
  const unit = METRICS[metric].unit;
  const anyData = Object.keys(METRICS).some((m) => summarize(buildSeries(activity, m, range, todayKey())).total > 0);
  const scale = niceScale(Math.max(...series.map((p) => p.value)));
  const pw = W - PL - PR, ph = H - PT - PB;
  const x = (i) => PL + (series.length > 1 ? (i * pw) / (series.length - 1) : pw / 2);
  const y = (v) => PT + ph - (v / scale.top) * ph;
  const pts = series.map((p, i) => [x(i), y(p.value)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const area = line + ' L' + x(series.length - 1).toFixed(1) + ',' + (PT + ph) + ' L' + x(0).toFixed(1) + ',' + (PT + ph) + ' Z';
  const from = series[0], to = series[series.length - 1];

  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width) return;
    const vx = ((e.clientX - r.left) / r.width) * W;
    setHover(nearestIndex(vx - PL, pw, series.length));
  };
  const onKey = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const d = e.key === 'ArrowLeft' ? -1 : 1;
    setHover((c) => Math.min(series.length - 1, Math.max(0, (c == null ? series.length - 1 : c) + d)));
  };
  const hp = hover != null ? series[hover] : null;

  const controls = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 } },
    ...Object.keys(METRICS).map((m) => h('button', { key: m, type: 'button', 'aria-pressed': m === metric, onClick: () => { setMetric(m); setHover(null); }, style: chipStyle(n, m === metric) }, METRICS[m].label)),
    h('span', { style: { flex: 1 } }),
    ...RANGES.map((r) => h('button', { key: r, type: 'button', 'aria-pressed': r === range, onClick: () => { setRange(r); setHover(null); }, style: chipStyle(n, r === range) }, r + ' ngày')));

  const caption = h('p', { style: { fontSize: 11, fontWeight: 700, opacity: 0.75, marginBottom: 8 } },
    'Số ' + unit + ' mỗi ngày · ' + range + ' ngày gần nhất (' + shortDate(from.k) + ' – ' + shortDate(to.k) + ')');

  let body;
  if (!anyData || sum.total === 0) {
    body = h('div', {
      role: 'status',
      style: { border: '2px dashed ' + n.border, borderRadius: 16, padding: '28px 16px', textAlign: 'center', backgroundColor: n.accentSoft },
    },
    h('p', { style: { fontSize: 14, fontWeight: 800 } }, 'Chưa có dữ liệu học trong ' + range + ' ngày qua'),
    h('p', { style: { fontSize: 12, opacity: 0.8, margin: '6px 0 12px' } },
      anyData ? 'Chưa có "' + METRICS[metric].label + '" nào. Thử chọn chỉ số khác hoặc học thêm vài thẻ.' : 'Học hoặc ôn vài từ, biểu đồ sẽ hiện đúng số liệu của bạn ở đây.'),
    onStart && h('button', { type: 'button', onClick: onStart, style: { ...chipStyle(n, true), minHeight: 40, padding: '8px 18px' } }, 'Bắt đầu học'));
  } else {
    const label = 'Biểu đồ ' + METRICS[metric].label + ' mỗi ngày, ' + range + ' ngày gần nhất. Tổng ' + sum.total + ' ' + unit + ', ' + sum.activeDays + ' ngày có học.';
    body = h('div', {
      style: { position: 'relative', touchAction: 'pan-y', outline: 'none' }, tabIndex: 0, role: 'img', 'aria-label': label,
      onPointerMove: pick, onPointerDown: pick, onPointerLeave: (e) => { if (e.pointerType === 'mouse') setHover(null); }, onKeyDown: onKey, onBlur: () => setHover(null),
    },
    h('svg', { viewBox: '0 0 ' + W + ' ' + H, style: { width: '100%', height: 'auto', display: 'block' }, 'aria-hidden': true },
      h('defs', null, h('linearGradient', { id: gid, x1: '0', y1: '0', x2: '0', y2: '1' },
        h('stop', { offset: '0', stopColor: n.accent, stopOpacity: '.45' }),
        h('stop', { offset: '1', stopColor: n.accent, stopOpacity: '0' }))),
      ...scale.ticks.map((t) => h('g', { key: 'y' + t },
        h('line', { x1: PL, x2: W - PR, y1: y(t), y2: y(t), stroke: n.border, strokeWidth: 1, strokeDasharray: t === 0 ? '' : '3 4' }),
        h('text', { x: PL - 6, y: y(t) + 3.5, textAnchor: 'end', fontSize: 10, fontWeight: 700, fill: n.text, opacity: 0.7 }, t))),
      ...tickIndexes(series.length, 5).map((i) => h('text', { key: 'x' + i, x: x(i), y: H - 8, textAnchor: i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle', fontSize: 10, fontWeight: 700, fill: n.text, opacity: 0.7 }, series[i].label)),
      h('path', { d: area, fill: 'url(#' + gid + ')' }),
      h('path', { d: line, fill: 'none', stroke: n.accent, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      hp && h('line', { x1: x(hover), x2: x(hover), y1: PT, y2: PT + ph, stroke: n.accent, strokeWidth: 1, opacity: 0.5 }),
      ...series.map((p, i) => h('circle', { key: 'p' + i, cx: x(i), cy: y(p.value), r: i === hover ? 5 : range > 14 ? 2 : 3, fill: i === hover ? n.accent : n.card, stroke: n.accent, strokeWidth: 2 }))),
    hp && h('div', {
      role: 'status',
      style: {
        position: 'absolute', top: 0, left: Math.min(80, Math.max(20, (x(hover) / W) * 100)) + '%', transform: 'translateX(-50%)',
        backgroundColor: n.card, color: n.text, border: '1px solid ' + n.border, borderRadius: 10, padding: '4px 10px',
        fontSize: 11, fontWeight: 800, whiteSpace: 'nowrap', pointerEvents: 'none', boxShadow: '0 2px 8px ' + n.border,
      },
    }, weekdayOf(hp.k) + ' ' + hp.label + ' · ' + hp.value + ' ' + unit));
  }

  const footer = anyData && sum.total > 0 && h('p', { style: { fontSize: 11, fontWeight: 700, opacity: 0.8, marginTop: 8 } },
    'Tổng ' + sum.total + ' ' + unit + ' · TB ' + sum.avg + '/ngày · ' + sum.activeDays + '/' + range + ' ngày có học' + (sum.best ? ' · cao nhất ' + sum.best.value + ' (' + sum.best.label + ')' : ''));

  return h(CollapsibleCard, { theme: n, id: 'home-chart', title: '📈 Lộ trình học tập' }, controls, caption, body, footer);
}

// Lịch tháng hiện tại: ngày có học được tô nhạt kèm chấm; hôm nay tô đậm.
export function ActivityCalendar({ theme: n, activity, due }) {
  const act = activity || {};
  const d = new Date(), y = d.getFullYear(), m = d.getMonth(), td = d.getDate();
  const first = new Date(y, m, 1).getDay(), total = new Date(y, m + 1, 0).getDate();
  const cells = [];
  ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].forEach((c) => cells.push(h('div', { key: 'h' + c, style: { fontWeight: 800, opacity: 0.6, padding: '4px 0' } }, c)));
  for (let i = 0; i < first; i++) cells.push(h('div', { key: 'e' + i }));
  for (let k = 1; k <= total; k++) {
    const key = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(k).padStart(2, '0');
    const a = act[key] || {};
    const studied = (a.xp || 0) > 0 || (a.cards || 0) > 0;
    const isToday = k === td;
    cells.push(h('div', {
      key: 'd' + k, title: shortDate(key) + ': ' + (a.cards || 0) + ' lượt học, ' + (a.xp || 0) + ' XP',
      'aria-label': 'Ngày ' + k + (studied ? ', có học' : ', chưa học') + (isToday ? ', hôm nay' : ''),
      style: {
        position: 'relative', padding: '6px 0', borderRadius: 8,
        backgroundColor: isToday ? n.accent : studied ? n.accentSoft : 'transparent',
        color: isToday ? onAccentText(n.accent) : n.text, fontWeight: isToday || studied ? 800 : 500,
        border: studied && !isToday ? '1px solid ' + n.border : '1px solid transparent',
      },
    }, k, studied && h('span', { style: { position: 'absolute', left: '50%', bottom: 2, width: 4, height: 4, marginLeft: -2, borderRadius: 4, backgroundColor: isToday ? onAccentText(n.accent) : n.accent } })));
  }
  return h(CollapsibleCard, { theme: n, id: 'home-calendar', title: '🗓️ Overview calendar' },
    h('p', { style: { fontSize: 11, fontWeight: 700, opacity: 0.75, marginBottom: 8 } }, 'Tháng ' + (m + 1) + '/' + y + ' · chấm = ngày có học'),
    h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(7,minmax(0,1fr))', gap: 4, textAlign: 'center', fontSize: 12 } }, cells),
    h('div', { style: { marginTop: 12, fontSize: 12, fontWeight: 700, padding: 10, borderRadius: 12, backgroundColor: n.accentSoft, color: n.text } },
      due > 0 ? '📌 Hôm nay có ' + due + ' từ đến hạn cần ôn' : '✅ Hôm nay không có từ nào đến hạn ôn'));
}

// Hai nút đi thẳng: ôn từ đến hạn, và tiếp tục bài dở dang ở Lantern Lane (hoặc mở Lantern Lane).
export function QuickActions({ theme: n, due, last, done, onReview, onContinue }) {
  const cont = continueTarget(last, done);
  const base = { minHeight: 44, borderRadius: 12, fontSize: 12, fontWeight: 800, padding: '8px 12px', cursor: 'pointer', textAlign: 'center' };
  return h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 8 } },
    h('button', { type: 'button', onClick: onReview, style: { ...base, backgroundColor: n.accent, color: onAccentText(n.accent), border: '1px solid ' + n.accent } },
      due > 0 ? 'Ôn từ đến hạn (' + due + ')' : 'Vào học bài Meown'),
    h('button', { type: 'button', onClick: () => onContinue(cont ? cont.id : null), style: { ...base, backgroundColor: n.accentSoft, color: n.text, border: '1px solid ' + n.border } },
      cont ? 'Tiếp tục ' + (cont.grammar ? 'mẫu ' : 'bài ') + (cont.title.length > 26 ? cont.title.slice(0, 25) + '…' : cont.title || 'đang học dở') : '🏮 Mở Lantern Lane'));
}

// Tiến độ mục tiêu trong ngày: số từ và số mẫu ngữ pháp đã học/ôn so với mục tiêu.
export function DailyGoals({ theme: n, vocabDone, vocabGoal, grammarDone, grammarGoal, onGrammarGoal }) {
  const row = (label, done, goal, extra) => {
    const pct = goalPct(done, goal);
    return h('div', { key: label, style: { display: 'grid', gap: 4 } },
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 12, fontWeight: 800 } },
        h('span', null, label + ': ' + done + '/' + goal + (done >= goal ? ' ✓' : '')), extra),
      h('div', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': goal, 'aria-valuenow': Math.min(done, goal), 'aria-label': label, style: { height: 8, borderRadius: 8, overflow: 'hidden', backgroundColor: n.accentSoft, border: '1px solid ' + n.border } },
        h('div', { style: { width: pct + '%', height: '100%', borderRadius: 8, backgroundColor: n.accent, transition: 'width .4s' } })));
  };
  const sel = h('select', {
    'aria-label': 'Mục tiêu mẫu ngữ pháp mỗi ngày', value: grammarGoal, onChange: (e) => onGrammarGoal(+e.target.value),
    style: { backgroundColor: n.accentSoft, color: n.text, border: '1px solid ' + n.border, borderRadius: 8, padding: '2px 6px', fontSize: 12, fontWeight: 700 },
  }, [...new Set([...GRAMMAR_GOALS, grammarGoal])].sort((a, b) => a - b).map((g) => h('option', { key: g, value: g }, g + ' mẫu')));
  return h('div', { style: { display: 'grid', gap: 10 } },
    row('Từ vựng hôm nay', vocabDone, vocabGoal, h('span', { style: { fontSize: 11, fontWeight: 700, opacity: 0.7 } }, 'theo Kế hoạch học')),
    row('Mẫu ngữ pháp hôm nay', grammarDone, grammarGoal, sel));
}
