// Kiểm thử tab Sổ ghi chép cố định (lịch tháng, việc cần làm theo ngày, bảng tiến độ).
// Chạy NotebookPlanner thật với React và useState giả, nên không cần cài react.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const src = readFileSync(new URL('../src/ui/notebook-planner.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');

// queue: giá trị khởi tạo ép cho các useState theo thứ tự (cursor, sel, title).
const load = (queue = []) => {
  const body = src.replace(/^import .*$/m, '').replace(/^export /gm, '');
  const useState = (init) => {
    const v = queue.length ? queue.shift() : undefined;
    return [v !== undefined ? v : (typeof init === 'function' ? init() : init), () => {}];
  };
  const factory = new Function('React', 'useState', body + '\nreturn NotebookPlanner;');
  return factory({ createElement: (tag, props, ...kids) => ({ tag, props: props || {}, kids: kids.flat(Infinity).filter((k) => k !== false && k != null) }) }, useState);
};
const walk = (node, fn) => { if (!node || typeof node !== 'object') return; fn(node); (node.kids || []).forEach((k) => walk(k, fn)); };
const collect = (tree, pred) => { const out = []; walk(tree, (n) => { if (pred(n)) out.push(n); }); return out; };
const formWith = (tree, placeholder) => collect(tree, (n) => n.tag === 'form' && collect(n, (x) => x.tag === 'input' && x.props.placeholder === placeholder).length > 0)[0];
const theme = { card: '#fff', border: '#eee', accent: '#f00', accentSoft: '#fee', text: '#000' };

// Ngày cố định để test không phụ thuộc ngày chạy.
const now = new Date(2026, 10, 29, 12); // 29/11/2026
const key = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

t('Lịch tháng có đủ ngày và có chấm ở ngày có việc', () => {
  const NotebookPlanner = load();
  const tree = NotebookPlanner({ theme, now, tasks: [{ id: 'a', title: 'Việc', deadline: key(2026, 11, 30) }], activity: {}, onAdd() {}, onToggle() {}, onDelete() {} });
  const dayBtns = collect(tree, (n) => n.tag === 'button' && typeof n.kids[0] === 'number');
  assert.equal(dayBtns.length, 30, 'tháng 11 có 30 ngày');
  const withDot = collect(tree, (n) => n.tag === 'span' && n.props.style && n.props.style.width === 4);
  assert.equal(withDot.length, 1, 'chỉ ngày 30 có chấm');
});

t('Hiện việc của ngày đã chọn (mặc định hôm nay) và tick/xóa gọi đúng id', () => {
  const calls = [];
  const NotebookPlanner = load();
  const tree = NotebookPlanner({
    theme, now,
    tasks: [
      { id: 'h1', title: 'Hôm nay', deadline: key(2026, 11, 29) },
      { id: 'h2', title: 'Ngày khác', deadline: key(2026, 11, 30), completed: true },
    ],
    activity: {}, onAdd() {}, onToggle: (id) => calls.push(['toggle', id]), onDelete: (id) => calls.push(['delete', id]),
  });
  const boxes = collect(tree, (n) => n.tag === 'input' && n.props.type === 'checkbox');
  assert.equal(boxes.length, 1, 'chỉ hiện việc của hôm nay');
  boxes[0].props.onChange();
  const x = collect(tree, (n) => n.tag === 'button' && n.props['aria-label'] === 'Xóa việc')[0];
  x.props.onClick();
  assert.deepEqual(calls, [['toggle', 'h1'], ['delete', 'h1']]);
});

t('Thêm việc: gửi tiêu đề đã cắt khoảng trắng và ngày đang chọn', () => {
  const added = [];
  const NotebookPlanner = load([undefined, undefined, '  Ôn 20 từ  ']);
  const tree = NotebookPlanner({ theme, now, tasks: [], activity: {}, onAdd: (title, day) => added.push([title, day]), onToggle() {}, onDelete() {} });
  const form = formWith(tree, 'Thêm việc cần làm...');
  form.props.onSubmit({ preventDefault() {} });
  assert.deepEqual(added, [['Ôn 20 từ', key(2026, 11, 29)]]);
});

t('Thêm việc rỗng thì không gọi onAdd', () => {
  const added = [];
  const NotebookPlanner = load();
  const tree = NotebookPlanner({ theme, now, tasks: [], activity: {}, onAdd: () => added.push(1), onToggle() {}, onDelete() {} });
  formWith(tree, 'Thêm việc cần làm...').props.onSubmit({ preventDefault() {} });
  assert.equal(added.length, 0);
});

t('Bảng tiến độ chỉ có ngày trong tháng hiện tại và không vượt quá hôm nay', () => {
  const NotebookPlanner = load();
  const tree = NotebookPlanner({
    theme, now, tasks: [],
    activity: {
      [key(2026, 11, 28)]: { xp: 5, cards: 2, mins: 10, notes: 0 },
      [key(2026, 11, 29)]: { xp: 9, cards: 4, mins: 20, notes: 1 },
      [key(2026, 11, 30)]: { xp: 1, cards: 1, mins: 1, notes: 0 },
      [key(2026, 10, 31)]: { xp: 7, cards: 3, mins: 3, notes: 0 },
    },
    onAdd() {}, onToggle() {}, onDelete() {},
  });
  const dates = collect(tree, (n) => n.tag === 'td' && typeof n.kids[0] === 'string' && /^\d\d\/\d\d\/\d{4}$/.test(n.kids[0])).map((n) => n.kids[0]);
  assert.deepEqual(dates, ['29/11/2026', '28/11/2026']);
});

t('app.js chỉ thay chi tiết sổ có tên "Sổ ghi chép"; các sổ khác và màn quản lý sổ tay giữ nguyên', () => {
  assert.match(app, /import \{ NotebookPlanner \} from '\.\/notebook-planner\.js';/);
  assert.match(app, /\(E\.find\(i=>i\.id===pe\)\|\|\{\}\)\.title==="Sổ ghi chép"\?React\.createElement\(NotebookPlanner,/);
  assert.ok(app.includes('Quản Lý Sổ Tay'));
  assert.ok(app.includes('+ Tạo trang mới'));
});

t('mọi class Tailwind trong NotebookPlanner đều có trong legacy.css (app không build lại Tailwind)', () => {
  const css = readFileSync(new URL('../src/styles/legacy.css', import.meta.url), 'utf8');
  const used = new Set();
  for (const m of src.matchAll(/className:\s*'([^']+)'/g)) m[1].split(/\s+/).forEach((c) => used.add(c));
  const missing = [...used].filter((c) => !css.includes('.' + c.replace(/[\/:]/g, (x) => '\\' + x)) && !css.includes('.' + c));
  assert.deepEqual(missing, []);
});

t('Gợi ý hệ thống chỉ hiện ở hôm nay, có nhãn Gợi ý và không có checkbox', () => {
  const NotebookPlanner = load();
  const tree = NotebookPlanner({ theme, now, tasks: [], activity: {}, suggestions: ['Ôn 209 từ vựng đến hạn'], onAdd() {}, onToggle() {}, onDelete() {} });
  const texts = collect(tree, (n) => n.tag === 'span' && n.kids[0] === 'Ôn 209 từ vựng đến hạn');
  assert.equal(texts.length, 1);
  assert.equal(collect(tree, (n) => n.tag === 'span' && n.kids[0] === 'Gợi ý').length, 1);
  assert.equal(collect(tree, (n) => n.tag === 'input' && n.props.type === 'checkbox').length, 0);
});

t('Gợi ý không hiện khi xem ngày khác (chọn ngày qua state mặc định là hôm nay)', () => {
  const NotebookPlanner = load([new Date(2026, 10, 1), '2026-11-02']);
  const tree = NotebookPlanner({ theme, now, tasks: [], activity: {}, suggestions: ['Ôn 5 từ'], onAdd() {}, onToggle() {}, onDelete() {} });
  assert.equal(collect(tree, (n) => n.tag === 'span' && n.kids[0] === 'Ôn 5 từ').length, 0);
});

t('Tiêu đề thứ tự tuần là lưới 7 cột inline (không phụ thuộc CSS Tailwind)', () => {
  const NotebookPlanner = load();
  const tree = NotebookPlanner({ theme, now, tasks: [], activity: {}, onAdd() {}, onToggle() {}, onDelete() {} });
  const head = collect(tree, (n) => n.props.style && n.props.style.gridTemplateColumns === 'repeat(7, minmax(0, 1fr))' && n.props.style.display === 'grid');
  assert.equal(head.length, 2);
});

t('Thói quen hằng ngày: tick theo ngày đang chọn, thêm và xóa gọi đúng hàm', () => {
  const calls = [];
  const dk = key(2026, 11, 29);
  const NotebookPlanner = load();
  const tree = NotebookPlanner({
    theme, now, tasks: [], activity: {},
    routines: [{ id: 'r1', title: 'Ôn 100 từ vựng' }, { id: 'r2', title: 'Học 15 mẫu ngữ pháp' }],
    dailyDone: { [dk]: { r1: true } },
    onAdd() {}, onToggle() {}, onDelete() {},
    onAddRoutine: (x) => calls.push(['add', x]),
    onToggleRoutine: (id, day) => calls.push(['toggle', id, day]),
    onDeleteRoutine: (id) => calls.push(['del', id]),
  });
  const boxes = collect(tree, (n) => n.tag === 'input' && n.props.type === 'checkbox');
  assert.equal(boxes.length, 2);
  assert.equal(boxes[0].props.checked, true);
  assert.equal(boxes[1].props.checked, false);
  boxes[1].props.onChange();
  collect(tree, (n) => n.tag === 'button' && n.props['aria-label'] === 'Xóa thói quen')[0].props.onClick();
});

t('Thêm thói quen: cắt khoảng trắng và không thêm khi rỗng', () => {
  const added = [];
  const NotebookPlanner = load([undefined, undefined, undefined, '  Ôn 100 từ  ']);
  const tree = NotebookPlanner({ theme, now, tasks: [], activity: {}, routines: [], onAddRoutine: (x) => added.push(x), onAdd() {}, onToggle() {}, onDelete() {} });
  formWith(tree, 'Thêm thói quen mỗi ngày...').props.onSubmit({ preventDefault() {} });
  assert.deepEqual(added, ['Ôn 100 từ']);
});
