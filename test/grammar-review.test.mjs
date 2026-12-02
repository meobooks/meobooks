// Kiểm thử Grammar Review: logic thuần (src/features/grammar-review.js), nối vào app, và vẽ giao diện bằng React giả.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as G from '../src/features/grammar-review.js';
import { mergeData } from '../src/features/data-merge.js';

let pass = 0;
const t = async (name, fn) => { await fn(); pass++; console.log('ok  ' + name); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const books = [{ id: 'b1', title: 'Sách A', level: 'n2', lang: 'ja' }, { id: 'b2', title: 'Sách B', level: 'n3', lang: 'ja' }];
const mk = (i, name, meaning, connection, example, translation, extra = {}) => ({
  id: 'l' + i, book_id: i <= 3 ? 'b1' : 'b2', title: name, note: i <= 3 ? 'Chương 1' : 'Chương 2', sort: i,
  fields: { meaning, connection, example, translation, difference: 'Khác biệt ' + i, ...extra },
});
const mkLessons = () => [
  mk(1, '〜おかげで', 'nhờ có', 'N の / V thể thường + おかげで', '先生のおかげで合格した。', 'Nhờ thầy mà đỗ'),
  mk(2, '〜せいで', 'tại vì (kết quả xấu)', 'N の / V thể thường + せいで', '雨のせいで遅れた。', 'Vì mưa nên muộn'),
  mk(3, '〜ために', 'để / vì', 'V thể từ điển + ために', '合格するために勉強する。', 'Học để đỗ'),
  mk(4, '〜ばかり', 'chỉ toàn', 'N + ばかり', '彼は遊んでばかりいる。', 'Anh ấy chỉ chơi'),
  mk(5, '〜わけだ', 'thảo nào', 'V thể thường + わけだ', 'だから休みなわけだ。', 'Thảo nào nghỉ'),
  { id: 'vocab1', book_id: 'b1', title: 'Từ vựng bài 1', sort: 9, content: '1|a|b|c|d|e|f' }, // không phải ngữ pháp
];
const allDone = { l1: true, l2: true, l3: true, l4: true, l5: true, vocab1: true };
const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

await t('isGrammarLesson chỉ nhận bài có fields; bài từ vựng bị bỏ qua', () => {
  const ls = mkLessons();
  assert.equal(ls.filter(G.isGrammarLesson).length, 5);
  assert.equal(G.isGrammarLesson(ls[5]), false);
});

await t('đồng bộ: chỉ bài ngữ pháp đã học vào kho, lưu tên, nghĩa, cách kết hợp và liên kết bài gốc', () => {
  const r = G.syncBank({}, mkLessons(), books, { l1: true, l3: true, vocab1: true });
  assert.equal(r.added, 2);
  const it = r.bank['rm:l1'];
  assert.equal(it.name, '〜おかげで');
  assert.equal(it.meaning, 'nhờ có');
  assert.equal(it.connection, 'N の / V thể thường + おかげで');
  assert.equal(it.lessonId, 'l1');
  assert.equal(it.level, 'n2');
  assert.equal(r.bank['rm:l2'], undefined);
  assert.equal(r.bank['rm:vocab1'], undefined);
});

await t('đồng bộ lặp lại không tạo trùng và không đổi gì', () => {
  const r1 = G.syncBank({}, mkLessons(), books, allDone);
  const r2 = G.syncBank(r1.bank, mkLessons(), books, allDone);
  assert.equal(r2.changed, false);
  assert.equal(r2.bank, r1.bank);
  assert.equal(Object.keys(r2.bank).length, 5);
});

await t('bài khác id nhưng nội dung giống hệt được gộp vào mục cũ (alsoIn), không tạo mục mới', () => {
  const ls = mkLessons();
  ls.push({ ...mk(6, '〜おかげで', 'nhờ có', 'N の / V thể thường + おかげで', 'x', 'y'), id: 'l6', book_id: 'b2' });
  const done = { ...allDone, l6: true };
  const r = G.syncBank({}, ls, books, done);
  assert.equal(Object.keys(r.bank).length, 5);
  assert.deepEqual(r.bank['rm:l1'].alsoIn, ['l6']);
  assert.equal(G.syncBank(r.bank, ls, books, done).changed, false);
});

await t('bài gốc được sửa thì kho cập nhật, giữ addedAt và tiến độ', () => {
  const r1 = G.syncBank({}, mkLessons(), books, allDone, Date.parse('2026-01-01'));
  const ls = mkLessons();
  ls[0].fields.meaning = 'nhờ vào (đã sửa)';
  const r2 = G.syncBank(r1.bank, ls, books, allDone, Date.parse('2026-02-01'));
  assert.equal(r2.updated, 1);
  assert.equal(r2.bank['rm:l1'].meaning, 'nhờ vào (đã sửa)');
  assert.equal(r2.bank['rm:l1'].addedAt, r1.bank['rm:l1'].addedAt);
  assert.equal(Object.keys(r2.bank).length, 5);
});

await t('bài gốc bị xóa: giữ mục để ôn và đánh dấu sourceMissing; danh sách rỗng (lỗi tải) không đánh dấu', () => {
  const r1 = G.syncBank({}, mkLessons(), books, allDone);
  const r0 = G.syncBank(r1.bank, [], books, allDone);
  assert.equal(r0.changed, false);
  const r2 = G.syncBank(r1.bank, mkLessons().filter((l) => l.id !== 'l1'), books, allDone);
  assert.equal(r2.bank['rm:l1'].sourceMissing, true);
  assert.equal(Object.keys(r2.bank).length, 5);
  const r3 = G.syncBank(r2.bank, mkLessons(), books, allDone);
  assert.equal(r3.bank['rm:l1'].sourceMissing, false);
});

await t('trạng thái ghi nhớ: chưa ôn / đang ôn / nắm vững / cần ôn lại', () => {
  assert.equal(G.statusOf(undefined), 'new');
  let p = G.recordResults({}, [{ key: 'k', ok: true }]);
  assert.equal(G.statusOf(p.k), 'learning');
  p = G.recordResults(p, [{ key: 'k', ok: true }, { key: 'k', ok: true }, { key: 'k', ok: true }]);
  assert.equal(G.statusOf(p.k), 'mastered');
  p = G.recordResults(p, [{ key: 'k', ok: false }]);
  assert.equal(G.statusOf(p.k), 'review');
  assert.equal(p.k.history.length, 5);
});

await t('cấu trúc hay sai có tỷ trọng cao hơn cấu trúc đã vững', () => {
  const weak = G.recordResults({}, [{ key: 'w', ok: false }, { key: 'w', ok: false }]).w;
  const strong = G.recordResults({}, [1, 2, 3, 4].map(() => ({ key: 's', ok: true }))).s;
  assert.ok(G.weightOf(weak) > G.weightOf(undefined));
  assert.ok(G.weightOf(undefined) > G.weightOf(strong));
});

await t('Mixed: trộn câu hỏi từ các cấu trúc đã chọn, không nêu tên cấu trúc trong đề, đủ số câu', () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const items = G.sortedItems(bank);
  const s = G.buildSession({ items, pool: items, mode: 'mixed', count: 10, difficulty: 'normal', rng: seq([0.1, 0.7, 0.4, 0.9, 0.3]) });
  assert.equal(s.questions.length, 10);
  assert.ok(new Set(s.questions.map((q) => q.key)).size === 5, 'mỗi cấu trúc xuất hiện');
  s.questions.forEach((q) => {
    assert.equal(q.hideName, true);
    const byKey = bank[q.key];
    assert.ok(!q.prompt.includes(byKey.name), 'đề không chứa tên');
    assert.ok(!q.sub.includes(byKey.name), 'nội dung đề không chứa tên cấu trúc');
    assert.equal(q.options.length, 4);
  });
});

await t('câu hỏi, đáp án và giải thích khớp dữ liệu bài gốc', () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const items = G.sortedItems(bank);
  const s = G.buildSession({ items, pool: items, mode: 'mixed', count: 30, difficulty: 'hard' });
  s.questions.forEach((q) => {
    const src = bank[q.key];
    const correct = q.options.find((o) => o.id === q.answer).text;
    const expect = {
      nameByMeaning: src.name, nameByCombo: src.name, recognize: src.name, fill: G.stemsOf(src.name).find((x) => src.example.includes(x)),
      comboByMeaning: src.connection, recognizeCombo: src.connection, recognizeMeaning: src.meaning, meaning: src.meaning, combo: src.connection, distinguish: src.difference,
    }[q.kind];
    assert.equal(correct, expect, q.kind);
    assert.equal(q.explain.meaning, src.meaning);
    assert.equal(q.explain.connection, src.connection);
    assert.equal(q.explain.example, src.example);
    assert.equal(new Set(q.options.map((o) => o.text)).size, q.options.length, 'không phương án trùng');
  });
});

await t('nhận diện qua câu: phương án nhiễu không chứa cấu trúc có trong câu', () => {
  const lessons = [...mkLessons(), mk(7, '〜ため', 'vì', 'V thể thường + ため', '合格するために来た。', 'đến để đỗ')];
  lessons[6].id = 'l7'; lessons[6].book_id = 'b2';
  const bank = G.syncBank({}, lessons, books, { ...allDone, l7: true }).bank;
  const it = bank['rm:l3']; // ví dụ chứa 「ために」 và 「ため」
  for (let i = 0; i < 20; i++) {
    const q = G.buildQuestion(it, 'recognize', Object.values(bank), 'normal');
    assert.ok(q);
    assert.ok(!q.options.some((o) => o.text === '〜ため'));
  }
});

await t('không đủ dữ liệu thì không tạo câu hỏi (không bịa phương án)', () => {
  const bank = G.syncBank({}, [mkLessons()[0]], books, { l1: true }).bank;
  const items = G.sortedItems(bank);
  const s = G.buildSession({ items, pool: items, mode: 'mixed', count: 5 });
  assert.equal(s.questions.length, 0);
  assert.deepEqual(s.skipped, ['rm:l1']);
});

await t('ưu tiên cấu trúc hay sai khi chỉ lấy ít câu', () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const items = G.sortedItems(bank);
  const progress = G.recordResults({}, [1, 2, 3].map(() => ({ key: 'rm:l4', ok: false })));
  const strong = [1, 2, 3, 4].map(() => ({ key: 'rm:l1', ok: true }));
  const pr = G.recordResults(progress, strong);
  let hit = 0;
  for (let i = 0; i < 100; i++) {
    const s = G.buildSession({ items, pool: items, progress: pr, mode: 'mixed', count: 1 });
    if (s.questions[0].key === 'rm:l4') hit++;
  }
  assert.ok(hit > 30, 'cấu trúc hay sai xuất hiện nhiều hơn mức đều (20%): ' + hit);
});

await t('ôn từng ngữ pháp: nhiều loại câu hỏi cho đúng một cấu trúc', () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const s = G.buildSingleSession({ item: bank['rm:l1'], pool: Object.values(bank) });
  assert.ok(s.questions.length >= 4);
  assert.ok(s.questions.every((q) => q.key === 'rm:l1'));
  assert.ok(new Set(s.questions.map((q) => q.kind)).size === s.questions.length);
});

await t('chấm điểm, ghi tiến độ + lịch sử, danh sách cần ôn lại và luyện lại câu sai', () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const items = G.sortedItems(bank);
  const s = G.buildSession({ items, pool: items, mode: 'mixed', count: 6 });
  const answers = {};
  s.questions.forEach((q, i) => { answers[q.id] = i < 4 ? q.answer : q.options.find((o) => o.id !== q.answer).id; });
  const { state, summary } = G.finishSession({}, s, answers, Date.parse('2026-12-01'));
  assert.equal(summary.total, 6);
  assert.equal(summary.correct, 4);
  assert.equal(summary.wrong, 2);
  assert.equal(summary.accuracy, 67);
  assert.equal(state.sessions.length, 1);
  assert.equal(Object.values(state.progress).reduce((n, p) => n + p.seen, 0), 6);
  const wrongKeys = s.questions.slice(4).map((q) => q.key);
  wrongKeys.forEach((k) => assert.ok(summary.needReview.includes(k)));
  const retry = G.retryQuestions(s.questions, answers);
  assert.equal(retry.length, 2);
  assert.deepEqual(retry.map((q) => q.key).sort(), wrongKeys.sort());
});

await t('lưu rồi tải lại (JSON) không mất kho và tiến độ', () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const items = G.sortedItems(bank);
  const s = G.buildSession({ items, pool: items, mode: 'mixed', count: 5 });
  const a = {}; s.questions.forEach((q) => { a[q.id] = q.answer; });
  const { state } = G.finishSession({ bank }, s, a);
  const reloaded = G.normalizeState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(reloaded.bank, state.bank);
  assert.deepEqual(reloaded.progress, state.progress);
  assert.deepEqual(G.overview(reloaded.bank, reloaded.progress), G.overview(state.bank, state.progress));
});

await t('kho: tìm theo tên hoặc nghĩa, lọc cấp độ / bài học / nhóm; tổng quan đếm đúng', () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const items = G.sortedItems(bank);
  assert.equal(G.filterItems(items, {}, { q: 'おかげ' }).length, 1);
  assert.equal(G.filterItems(items, {}, { q: 'THẢO NÀO' }).length, 1);
  assert.equal(G.filterItems(items, {}, { level: 'n3' }).length, 2);
  assert.equal(G.filterItems(items, {}, { bookId: 'b1' }).length, 3);
  assert.equal(G.filterItems(items, {}, { chapter: 'Chương 2' }).length, 2);
  const f = G.facetsOf(items);
  assert.deepEqual(f.levels, ['n2', 'n3']);
  const p = G.recordResults({}, [{ key: 'rm:l1', ok: false }, { key: 'rm:l2', ok: true }]);
  const ov = G.overview(bank, p);
  assert.equal(ov.total, 5); assert.equal(ov.reviewed, 2); assert.equal(ov.needReview, 1); assert.equal(ov.new, 3);
});

await t('mergeData gộp grammarReview của máy và tài khoản, không mất dữ liệu bên nào', () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const mine = { bank: { 'rm:l1': bank['rm:l1'] }, progress: G.recordResults({}, [{ key: 'rm:l1', ok: true }], Date.parse('2026-12-01')), sessions: [{ id: 's1', t: '2026-12-01T00:00:00.000Z', mode: 'mixed', total: 1, correct: 1, keys: [] }] };
  const cloud = { bank: { 'rm:l2': bank['rm:l2'] }, progress: G.recordResults({}, [{ key: 'rm:l2', ok: false }, { key: 'rm:l1', ok: false }], Date.parse('2026-11-30')), sessions: [{ id: 's0', t: '2026-11-30T00:00:00.000Z', mode: 'mixed', total: 2, correct: 0, keys: [] }] };
  const m = mergeData({ prefs: { grammarReview: mine }, notebooks: [], pages: [], flashcards: [], tasks: [] }, { prefs: { grammarReview: cloud }, notebooks: [], pages: [], flashcards: [], tasks: [] });
  const g = m.prefs.grammarReview;
  assert.deepEqual(Object.keys(g.bank).sort(), ['rm:l1', 'rm:l2']);
  assert.equal(g.sessions.length, 2);
  assert.equal(g.progress['rm:l1'].seen, 1);
  assert.equal(g.progress['rm:l1'].history.length, 2);
  assert.ok(g.progress['rm:l2']);
  const none = mergeData({ prefs: {}, notebooks: [], pages: [], flashcards: [], tasks: [] }, { prefs: {}, notebooks: [], pages: [], flashcards: [], tasks: [] });
  assert.equal('grammarReview' in none.prefs, false);
});

await t('mergeData gộp hợp roadmapDone của hai máy (học ở máy này không mất khi gộp với máy kia)', () => {
  const e = { notebooks: [], pages: [], flashcards: [], tasks: [] };
  const m = mergeData({ ...e, prefs: { roadmapDone: { l1: true } } }, { ...e, prefs: { roadmapDone: { l2: true, l3: true } } });
  assert.deepEqual(m.prefs.roadmapDone, { l1: true, l2: true, l3: true });
  assert.equal('roadmapDone' in mergeData({ ...e, prefs: {} }, { ...e, prefs: {} }).prefs, false);
});

await t('nối vào Study Nook: tab, đăng ký, đồng bộ khi học xong, mở bài gốc', () => {
  const ui = read('src/data/ui-data.js');
  assert.ok(!ui.includes('label:"Grammar Review"'), 'Grammar Review nằm trong Study Nook, không có mục menu riêng');
  assert.ok(read('src/app/App.jsx').includes("import * as grammarReview from '../features/grammar-review.js';"));
  assert.ok(read('src/app/App.jsx').includes('studySession, grammarReview,'));
  assert.ok(read('src/ui/index.js').includes('ui.makeGrammarReview = makeGrammarReview;'));
  const app = read('src/ui/app.js');
  assert.ok(app.includes('meoFeat.ui.makeGrammarReview({supabase,meoFeat})'));
  assert.ok(app.includes('w==="jstudy"&&studyTab==="grammar"&&React.createElement(GrammarReview'));
  assert.ok(app.includes('const[studyTab,setStudyTab]=useState("vocab")'));
  assert.ok(app.includes("addEventListener('meo:grammar-lesson-done'"));
  assert.ok(read('src/ui/rm-lesson.js').includes('"meo:grammar-lesson-done"'));
  assert.ok(read('src/ui/n2-roadmap.js').includes('window.__meoOpenLesson'));
});

// ---- Vẽ giao diện bằng React giả (không cần cài react): bắt lỗi thứ tự hook, biến chưa khai báo, thiếu dữ liệu
const loadComponent = async (init) => {
  let src = read('src/ui/grammar-review.js').replace("import React from 'react';", '');
  const stub = `const React={createElement:(t,p,...c)=>({t,p:p||{},c:c.flat(9)}),useRef:(v)=>({current:v}),useCallback:(f)=>f,useEffect:()=>{},useState:(v)=>{const i=globalThis.__hook++;const o=globalThis.__init[i];return [o!==undefined?o:v,()=>{}]}};`;
  const mod = await import('data:text/javascript;base64,' + Buffer.from(stub + src).toString('base64') + '#' + Math.random());
  globalThis.__init = init;
  return mod.makeGrammarReview({ supabase: null, meoFeat: { grammarReview: G } });
};
const flat = (n) => (n == null || n === false ? '' : typeof n === 'string' || typeof n === 'number' ? String(n) : [n.p && n.p.value, ...(n.c || []).map(flat)].join(' '));
const theme = { card: '#fff', border: '#ccc', text: '#000', accent: '#f0a', accentSoft: '#fde' };
const render = async (init, props) => { const C = await loadComponent(init); globalThis.__hook = 0; return C({ theme, onSave: () => {}, onOpenLesson: () => {}, done: allDone, ...props }); };

await t('giao diện: các tab và các màn hình vẽ được, hiện đúng số liệu', async () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const state = { bank, progress: G.recordResults({}, [{ key: 'rm:l1', ok: false }]), sessions: [] };
  const empty = flat(await render({ 3: false }, { state: {} }));
  assert.ok(empty.includes('Chưa có ngữ pháp nào'));
  const ov = flat(await render({}, { state }));
  assert.ok(ov.includes('Tổng quan') && ov.includes('Cần ôn lại') && ov.includes('Tiến độ ghi nhớ'));
  const bk = flat(await render({ 0: 'bank' }, { state }));
  assert.ok(bk.includes('〜おかげで') && bk.includes('5/5 cấu trúc'));
  const pr = flat(await render({ 0: 'practice' }, { state }));
  assert.ok(pr.includes('Đã chọn 5 cấu trúc'));
  assert.ok(pr.includes('Bắt đầu ôn tập'));
  const prPick = flat(await render({ 0: 'practice', 5: 'pick' }, { state }));
  assert.ok(prPick.includes('Chọn tất cả') && prPick.includes('Bỏ chọn'));
  const detail = flat(await render({ 1: { type: 'detail', key: 'rm:l1' } }, { state }));
  assert.ok(detail.includes('nhờ có') && detail.includes('Mở bài gốc') && detail.includes('Ôn chuyên sâu'));
});

await t('giao diện: màn làm bài hiện thanh tiến độ và không lộ tên cấu trúc; màn kết quả có nút luyện lại câu sai', async () => {
  const bank = G.syncBank({}, mkLessons(), books, allDone).bank;
  const items = G.sortedItems(bank);
  const state = { bank, progress: {}, sessions: [] };
  const session = G.buildSession({ items, pool: items, mode: 'mixed', count: 5 });
  const quiz = flat(await render({ 1: { type: 'quiz', session, i: 0, answers: {}, picked: null } }, { state }));
  assert.ok(quiz.includes('Câu 1/5') && quiz.includes('Tự nhận diện cấu trúc'));
  const q0 = session.questions[0];
  const wrongId = q0.options.find((o) => o.id !== q0.answer).id;
  const fb = flat(await render({ 1: { type: 'quiz', session, i: 0, answers: { [q0.id]: wrongId }, picked: wrongId } }, { state }));
  assert.ok(fb.includes('Chưa đúng') && fb.includes('Câu tiếp theo'));
  const answers = {}; session.questions.forEach((q, i) => { answers[q.id] = i === 0 ? wrongId : q.answer; });
  const { summary } = G.finishSession(state, session, answers);
  const res = flat(await render({ 1: { type: 'result', session, answers, summary } }, { state }));
  assert.ok(res.includes('Tỷ lệ chính xác') && res.includes('Luyện lại 1 câu sai') && res.includes('Ngữ pháp cần ôn lại'));
});

console.log(`\n${pass} kiểm thử đạt`);
