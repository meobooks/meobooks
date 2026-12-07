// Kiểm thử Dashboard: biểu đồ "Lộ trình học tập" nối dữ liệu thật, mục tiêu trong ngày, nút tiếp tục, màu theo theme.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  buildSeries, summarize, niceScale, tickIndexes, nearestIndex, goalPct, learnedToday, grammarToday,
  vocabGoalOf, grammarGoalOf, continueTarget, shortDate,
} from '../src/features/dashboard.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

t('buildSeries: đủ số ngày liên tiếp, cũ -> mới, ngày không học = 0 thật', () => {
  const act = { '2026-12-07': { cards: 5, xp: 9 }, '2026-12-05': { cards: 2 } };
  const s = buildSeries(act, 'cards', 7, '2026-12-07');
  assert.equal(s.length, 7);
  assert.equal(s[0].k, '2026-12-01');
  assert.equal(s[6].k, '2026-12-07');
  assert.deepEqual(s.map((p) => p.value), [0, 0, 0, 0, 2, 0, 5]);
  assert.equal(s[6].label, '07/12');
  assert.equal(buildSeries(act, 'xp', 7, '2026-12-07')[6].value, 9);
});

t('buildSeries: qua ranh giới tháng/năm vẫn đúng mốc ngày', () => {
  const s = buildSeries({ '2026-12-31': { cards: 1 } }, 'cards', 3, '2027-01-01');
  assert.deepEqual(s.map((p) => p.k), ['2026-12-30', '2026-12-31', '2027-01-01']);
  assert.equal(s[1].value, 1);
});

t('buildSeries: dữ liệu rỗng hoặc rác -> toàn 0, không NaN', () => {
  for (const act of [undefined, null, {}, { '2026-12-07': { cards: 'abc' } }, { '2026-12-07': { cards: -3 } }]) {
    const s = buildSeries(act, 'cards', 5, '2026-12-07');
    assert.ok(s.every((p) => p.value === 0));
    assert.equal(summarize(s).total, 0);
  }
});

t('summarize: tổng, trung bình, số ngày có học, ngày cao nhất', () => {
  const s = buildSeries({ '2026-12-06': { cards: 4 }, '2026-12-07': { cards: 6 } }, 'cards', 4, '2026-12-07');
  const r = summarize(s);
  assert.equal(r.total, 10);
  assert.equal(r.activeDays, 2);
  assert.equal(r.avg, 2.5);
  assert.equal(r.best.k, '2026-12-07');
});

t('niceScale: trục Y số nguyên, tối đa 4 khoảng và luôn bao hết giá trị', () => {
  for (const max of [0, 1, 3, 7, 12, 37, 100, 480]) {
    const sc = niceScale(max);
    assert.ok(sc.top >= max, 'top >= max ' + max);
    assert.ok(sc.ticks.length - 1 <= 4);
    assert.equal(sc.ticks[0], 0);
    assert.ok(sc.ticks.every((v) => Number.isInteger(v)));
  }
  assert.deepEqual(niceScale(0).ticks, [0, 1]);
});

t('tickIndexes và nearestIndex', () => {
  assert.deepEqual(tickIndexes(3), [0, 1, 2]);
  const ix = tickIndexes(30, 5);
  assert.equal(ix[0], 0);
  assert.equal(ix[ix.length - 1], 29);
  assert.equal(nearestIndex(0, 100, 11), 0);
  assert.equal(nearestIndex(100, 100, 11), 10);
  assert.equal(nearestIndex(-50, 100, 11), 0);
  assert.equal(nearestIndex(999, 100, 11), 10);
  assert.equal(nearestIndex(5, 100, 1), 0);
});

t('mục tiêu: từ đã học hôm nay dựa vào srs.last_reviewed', () => {
  const vocab = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const srs = { a: { last_reviewed: '2026-12-07' }, b: { last_reviewed: '2026-12-06' } };
  assert.equal(learnedToday(vocab, srs, '2026-12-07'), 1);
  assert.equal(learnedToday(undefined, undefined, '2026-12-07'), 0);
});

t('mục tiêu: mẫu ngữ pháp làm hôm nay tính theo ngày địa phương', () => {
  const noon = new Date(2026, 11, 7, 12, 0, 0).toISOString();
  const old = new Date(2026, 11, 5, 12, 0, 0).toISOString();
  const progress = { x: { last: noon }, y: { last: old }, z: { last: null }, w: {} };
  assert.equal(grammarToday(progress, '2026-12-07'), 1);
  assert.equal(grammarToday(undefined, '2026-12-07'), 0);
});

t('mục tiêu mặc định và goalPct', () => {
  assert.equal(vocabGoalOf({}), 10);
  assert.equal(vocabGoalOf({ plan: { newPerDay: 15 } }), 15);
  assert.equal(grammarGoalOf({}), 3);
  assert.equal(grammarGoalOf({ grammarGoal: 5 }), 5);
  assert.equal(goalPct(5, 10), 50);
  assert.equal(goalPct(20, 10), 100);
  assert.equal(goalPct(3, 0), 0);
});

t('continueTarget: chỉ có khi bài đã mở nhưng chưa hoàn thành', () => {
  assert.equal(continueTarget(null, {}), null);
  assert.equal(continueTarget({ id: 'l1', title: 'Mẫu ～ざるを得ない', grammar: true }, { l1: true }), null);
  assert.deepEqual(continueTarget({ id: 'l1', title: 'Mẫu A', grammar: true }, {}), { id: 'l1', title: 'Mẫu A', grammar: true });
});

t('shortDate', () => assert.equal(shortDate('2026-01-09'), '09/01'));

// ---- Nguồn: biểu đồ giả đã bỏ, màu đều theo theme ----
const ui = read('src/ui/dashboard.js');
const app = read('src/ui/app.js');

t('app.js không còn đường cong vẽ cứng và dùng LearningChart', () => {
  assert.ok(!app.includes('M0,150 C30,110'));
  assert.ok(!app.includes('["0","4","8","12","16","20"]'));
  assert.ok(app.includes('React.createElement(LearningChart,{theme:n,activity:S.activity||{}'));
});

t('Dashboard không hardcode màu hex/rgb trong khối mới', () => {
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(ui.replace(/^\s*\/\/.*$/gm, '')), 'dashboard.js có màu hex');
  assert.ok(!/rgba?\(/.test(ui));
});

t('Home không còn màu cứng #34D399 / #5A4E63 / bg-white', () => {
  const i = app.indexOf('w==="home"');
  const j = app.indexOf('w==="notebooks"');
  const home = app.slice(i, j);
  for (const bad of ['#34D399', '#5A4E63', 'bg-white/80']) assert.ok(!home.includes(bad), bad);
});

t('Biểu đồ có trạng thái trống, tooltip, nhãn trục và nút thu gọn', () => {
  assert.ok(ui.includes('Chưa có dữ liệu học trong'));
  assert.ok(ui.includes('onPointerMove'));
  assert.ok(ui.includes('aria-expanded'));
  assert.ok(ui.includes("'Số ' + unit + ' mỗi ngày"));
});

t('Nút đi nhanh nối đúng màn hình', () => {
  assert.ok(app.includes('onReview:()=>{setStudyTab("vocab");M("jstudy")}'));
  assert.ok(app.includes('window.__meoOpenLesson=id;M("roadmap")'));
  assert.ok(read('src/ui/n2-roadmap.js').includes('onOpen(open,isGrammarLesson(open))'));
});
