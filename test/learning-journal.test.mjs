// Kiểm thử sổ Learning Journal: tổng kết hôm nay, các ngày trước, và thứ tự khai báo trong app.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const src = readFileSync(new URL('../src/ui/learning-journal.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');

const load = () => {
  const body = src.replace(/^import .*$/m, '').replace(/^export /gm, '');
  return new Function('React', body + '\nreturn LearningJournal;')({ createElement: (tag, props, ...kids) => ({ tag, props: props || {}, kids: kids.flat(Infinity).filter((k) => k !== false && k != null) }) });
};
const walk = (node, fn) => { if (!node || typeof node !== 'object') return; fn(node); (node.kids || []).forEach((k) => walk(k, fn)); };
const texts = (tree) => { const out = []; walk(tree, (n) => n.kids.forEach((k) => { if (typeof k === 'string' || typeof k === 'number') out.push(k); })); return out; };
const theme = { card: '#fff', border: '#eee', accent: '#f00', accentSoft: '#fee', text: '#000' };

t('Hôm nay hiện câu tổng kết và bốn ô số liệu', () => {
  const LJ = load();
  const tree = LJ({ theme, todayKey: '2026-11-29', summary: { learned: 2, due: 241, overdue: 3, done: 1, total: 4 }, history: {} });
  const all = texts(tree);
  assert.ok(all.includes('Learning Journal'));
  assert.ok(all.includes('Tổng kết · 29/11/2026'));
  assert.ok(all.includes('Học 2 từ mới, ôn 241 từ đến hạn. Nhiệm vụ: 1/4 hoàn thành.'));
  assert.ok(all.includes(241));
  assert.ok(all.includes('1/4'));
});

t('Ngày không học và không làm việc gì thì hiện câu ngày nghỉ', () => {
  const LJ = load();
  const tree = LJ({ theme, todayKey: '2026-11-29', summary: { learned: 0, due: 0, overdue: 0, done: 0, total: 0 }, history: {} });
  assert.ok(texts(tree).includes('Ngày nghỉ cũng là một phần của hành trình 🐾'));
});

t('Các ngày trước: sắp mới nhất trước, không lặp lại hôm nay', () => {
  const LJ = load();
  const tree = LJ({ theme, todayKey: '2026-11-29', summary: {}, history: {
    '2026-11-29': { learned: 0, due: 241, overdue: 0, done: 0, total: 4 },
    '2026-11-28': { learned: 0, due: 185, overdue: 0, done: 0, total: 1 },
    '2026-11-27': { learned: 1, due: 150, overdue: 2, done: 1, total: 2 },
  } });
  const all = texts(tree);
  const dates = all.filter((x) => /^\d\d\/\d\d\/\d{4}$/.test(x));
  assert.deepEqual(dates, ['28/11/2026', '27/11/2026']);
  assert.ok(all.includes('Học 0 từ mới, ôn 185 từ đến hạn. Nhiệm vụ: 0/1 hoàn thành.'));
});

t('app.js: journalToday khai báo sau Q, effect chụp tổng kết sau journalToday, và có nhánh Learning Journal', () => {
  const q = app.indexOf('const Q=useMemo');
  const jt = app.indexOf('const journalToday=useMemo');
  const eff = app.indexOf("if(JSON.stringify(cur)===JSON.stringify(journalToday))return;");
  assert.ok(q > 0 && jt > q, 'journalToday phải sau Q');
  assert.ok(eff > jt, 'effect phải sau journalToday');
  assert.ok(app.includes('title==="Learning Journal"?React.createElement(LearningJournal,'));
  assert.ok(app.includes("import { LearningJournal } from './learning-journal.js';"));
});
