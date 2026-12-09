// Kiểm thử mục todo của Home (tick hoàn thành, gạch ngang) và icon tab (favicon).
import { readFileSync, existsSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const today = read('src/ui/today.js');
const app = read('src/ui/app.js');

// Chạy đúng mã của TodayPlan với React giả (không cần cài react) để kiểm tra hành vi thật.
const loadTodayPlan = () => {
  const body = today.replace("import React from 'react';", '').replace(/^export /gm, '');
  const factory = new Function('React', body + '\nreturn TodayPlan;');
  return factory({ createElement: (tag, props, ...kids) => ({ tag, props: props || {}, kids: kids.flat() }) });
};
const walk = (node, fn) => { if (!node || typeof node !== 'object') return; fn(node); (node.kids || []).forEach((k) => walk(k, fn)); };
const findBoxes = (tree) => { const out = []; walk(tree, (n) => { if (n.props && n.props.role === 'checkbox') out.push(n); }); return out; };
const theme = { card: '#fff', border: '#eee', accent: '#f00' };
const todayKey = new Date().toLocaleDateString('sv-SE');

t('TodayPlan chỉ hiện mục có hạn hôm nay', () => {
  const TodayPlan = loadTodayPlan();
  const tree = TodayPlan({ theme, tasks: [
    { id: 'a', title: 'Hôm nay', deadline: todayKey, completed: false },
    { id: 'b', title: 'Ngày khác', deadline: '1999-01-01', completed: false },
    { id: 'c', title: 'Không hạn', completed: false },
  ], onToggle: () => {} });
  const boxes = findBoxes(tree);
  assert.equal(boxes.length, 1);
  assert.equal(boxes[0].props['aria-checked'], false);
});

t('Bấm vào mục gọi onToggle với đúng id', () => {
  const TodayPlan = loadTodayPlan();
  const calls = [];
  const tree = TodayPlan({ theme, tasks: [{ id: 'x1', title: 'Việc', deadline: todayKey }], onToggle: (id) => calls.push(id) });
  findBoxes(tree)[0].props.onClick();
  assert.deepEqual(calls, ['x1']);
});

t('Phím Space/Enter cũng tick được, phím khác thì không', () => {
  const TodayPlan = loadTodayPlan();
  const calls = [];
  const tree = TodayPlan({ theme, tasks: [{ id: 'k', title: 'Việc', deadline: todayKey }], onToggle: (id) => calls.push(id) });
  const onKey = findBoxes(tree)[0].props.onKeyDown;
  let prevented = 0;
  onKey({ key: ' ', preventDefault: () => prevented++ });
  onKey({ key: 'Enter', preventDefault: () => prevented++ });
  onKey({ key: 'a', preventDefault: () => prevented++ });
  assert.deepEqual(calls, ['k', 'k']);
  assert.equal(prevented, 2);
});

t('Mục đã tick: aria-checked true, nền đặc và gạch ngang chữ', () => {
  const TodayPlan = loadTodayPlan();
  const tree = TodayPlan({ theme, tasks: [{ id: 'd', title: 'Xong rồi', deadline: todayKey, completed: true }], onToggle: () => {} });
  const box = findBoxes(tree)[0];
  assert.equal(box.props['aria-checked'], true);
  let found = false;
  walk(box, (n) => {
    if (n.tag === 'span' && n.props.style && n.props.style.textDecoration === 'line-through') found = true;
  });
  assert.ok(found, 'chữ phải có text-decoration line-through khi đã tick');
});

t('app.js nối tasks và onToggle vào TodayPlan, lưu lại qua W', () => {
  const m = app.match(/React\.createElement\(TodayPlan,\{theme:n,tasks:ne,[\s\S]*?onToggle:[\s\S]*?\}\}\)/);
  assert.ok(m, 'thiếu lời gọi TodayPlan với tasks:ne và onToggle');
  assert.match(m[0], /completed:!s\.completed/);
  assert.match(m[0], /W\(\{tasks:t\}\)/);
  assert.match(m[0], /se\(t\)/);
});

t('today.js không còn đọc khóa localStorage không ai ghi', () => {
  assert.equal(today.includes('meobooks_tasks_v1'), false);
});

const ICON_FILES = {
  'public/favicon.ico': (b) => b.readUInt16LE(0) === 0 && b.readUInt16LE(2) === 1,
  'public/favicon-32.png': (b) => b.subarray(1, 4).toString() === 'PNG',
  'public/apple-touch-icon.png': (b) => b.subarray(1, 4).toString() === 'PNG',
  'public/meo-icon.png': (b) => b.subarray(1, 4).toString() === 'PNG',
};

t('Các file icon có mặt trong public/ và đúng định dạng', () => {
  for (const [p, ok] of Object.entries(ICON_FILES)) {
    const f = new URL('../' + p, import.meta.url);
    assert.ok(existsSync(f), p + ' thiếu');
    assert.ok(statSync(f).size > 0, p + ' rỗng');
    assert.ok(ok(readFileSync(f)), p + ' sai định dạng');
  }
});

t('index.html và public/legacy/index.html có thẻ link rel=icon', () => {
  const root = read('index.html');
  assert.match(root, /<link rel="icon" href="\.\/favicon\.ico"/);
  assert.match(root, /<link rel="icon" type="image\/png" sizes="32x32" href="\.\/favicon-32\.png">/);
  assert.match(root, /<link rel="apple-touch-icon" sizes="180x180" href="\.\/apple-touch-icon\.png">/);
  const legacy = read('public/legacy/index.html');
  assert.match(legacy, /<link rel="icon" href="\.\.\/favicon\.ico"/);
  assert.match(legacy, /<link rel="apple-touch-icon" sizes="180x180" href="\.\.\/apple-touch-icon\.png">/);
});

t('Thói quen hôm nay hiện như mục todo, tick gọi onToggleRoutine với ngày hôm nay', () => {
  const TodayPlan = loadTodayPlan();
  const calls = [];
  const tree = TodayPlan({ theme, tasks: [], routines: [{ id: 'r1', title: 'Ôn 100 từ vựng' }], dailyDone: {}, onToggle() {}, onToggleRoutine: (id, day) => calls.push([id, day]) });
  const boxes = findBoxes(tree);
  assert.equal(boxes.length, 1);
  assert.equal(boxes[0].props['aria-checked'], false);
  boxes[0].props.onClick();
  assert.deepEqual(calls, [['r1', todayKey]]);
  assert.equal(JSON.stringify(tree).includes('Thói quen'), false, 'không được ghi nhãn thói quen');
});
