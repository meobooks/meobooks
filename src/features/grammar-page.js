// Trang ngữ pháp N2: logic thuần (không React, không DOM) để kiểm thử bằng node.
// Giao diện nằm ở src/ui/grammar-lesson.js; dữ liệu mẫu lấy từ roadmap_lessons, bài tập ở src/data/grammar-exercises-n2.js.

export const TABS = ['theory', 'practice'];

// Giữ chỉ số trong khoảng hợp lệ của danh sách mẫu
export const clampIndex = (i, len) => (len > 0 ? Math.min(Math.max(0, Math.trunc(Number(i) || 0)), len - 1) : 0);

// Bỏ khoảng trắng để so đáp án điền từ
export const normAnswer = (s) => String(s ?? '').replace(/\s/g, '');

// Khóa duy nhất cho một câu bài tập: "<chỉ số mẫu>-<chỉ số câu>"
export const exKey = (lessonIdx, k) => `${lessonIdx}-${k}`;

export function parseKey(key) {
  const [lessonIdx, k] = String(key).split('-').map(Number);
  return { lessonIdx, k };
}

export function getExercise(lessons, key) {
  const { lessonIdx, k } = parseKey(key);
  return lessons[lessonIdx]?.exercises?.[k] ?? null;
}

// Đáp án đúng dưới dạng chữ, để hiển thị khi trả lời sai
export function answerText(ex) {
  if (ex.type === 'mcq') return ex.options[ex.answer];
  if (ex.type === 'fill') return ex.answer;
  return ex.sentence;
}

export function checkChoice(ex, value) {
  return { ok: value === ex.answer, value };
}

// Trả null nếu chưa nhập gì (không chấm)
export function checkFill(ex, raw) {
  const value = String(raw ?? '').trim();
  if (!value) return null;
  const accept = ex.accept || [ex.answer];
  return { ok: accept.some((a) => normAnswer(a) === normAnswer(value)), value };
}

export function buildSentence(words, picked) {
  return picked.map((i) => words[i]).join('');
}

// Trả null nếu chưa xếp mảnh nào
export function checkOrder(ex, picked) {
  if (!picked.length) return null;
  const built = buildSentence(ex.words, picked);
  return { ok: built === ex.sentence, value: built };
}

// Các mảnh còn nằm trong khu vực chọn (theo chỉ số gốc)
export function poolOf(words, picked) {
  return words.map((_, i) => i).filter((i) => !picked.includes(i));
}

export function addPick(picked, i) {
  return picked.includes(i) ? picked : [...picked, i];
}

export function removePick(picked, i) {
  return picked.filter((x) => x !== i);
}

export function scoreOf(lessonIdx, exercises, done) {
  return {
    correct: exercises.filter((_, k) => done[exKey(lessonIdx, k)]?.ok).length,
    total: exercises.length,
  };
}

const without = (obj, key) => {
  const next = { ...obj };
  delete next[key];
  return next;
};

// Tách danh sách theo dòng (connection, mistake, similar có thể nhiều dòng)
export const splitLines = (s) => String(s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);

// Dòng trong bảng lessons (roadmap_lessons) -> mẫu hiển thị. Không đổi dữ liệu gốc.
// exercisesById: { [lessonId]: [...] } lấy từ src/data/grammar-n2.js; mẫu nào chưa có bài tập thì để rỗng.
export function lessonToItem(row, exercisesById = {}) {
  const f = row.fields || {};
  return {
    id: row.id,
    title: row.title,
    meaning: f.meaning || '',
    forms: splitLines(f.connection),
    examples: f.example ? [{ ja: f.example, vi: f.translation || '' }] : [],
    notes: {
      context: f.context || '',
      mistakes: splitLines(f.mistake),
      similar: splitLines(f.similar),
      diff: f.difference || '',
      tip: f.tip || '',
    },
    exercises: exercisesById[row.id] || [],
  };
}

// Mẫu ngữ pháp là bài có trường fields (bài từ vựng thì không có)
export const isGrammarLesson = (row) => !!(row && row.fields && row.fields.connection);

// Danh sách mẫu của một quyển, theo thứ tự sort
export function itemsForBook(rows, bookId, exercisesById = {}) {
  return rows
    .filter((r) => r.book_id === bookId && isGrammarLesson(r))
    .slice()
    .sort((a, b) => (a.sort || 0) - (b.sort || 0))
    .map((r) => lessonToItem(r, exercisesById));
}

// Trạng thái ban đầu, mở thẳng mẫu có id cho trước
export function initialStateFor(items, startId) {
  const found = items.findIndex((x) => x.id === startId);
  return { ...initialState(), idx: found >= 0 ? found : 0 };
}

export function initialState() {
  return { idx: 0, tab: 'theory', revealed: {}, drafts: {}, done: {}, order: {} };
}

// Mọi thay đổi trạng thái đi qua đây. lessons là mảng mẫu ngữ pháp.
export function reduce(state, action, lessons) {
  const key = action.key;
  switch (action.type) {
    case 'goto':
      return { ...state, idx: clampIndex(action.i, lessons.length), tab: 'theory' };
    case 'prev':
      return { ...state, idx: clampIndex(state.idx - 1, lessons.length) };
    case 'next':
      return { ...state, idx: clampIndex(state.idx + 1, lessons.length) };
    case 'tab':
      return TABS.includes(action.tab) ? { ...state, tab: action.tab } : state;
    case 'reveal':
      return { ...state, revealed: { ...state.revealed, [key]: !state.revealed[key] } };
    case 'choose': {
      const ex = getExercise(lessons, key);
      if (!ex || state.done[key]) return state;
      return { ...state, done: { ...state.done, [key]: checkChoice(ex, action.value) } };
    }
    case 'draft':
      if (state.done[key]) return state;
      return { ...state, drafts: { ...state.drafts, [key]: action.value } };
    case 'fill': {
      const ex = getExercise(lessons, key);
      if (!ex || state.done[key]) return state;
      const result = checkFill(ex, state.drafts[key]);
      if (!result) return state;
      return { ...state, done: { ...state.done, [key]: result } };
    }
    case 'pick': {
      if (state.done[key]) return state;
      return { ...state, order: { ...state.order, [key]: addPick(state.order[key] || [], action.value) } };
    }
    case 'unpick': {
      if (state.done[key]) return state;
      return { ...state, order: { ...state.order, [key]: removePick(state.order[key] || [], action.value) } };
    }
    case 'clearOrder':
      return { ...state, order: without(state.order, key) };
    case 'checkOrder': {
      const ex = getExercise(lessons, key);
      if (!ex || state.done[key]) return state;
      const result = checkOrder(ex, state.order[key] || []);
      if (!result) return state;
      return { ...state, done: { ...state.done, [key]: result } };
    }
    case 'retry':
      return { ...state, done: without(state.done, key), order: without(state.order, key), drafts: without(state.drafts, key) };
    default:
      return state;
  }
}
