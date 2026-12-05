// Grammar Review (Ôn tập ngữ pháp). Logic nằm ở src/features/grammar-review.js (meoFeat.grammarReview).
// supabase và meoFeat vẫn nằm trong app cũ nên được truyền vào (dependency injection).
// Dữ liệu ngữ pháp lấy từ bài học Lantern Lane (roadmap_lessons.fields); chỉ bài ĐÃ HỌC (done) mới vào kho.
import React from 'react';

export function makeGrammarReview({ supabase, meoFeat }) {
  return function GrammarReview({ theme: a, state, done, pages, onSave, onOpenLesson, onSavePages }) {
    const E = React.createElement;
    const G = meoFeat.grammarReview;
    const gr = G.normalizeState(state);
    const stRef = React.useRef(gr);
    stRef.current = gr;
    const doneRef = React.useRef(done || {});
    doneRef.current = done || {};

    const [tab, setTab] = React.useState('overview');
    const [view, setView] = React.useState(null); // null | {type:'detail',key} | {type:'quiz',...} | {type:'result',...}
    const [loadErr, setLoadErr] = React.useState('');
    const [loading, setLoading] = React.useState(true);
    const [mode, setMode] = React.useState('mixed');
    const [scope, setScope] = React.useState('all');
    const [scopeVal, setScopeVal] = React.useState('');
    const [pick, setPick] = React.useState([]);
    const [count, setCount] = React.useState(10);
    const [diff, setDiff] = React.useState('normal');

    const [filters, setFilters] = React.useState({ q: '', level: '', bookId: '', chapter: '', status: '' });

    const save = (next) => { stRef.current = next; onSave(next); };

    // Đồng bộ: tải bài học từ Lantern Lane rồi cập nhật kho (thêm mới, cập nhật khi bài gốc đổi, không trùng lặp)
    const sync = React.useCallback(async () => {
      if (!supabase) { setLoadErr('Không kết nối được máy chủ, đang dùng dữ liệu đã lưu.'); setLoading(false); return; }
      try {
        const [b, l] = await Promise.all([
          supabase.from('roadmap_books').select('*'),
          supabase.from('roadmap_lessons').select('*'),
        ]);
        if (b.error || l.error) throw (b.error || l.error);
        const r = G.syncBank(stRef.current.bank, l.data || [], b.data || [], doneRef.current);
        if (r.changed) save({ ...stRef.current, bank: r.bank });
        setLoadErr('');
      } catch (e) {
        setLoadErr('Không tải được bài học mới, đang dùng dữ liệu đã lưu.');
      }
      setLoading(false);
    }, []);
    React.useEffect(() => { sync(); }, [sync]);

    // Ngữ pháp ghi trong sổ tay: đồng bộ mỗi khi thẻ ngữ pháp trong sổ thay đổi (thêm, sửa, xóa)
    const notebookKey = JSON.stringify((pages || []).filter((p) => Array.isArray(p.grammarList) && p.grammarList.length).map((p) => [p.id, p.title, p.grammarList]));
    React.useEffect(() => {
      const r = G.syncNotebookGrammar(stRef.current.bank, pages);
      if (r.changed) save({ ...stRef.current, bank: r.bank });
    }, [notebookKey]);

    const items = G.sortedItems(gr.bank);
    const ov = G.overview(gr.bank, gr.progress);
    const card = { backgroundColor: a.card, borderColor: a.border, color: a.text };
    const btn = (label, fn, pr, extra) => E('button', { onClick: fn, disabled: extra && extra.disabled, className: 'tap-fx px-4 py-2 rounded-xl text-xs font-extrabold' + (extra && extra.disabled ? ' opacity-50' : ''), style: { backgroundColor: pr ? a.accent : a.accentSoft, color: pr ? '#fff' : a.text } }, label);
    const bar = (pct) => E('div', { className: 'w-full h-2.5 rounded-full overflow-hidden', style: { backgroundColor: a.accentSoft } }, E('div', { className: 'h-full rounded-full transition-all duration-500', style: { width: pct + '%', backgroundColor: a.accent } }));
    const chip = (text, c) => E('span', { className: 'px-2 py-0.5 rounded-lg text-[11px] font-extrabold', style: { backgroundColor: a.accentSoft, color: c || a.text } }, text);
    const statusChip = (it) => { const s = G.statusOf(gr.progress[it.key]); return chip(G.STATUS_LABEL[s], s === 'review' ? '#BE123C' : s === 'mastered' ? '#15803D' : a.text); };
    const field = (label, v) => v ? E('div', { key: label, className: 'rounded-2xl px-4 py-3', style: { backgroundColor: a.accentSoft } }, E('p', { className: 'text-[11px] font-extrabold', style: { color: a.accent } }, label), E('p', { className: 'text-sm whitespace-pre-line mt-0.5' }, v)) : null;
    const sel = (value, onChange, opts, label) => E('select', { value, 'aria-label': label, onChange: (e) => onChange(e.target.value), className: 'px-3 py-2 rounded-xl border text-xs font-bold min-w-0', style: { borderColor: a.border, backgroundColor: a.card, color: a.text } }, opts.map((o) => E('option', { key: o.v, value: o.v }, o.t)));

    /* ------------------------------------------------ Chi tiết một cấu trúc */
    // Các ô có thể sửa của thẻ sổ tay: [khóa trong mục ôn tập, nhãn, khóa trong thẻ sổ tay]
    const NB_FIELDS = [
      ['name', 'Cấu trúc', 'structure'], ['meaning', 'Ý nghĩa', 'meaning'], ['connection', 'Cách kết hợp', 'connection'],
      ['example', '✍️ Câu ví dụ', 'example'], ['translation', 'Dịch nghĩa', 'translation'], ['context', 'Ngữ cảnh sử dụng', 'context'],
      ['mistake', 'Lỗi thường gặp', 'commonMistake'], ['similar', 'Cấu trúc tương tự', 'similar'], ['difference', 'Điểm khác biệt', 'difference'], ['tip', 'Mẹo ghi nhớ', 'memoryTip'],
    ];
    // Form sửa / thêm nội dung cho thẻ lấy từ sổ tay; lưu vào đúng thẻ trong trang, kho sẽ tự đồng bộ
    const editForm = (it, backView) => {
      const ref = G.notebookRefOf(it);
      const draft = view.draft || {};
      const val = (k) => (draft[k] !== undefined ? draft[k] : (it[k] || ''));
      const setDraft = (k, v) => setView({ ...view, draft: { ...draft, [k]: v } });
      const back = () => setView(backView);
      const save = () => {
        if (!ref || !onSavePages) return;
        const patch = {};
        NB_FIELDS.forEach(([k, , pk]) => { patch[pk] = val(k); });
        onSavePages(G.updateNotebookEntry(pages, ref.pageId, ref.entryId, patch));
        back();
      };
      return E('div', { className: 'max-w-3xl mx-auto space-y-4' },
        btn('← Hủy', back, false),
        E('div', { style: card, className: 'p-5 rounded-3xl border space-y-3' },
          E('h3', { className: 'font-extrabold text-lg' }, 'Sửa nội dung'),
          E('div', { className: 'grid gap-2 grid-cols-1 sm:grid-cols-2' }, NB_FIELDS.map(([k, label]) => E('div', { key: k, className: 'p-3 rounded-2xl border', style: { backgroundColor: a.accentSoft, borderColor: a.border } },
            E('label', { className: 'block text-xs font-extrabold mb-1', style: { color: a.accent } }, label),
            E('textarea', { rows: 2, value: val(k), onChange: (e) => setDraft(k, e.target.value), className: 'w-full text-sm bg-transparent focus:outline-none resize-none', style: { color: a.text } })))),
          E('div', { className: 'flex gap-2' }, btn('Lưu', save, true), btn('Hủy', back, false))));
    };

    if (view && view.type === 'detail') {
      const it = gr.bank[view.key];
      if (!it) return E('div', { className: 'max-w-3xl mx-auto space-y-4' }, btn('← Kho ngữ pháp', () => setView(null), false), E('p', { className: 'text-sm opacity-70' }, 'Không tìm thấy cấu trúc này.'));
      if (view.edit) return editForm(it, { type: 'detail', key: it.key });
      const p = gr.progress[it.key];
      return E('div', { className: 'max-w-3xl mx-auto space-y-4' },
        btn('← Kho ngữ pháp', () => setView(null), false),
        E('div', { style: card, className: 'p-5 rounded-3xl border space-y-3' },
          E('div', { className: 'flex flex-wrap items-center gap-2' }, E('h3', { className: 'font-extrabold text-xl' }, it.name), statusChip(it), it.level && chip(it.level.toUpperCase())),
          E('p', { className: 'text-xs opacity-70' }, [it.bookTitle, it.chapter].filter(Boolean).join(' · ')),
          E('div', { className: 'grid gap-2 grid-cols-1 sm:grid-cols-2' },
            field('Ý nghĩa', it.meaning), field('Cách kết hợp', it.connection),
            field('✍️ Câu ví dụ', it.example), field('Dịch nghĩa', it.translation),
            field('Ngữ cảnh sử dụng', it.context), field('Lỗi thường gặp', it.mistake),
            field('Cấu trúc tương tự', it.similar), field('Điểm khác biệt', it.difference), field('Mẹo ghi nhớ', it.tip)),
          p && p.seen ? E('p', { className: 'text-xs opacity-80' }, 'Đã làm ' + p.seen + ' câu · đúng ' + p.ok + ' · sai ' + p.bad) : E('p', { className: 'text-xs opacity-70' }, 'Chưa ôn tập cấu trúc này.'),
          E('div', { className: 'flex flex-wrap gap-2' },
            btn('Ôn chuyên sâu', () => startSingle(it), true),
            it.source === 'notebook' && onSavePages && btn('✏️ Sửa / thêm nội dung', () => setView({ ...view, edit: true, draft: null }), false),
            !it.sourceMissing && it.lessonId && btn('Mở bài gốc ▶', () => onOpenLesson(it.lessonId), false),
            it.sourceMissing && E('span', { className: 'text-xs opacity-70 self-center' }, 'Bài gốc không còn trên Lantern Lane'))));
    }

    /* ------------------------------------------------ Làm bài */
    function startSingle(it) {
      const s = G.buildSingleSession({ item: it, pool: items });
      if (!s.questions.length) { setLoadErr('Chưa đủ dữ liệu để tạo câu hỏi cho cấu trúc này (cần thêm cấu trúc khác trong kho).'); setView(null); return; }
      setView({ type: 'quiz', session: s, i: 0, answers: {}, picked: null });
    }
    if (view && view.type === 'quiz') {
      const s = view.session;
      const q = s.questions[view.i];
      // Đang sửa ngay trong lúc làm bài: mở form, lưu xong quay lại đúng câu đang làm
      if (view.edit && gr.bank[q.key]) return editForm(gr.bank[q.key], { ...view, edit: false, draft: null });
      const picked = view.picked;
      const checked = picked !== null;
      const pct = Math.round(((view.i + (checked ? 1 : 0)) * 100) / s.questions.length);
      // Lấy nội dung mới nhất của thẻ (có thể vừa được sửa)
      const ex = gr.bank[q.key] ? { ...q.explain, ...gr.bank[q.key] } : q.explain;
      const pick = (id) => { if (!checked) setView({ ...view, picked: id, answers: { ...view.answers, [q.id]: id } }); };
      const next = () => {
        if (view.i + 1 < s.questions.length) { setView({ ...view, i: view.i + 1, picked: null, draft: '' }); return; }
        const r = G.finishSession(stRef.current, s, view.answers);
        save(r.state);
        setView({ type: 'result', session: s, answers: view.answers, summary: r.summary });
      };
      // Câu gõ: người học gõ đáp án rồi bấm Kiểm tra (hoặc Enter)
      const submitTyped = () => { if (!checked && String(view.draft || '').trim()) pick(view.draft); };
      const right = q.typed ? G.isCorrect(q, picked) : picked === q.answer;
      return E('div', { className: 'max-w-3xl mx-auto space-y-4' },
        E('div', { className: 'flex items-center justify-between gap-2' }, btn('← Thoát', () => setView(null), false), E('span', { className: 'text-xs font-extrabold' }, 'Câu ' + (view.i + 1) + '/' + s.questions.length)),
        bar(pct),
        E('div', { style: card, className: 'p-5 rounded-3xl border space-y-3' },
          E('p', { className: 'text-[11px] font-extrabold', style: { color: a.accent } }, q.hideName ? 'Tự nhận diện cấu trúc' : meoFeat.grammarReview.KINDS[q.kind].label),
          E('p', { className: 'font-bold text-sm' }, q.prompt),
          q.sub && E('p', { className: 'text-lg font-bold whitespace-pre-line rounded-2xl px-4 py-3', style: { backgroundColor: a.accentSoft } }, q.sub),
          q.hint && E('p', { className: 'text-xs opacity-80' }, 'Gợi ý: ' + q.hint),
          q.typed ? E('div', { className: 'flex gap-2' },
            E('input', { value: view.draft || '', disabled: checked, placeholder: 'Gõ cấu trúc…', onChange: (e) => setView({ ...view, draft: e.target.value }), onKeyDown: (e) => { if (e.key === 'Enter') submitTyped(); }, className: 'flex-1 px-3 py-2 rounded-xl text-sm border bg-transparent focus:outline-none', style: { borderColor: a.border, color: a.text } }),
            !checked && btn('Kiểm tra', submitTyped, true)) :
          E('div', { className: 'space-y-2' }, q.options.map((o) => {
            const isAns = o.id === q.answer; const isPick = o.id === picked;
            const bg = checked ? (isAns ? 'rgba(22,163,74,.12)' : isPick ? 'rgba(225,29,72,.10)' : a.card) : a.card;
            const bc = checked ? (isAns ? '#16A34A' : isPick ? '#E11D48' : a.border) : a.border;
            return E('button', { key: o.id, disabled: checked, onClick: () => pick(o.id), className: 'tap-fx block w-full text-left px-3 py-3 rounded-xl text-sm border whitespace-pre-line', style: { backgroundColor: bg, borderColor: bc, color: a.text } }, o.text);
          })),
          checked && E('div', { className: 'space-y-2 pt-1' },
            E('p', { className: 'text-sm font-extrabold ' + (right ? 'text-emerald-700' : 'text-rose-600') }, right ? 'Đúng rồi! 🎉' : (q.typed ? 'Chưa đúng — đáp án: ' + ex.name : 'Chưa đúng')),
            E('div', { className: 'grid gap-2 grid-cols-1 sm:grid-cols-2' },
              field('Cấu trúc', ex.name), field('Ý nghĩa', ex.meaning), field('Cách kết hợp', ex.connection),
              field('✍️ Ví dụ', ex.example + (ex.translation ? '\n' + ex.translation : '')),
              field('Cách dùng / ngữ cảnh', ex.context), field('Điểm khác biệt', ex.difference), field('Lỗi thường gặp', ex.mistake)),
            E('div', { className: 'flex flex-wrap gap-2' },
              gr.bank[q.key] && gr.bank[q.key].source === 'notebook' && onSavePages && btn('✏️ Sửa nội dung', () => setView({ ...view, edit: true, draft: null }), false),
              btn(view.i + 1 < s.questions.length ? 'Câu tiếp theo →' : 'Xem kết quả', next, true)))));
    }

    /* ------------------------------------------------ Kết quả */
    if (view && view.type === 'result') {
      const sm = view.summary;
      const names = (keys) => keys.map((k) => gr.bank[k]).filter(Boolean);
      const listBox = (title, arr, empty) => E('div', { style: card, className: 'p-4 rounded-2xl border space-y-2' },
        E('p', { className: 'text-xs font-extrabold', style: { color: a.accent } }, title + ' (' + arr.length + ')'),
        arr.length ? E('div', { className: 'flex flex-wrap gap-2' }, arr.map((it) => E('button', { key: it.key, onClick: () => setView({ type: 'detail', key: it.key }), className: 'tap-fx px-3 py-1.5 rounded-xl text-xs font-bold', style: { backgroundColor: a.accentSoft, color: a.text } }, it.name))) : E('p', { className: 'text-xs opacity-70' }, empty));
      const retry = () => {
        const qs = G.retryQuestions(view.session.questions, view.answers);
        setView({ type: 'quiz', session: { ...view.session, mode: view.session.mode, questions: qs }, i: 0, answers: {}, picked: null });
      };
      return E('div', { className: 'max-w-3xl mx-auto space-y-4' },
        E('div', { style: card, className: 'p-6 rounded-3xl border space-y-3 text-center' },
          E('h3', { className: 'font-extrabold text-xl' }, sm.accuracy >= 80 ? 'Tuyệt vời! 🎉' : sm.accuracy >= 50 ? 'Khá tốt, cố thêm nhé 🌸' : 'Cùng ôn lại nào 💪'),
          E('div', { className: 'grid grid-cols-3 gap-2' },
            [['Tổng số câu', sm.total], ['Đúng', sm.correct], ['Sai', sm.wrong]].map(([l, v]) => E('div', { key: l, className: 'rounded-2xl px-2 py-3', style: { backgroundColor: a.accentSoft } }, E('p', { className: 'text-2xl font-extrabold' }, v), E('p', { className: 'text-[11px] font-bold opacity-80' }, l)))),
          E('p', { className: 'text-sm font-extrabold' }, 'Tỷ lệ chính xác: ' + sm.accuracy + '%'), bar(sm.accuracy)),
        listBox('Ngữ pháp đã nắm vững', names(sm.mastered), 'Chưa có cấu trúc nào đạt mức nắm vững, ôn thêm vài lần nhé.'),
        listBox('Ngữ pháp cần ôn lại', names(sm.needReview), 'Không có, bạn làm đúng hết! 🌟'),
        E('div', { className: 'flex flex-wrap gap-2' },
          sm.wrong > 0 && btn('Luyện lại ' + sm.wrong + ' câu sai', retry, true),
          btn('Làm bài mới', () => { setView(null); setTab('practice'); }, sm.wrong === 0),
          btn('Về tổng quan', () => { setView(null); setTab('overview'); }, false)));
    }

    /* ------------------------------------------------ Trang chính: 3 tab */
    const tabs = [['overview', 'Tổng quan'], ['bank', 'Kho ngữ pháp'], ['practice', 'Ôn tập']];
    const header = E('div', { className: 'space-y-3' },
      E('h2', { className: 'text-2xl font-extrabold' }, 'Grammar Review'),
      E('div', { className: 'flex flex-wrap gap-2' }, tabs.map(([id, t]) => E('button', { key: id, onClick: () => setTab(id), className: 'tap-fx px-4 py-2 rounded-xl text-xs font-extrabold', style: { backgroundColor: tab === id ? a.accent : a.accentSoft, color: tab === id ? '#fff' : a.text } }, t))),
      loadErr && E('p', { className: 'text-xs text-rose-600 font-bold' }, loadErr));

    const emptyBox = E('div', { style: card, className: 'p-8 rounded-3xl border text-center space-y-1' },
      E('p', { className: 'text-sm font-bold' }, loading ? 'Đang đồng bộ ngữ pháp…' : 'Chưa có ngữ pháp nào trong kho.'),
      !loading && E('p', { className: 'text-xs opacity-75' }, 'Hãy học và đánh dấu hoàn thành một bài ngữ pháp trong Lantern Lane, cấu trúc sẽ tự vào đây.'));

    let body;
    if (!items.length) body = emptyBox;
    else if (tab === 'overview') {
      const stat = (l, v) => E('div', { key: l, style: card, className: 'p-4 rounded-2xl border text-center' }, E('p', { className: 'text-2xl font-extrabold' }, v), E('p', { className: 'text-[11px] font-bold opacity-80' }, l));
      const weak = items.filter((it) => G.statusOf(gr.progress[it.key]) === 'review');
      const recent = gr.sessions.slice(-5).reverse();
      body = E('div', { className: 'space-y-4' },
        E('div', { className: 'grid grid-cols-2 sm:grid-cols-4 gap-3' }, stat('Đã học', ov.total), stat('Đã ôn tập', ov.reviewed), stat('Cần ôn lại', ov.needReview), stat('Nắm vững', ov.mastered)),
        E('div', { style: card, className: 'p-5 rounded-3xl border space-y-2' }, E('div', { className: 'flex justify-between text-xs font-extrabold' }, E('span', null, 'Tiến độ ghi nhớ'), E('span', null, ov.memoryPct + '%')), bar(ov.memoryPct), E('p', { className: 'text-[11px] opacity-75' }, 'Tính theo số cấu trúc đã nắm vững (đúng liên tiếp ≥ 3 lần, tỷ lệ đúng ≥ 80%).')),
        weak.length > 0 && E('div', { style: card, className: 'p-5 rounded-3xl border space-y-2' }, E('p', { className: 'text-sm font-extrabold' }, 'Cần ôn lại'), E('div', { className: 'flex flex-wrap gap-2' }, weak.map((it) => E('button', { key: it.key, onClick: () => setView({ type: 'detail', key: it.key }), className: 'tap-fx px-3 py-1.5 rounded-xl text-xs font-bold', style: { backgroundColor: a.accentSoft, color: a.text } }, it.name))), btn('Ôn các cấu trúc cần ôn lại', () => { setPick(weak.map((x) => x.key)); setScope('pick'); setMode('mixed'); setTab('practice'); }, true)),
        recent.length > 0 && E('div', { style: card, className: 'p-5 rounded-3xl border space-y-2' }, E('p', { className: 'text-sm font-extrabold' }, 'Lịch sử làm bài gần đây'), recent.map((s) => E('div', { key: s.id, className: 'flex justify-between text-xs gap-2' }, E('span', null, new Date(s.t).toLocaleString('vi-VN') + ' · ' + ((G.MODES[s.mode] || {}).label || s.mode)), E('span', { className: 'font-extrabold shrink-0' }, s.correct + '/' + s.total)))));
    } else if (tab === 'bank') {
      const fc = G.facetsOf(items);
      const list = G.filterItems(items, gr.progress, filters);
      const f = (k) => (v) => setFilters({ ...filters, [k]: v });
      body = E('div', { className: 'space-y-3' },
        E('input', { value: filters.q, onChange: (e) => f('q')(e.target.value), placeholder: 'Tìm theo tên hoặc ý nghĩa…', className: 'w-full px-4 py-2 rounded-xl border text-sm', style: { borderColor: a.border, backgroundColor: a.card, color: a.text } }),
        E('div', { className: 'grid grid-cols-2 sm:grid-cols-4 gap-2' },
          sel(filters.level, f('level'), [{ v: '', t: 'Mọi cấp độ' }, ...fc.levels.map((l) => ({ v: l, t: l.toUpperCase() }))], 'Cấp độ'),
          sel(filters.bookId, f('bookId'), [{ v: '', t: 'Mọi bài học' }, ...fc.books.map((b) => ({ v: b.id, t: b.title }))], 'Bài học'),
          sel(filters.chapter, f('chapter'), [{ v: '', t: 'Mọi nhóm' }, ...fc.chapters.map((c) => ({ v: c, t: c }))], 'Nhóm ngữ pháp'),
          sel(filters.status, f('status'), [{ v: '', t: 'Mọi trạng thái' }, ...Object.entries(G.STATUS_LABEL).map(([v, t]) => ({ v, t }))], 'Trạng thái')),
        E('p', { className: 'text-xs opacity-75' }, list.length + '/' + items.length + ' cấu trúc'),
        list.map((it) => E('button', { key: it.key, onClick: () => setView({ type: 'detail', key: it.key }), className: 'tap-fx w-full text-left rounded-2xl px-4 py-3 space-y-1', style: { backgroundColor: a.accentSoft, color: a.text } },
          E('div', { className: 'flex items-center justify-between gap-2' }, E('span', { className: 'font-extrabold text-sm' }, it.name), statusChip(it)),
          E('span', { className: 'block text-xs opacity-80' }, it.meaning))),
        list.length === 0 && E('p', { className: 'text-sm opacity-70' }, 'Không có cấu trúc phù hợp bộ lọc.'));
    } else {
      body = practiceUi();
    }

    /* ------------------------------------------------ Thiết lập ôn tập */
    // (khai báo bằng function để dùng được ở trên; state nằm ở các hook phía dưới)
    function practiceUi() {
      const fc = G.facetsOf(items);
      const chosen = scope === 'all' ? items : scope === 'level' ? items.filter((i) => i.level === scopeVal) : scope === 'book' ? items.filter((i) => i.bookId === scopeVal) : items.filter((i) => pick.includes(i.key));
      const finalItems = mode === 'single' ? chosen.slice(0, 1) : chosen;
      const toggle = (k) => setPick(mode === 'single' ? [k] : pick.includes(k) ? pick.filter((x) => x !== k) : [...pick, k]);
      const start = () => {
        const s = mode === 'single'
          ? G.buildSingleSession({ item: finalItems[0], pool: items, difficulty: diff })
          : G.buildSession({ items: finalItems, pool: items, progress: gr.progress, mode, count: Number(count), difficulty: diff });
        if (!s.questions.length) { setLoadErr('Chưa đủ dữ liệu để tạo câu hỏi cho phần đã chọn (mỗi câu cần ít nhất vài cấu trúc trong kho để làm phương án nhiễu).'); return; }
        setLoadErr('');
        setView({ type: 'quiz', session: s, i: 0, answers: {}, picked: null });
      };
      const modeBtn = (id) => E('button', { key: id, onClick: () => { setMode(id); if (id === 'single' && pick.length > 1) setPick(pick.slice(0, 1)); if (id === 'single' && scope !== 'pick') setScope('pick'); }, className: 'tap-fx px-3 py-2 rounded-xl text-xs font-extrabold', style: { backgroundColor: mode === id ? a.accent : a.accentSoft, color: mode === id ? '#fff' : a.text } }, G.MODES[id].label);
      const scopes = mode === 'single' ? [['pick', 'Chọn 1 cấu trúc']] : [['all', 'Tất cả'], ['level', 'Theo cấp độ'], ['book', 'Theo bài học'], ['pick', 'Tự chọn']];
      return E('div', { className: 'space-y-4' },
        E('div', { style: card, className: 'p-5 rounded-3xl border space-y-3' },
          E('p', { className: 'text-sm font-extrabold' }, '1. Chế độ ôn tập'),
          E('div', { className: 'flex flex-wrap gap-2' }, ['mixed', 'single', 'meaning', 'combo', 'sentence'].map(modeBtn)),
          mode === 'mixed' && E('p', { className: 'text-[11px] opacity-75' }, 'Câu hỏi trộn từ các cấu trúc đã chọn, không hiện tên cấu trúc trước câu hỏi.')),
        E('div', { style: card, className: 'p-5 rounded-3xl border space-y-3' },
          E('p', { className: 'text-sm font-extrabold' }, '2. Chọn ngữ pháp'),
          E('div', { className: 'flex flex-wrap gap-2' }, scopes.map(([id, t]) => E('button', { key: id, onClick: () => { setScope(id); setScopeVal(''); }, className: 'tap-fx px-3 py-2 rounded-xl text-xs font-extrabold', style: { backgroundColor: scope === id ? a.accent : a.accentSoft, color: scope === id ? '#fff' : a.text } }, t))),
          scope === 'level' && sel(scopeVal, setScopeVal, [{ v: '', t: 'Chọn cấp độ…' }, ...fc.levels.map((l) => ({ v: l, t: l.toUpperCase() }))], 'Cấp độ'),
          scope === 'book' && sel(scopeVal, setScopeVal, [{ v: '', t: 'Chọn bài học…' }, ...fc.books.map((b) => ({ v: b.id, t: b.title }))], 'Bài học'),
          scope === 'pick' && E('div', { className: 'space-y-2' },
            mode !== 'single' && E('div', { className: 'flex gap-2' }, btn('Chọn tất cả', () => setPick(items.map((i) => i.key)), false), btn('Bỏ chọn', () => setPick([]), false)),
            E('div', { className: 'max-h-64 overflow-y-auto space-y-1 rounded-2xl p-2 border', style: { borderColor: a.border } }, items.map((it) => E('label', { key: it.key, className: 'flex items-center gap-2 px-2 py-2 rounded-xl text-sm cursor-pointer', style: { backgroundColor: pick.includes(it.key) ? a.accentSoft : 'transparent' } },
              E('input', { type: mode === 'single' ? 'radio' : 'checkbox', checked: pick.includes(it.key), onChange: () => toggle(it.key) }),
              E('span', { className: 'font-bold min-w-0' }, it.name), E('span', { className: 'text-xs opacity-70 truncate' }, it.meaning))))),
          E('div', { className: 'rounded-2xl p-3 space-y-1', style: { backgroundColor: a.accentSoft } },
            E('p', { className: 'text-xs font-extrabold' }, 'Đã chọn ' + finalItems.length + ' cấu trúc'),
            finalItems.length ? E('p', { className: 'text-xs opacity-85' }, finalItems.slice(0, 30).map((i) => i.name).join(' · ') + (finalItems.length > 30 ? ' …' : '')) : E('p', { className: 'text-xs opacity-70' }, 'Chưa chọn cấu trúc nào.'))),
        mode !== 'single' && E('div', { style: card, className: 'p-5 rounded-3xl border space-y-3' },
          E('p', { className: 'text-sm font-extrabold' }, '3. Số câu và độ khó'),
          E('div', { className: 'flex flex-wrap items-center gap-2' },
            E('label', { className: 'text-xs font-bold' }, 'Số câu'),
            E('input', { type: 'number', min: 1, max: 100, value: count, onChange: (e) => setCount(e.target.value), className: 'w-20 px-3 py-2 rounded-xl border text-sm', style: { borderColor: a.border, backgroundColor: a.card, color: a.text } }),
            [10, 20, 30].map((n) => btn(String(n), () => setCount(n), false)),
            sel(diff, setDiff, Object.entries(G.DIFFICULTY).map(([v, d]) => ({ v, t: 'Độ khó: ' + d.label })), 'Độ khó'))),
        mode === 'single' && E('div', { className: 'flex items-center gap-2' }, E('span', { className: 'text-xs font-bold' }, 'Độ khó'), sel(diff, setDiff, Object.entries(G.DIFFICULTY).map(([v, d]) => ({ v, t: d.label })), 'Độ khó')),
        btn('Bắt đầu ôn tập ▶', start, true, { disabled: !finalItems.length }));
    }

    return E('div', { className: 'max-w-3xl mx-auto space-y-5' }, header, body);
  };
}
