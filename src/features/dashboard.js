// Logic thuần cho Dashboard (Home): chuỗi dữ liệu biểu đồ "Lộ trình học tập", mục tiêu trong ngày, nút "tiếp tục".
// Nguồn dữ liệu là prefs.activity (ghi theo ngày địa phương qua dayKey: { xp, cards, mins, notes }),
// srs[id].last_reviewed và grammarReview.progress[key].last, tức đúng dữ liệu học/ôn thật của app.
import { dayKey, addDaysKey } from './srs.js';
import { planCfg } from './plan.js';

export const METRICS = {
  cards: { label: 'Lượt học/ôn', unit: 'lượt' },
  xp: { label: 'XP', unit: 'XP' },
  mins: { label: 'Phút tập trung', unit: 'phút' },
};
export const RANGES = [7, 14, 30];
export const GRAMMAR_GOALS = [1, 2, 3, 5];
export const DEFAULT_GRAMMAR_GOAL = 3;

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// "2026-12-07" -> "07/12"
export const shortDate = (k) => k.slice(8, 10) + '/' + k.slice(5, 7);
export const weekdayOf = (k) => WEEKDAY[new Date(k + 'T00:00:00').getDay()];

// Chuỗi `days` ngày liên tiếp kết thúc ở hôm nay (cũ -> mới). Ngày không có bản ghi = 0 thật.
export const buildSeries = (activity, metric, days, today = dayKey()) => {
  const act = activity || {};
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const k = addDaysKey(today, -i);
    const raw = act[k] && act[k][metric];
    out.push({ k, value: Math.max(0, Number(raw) || 0), label: shortDate(k), weekday: weekdayOf(k) });
  }
  return out;
};

export const summarize = (series) => {
  const total = series.reduce((s, p) => s + p.value, 0);
  const activeDays = series.filter((p) => p.value > 0).length;
  let best = null;
  series.forEach((p) => { if (p.value > 0 && (!best || p.value > best.value)) best = p; });
  return { total, activeDays, avg: series.length ? Math.round((total / series.length) * 10) / 10 : 0, best };
};

// Trục Y theo số nguyên "đẹp": 0..top chia bước 1/2/5 x 10^n, tối đa 4 khoảng.
export const niceScale = (max) => {
  const m = Math.max(1, Math.ceil(Number(max) || 0));
  let step = 1;
  const bases = [1, 2, 5];
  for (let p = 1; ; p *= 10) {
    const hit = bases.map((b) => b * p).find((s) => m / s <= 4);
    if (hit) { step = hit; break; }
  }
  const top = Math.ceil(m / step) * step;
  const ticks = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return { top, step, ticks };
};

// Các chỉ số nhãn trục X, trải đều và luôn có điểm đầu và điểm cuối.
export const tickIndexes = (len, want = 5) => {
  if (len <= 0) return [];
  if (len <= want) return Array.from({ length: len }, (_, i) => i);
  const set = new Set();
  for (let i = 0; i < want; i++) set.add(Math.round((i * (len - 1)) / (want - 1)));
  return [...set];
};

// Điểm dữ liệu gần nhất với vị trí x (tính trong vùng vẽ rộng `width`).
export const nearestIndex = (x, width, len) => {
  if (len <= 1 || width <= 0) return 0;
  return Math.min(len - 1, Math.max(0, Math.round((x / width) * (len - 1))));
};

export const goalPct = (done, target) => (target > 0 ? Math.min(100, Math.round((Math.max(0, done) * 100) / target)) : 0);

// Số từ đã học/ôn hôm nay: từ có lịch SRS với last_reviewed là hôm nay.
export const learnedToday = (vocab, srs, td = dayKey()) => {
  const s = srs || {};
  return (vocab || []).filter((v) => s[v.id] && s[v.id].last_reviewed === td).length;
};

// Số mẫu ngữ pháp đã làm bài hôm nay: progress[key].last là ISO, đổi sang ngày địa phương.
export const grammarToday = (progress, td = dayKey()) =>
  Object.values(progress || {}).filter((p) => {
    if (!p || !p.last) return false;
    const d = new Date(p.last);
    return !Number.isNaN(d.getTime()) && dayKey(d) === td;
  }).length;

export const vocabGoalOf = (S) => planCfg(S).newPerDay;
export const grammarGoalOf = (S) => {
  const g = Number(S && S.grammarGoal);
  return g > 0 && g <= 20 ? g : DEFAULT_GRAMMAR_GOAL;
};

// Bài đang học dở ở Lantern Lane: đã mở (roadmapLast) nhưng chưa đánh dấu hoàn thành.
export const continueTarget = (last, done) =>
  last && last.id && !(done && done[last.id]) ? { id: last.id, title: String(last.title || ''), grammar: !!last.grammar } : null;
