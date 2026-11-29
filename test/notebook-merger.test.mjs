// Kiểm thử khối Gộp sổ: chọn sổ, xác nhận hai bước, và logic gộp trang trong app.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const src = readFileSync(new URL('../src/ui/notebook-merger.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');

// queue: giá trị ép cho useState theo thứ tự (picked, confirming).
const load = (queue = []) => {
  const body = src.replace(/^import .*$/m, '').replace(/^export /gm, '');
  const useState = (init) => { const v = queue.length ? queue.shift() : undefined; return [v !== undefined ? v : init, () => {}]; };
  return new Function('React', 'useState', body + '\nreturn NotebookMerger;')(
    { createElement: (tag, props, ...kids) => ({ tag, props: props || {}, kids: kids.flat(Infinity).filter((k) => k !== false && k != null) }) }, useState);
};
const walk = (node, fn) => { if (!node || typeof node !== 'object') return; fn(node); (node.kids || []).forEach((k) => walk(k, fn)); };
const collect = (tree, pred) => { const out = []; walk(tree, (n) => { if (pred(n)) out.push(n); }); return out; };
const theme = { card: '#fff', border: '#eee', accent: '#f00', accentSoft: '#fee', text: '#000' };
const notebooks = [{ id: 'a', title: 'Sổ A' }, { id: 'b', title: 'Sổ B' }, { id: 'c', title: 'Sổ C' }];
const mainBtn = (tree) => collect(tree, (n) => n.tag === 'button' && n.props.type === 'button' && n.props.onClick && n.props.style && 'backgroundColor' in n.props.style)[0];

t('Nút gộp bị khóa khi chọn dưới hai sổ', () => {
  const tree = load()({ theme, notebooks, onMerge() {} });
  assert.equal(mainBtn(load()({ theme, notebooks, onMerge() {} })).props.disabled, true);
});

t('Gộp cần hai bước xác nhận rồi mới gọi onMerge với các sổ đã chọn', () => {
  const merged = [];
  const Comp = load([['a', 'b'], false]);
  const tree = Comp({ theme, notebooks, onMerge: (ids) => merged.push(ids) });
  const btn = mainBtn(tree);
  assert.equal(btn.props.disabled, false);
  btn.props.onClick();
  assert.deepEqual(merged, [], 'bước 1 chưa được gộp');
});

t('Hai bước: lần bấm thứ hai gọi onMerge đúng hai id', () => {
  const merged = [];
  const Comp = load([['a', 'c'], true]);
  const tree = Comp({ theme, notebooks, onMerge: (ids) => merged.push(ids) });
  mainBtn(tree).props.onClick();
  assert.deepEqual(merged, [['a', 'c']]);
});

t('app.js: gộp theo ngày tạo sổ, giữ sổ sớm nhất, xếp trang theo createdAt và xóa sổ nguồn có tombstone', () => {
  assert.ok(app.includes("import { NotebookMerger } from './notebook-merger.js';"));
  assert.ok(app.includes(".sort((a,b)=>(a.createdAt||\"\").localeCompare(b.createdAt||\"\"))"));
  assert.ok(app.includes('const target=group[0],srcIds=group.slice(1).map(x=>x.id)'));
  assert.ok(app.includes('.sort((a,b)=>(a.createdAt||"").localeCompare(b.createdAt||"")).map(p=>({...p,notebookId:target.id'));
  assert.ok(app.includes('addTombs(de.current.prefs,"notebooks",srcIds'));
});
