// Grammar Review (Ôn tập ngữ pháp): logic thuần, không gọi React, mạng hay localStorage.
//
// Nguồn dữ liệu DUY NHẤT của ngữ pháp là bài học Lantern Lane (bảng roadmap_lessons, cột `fields`).
// Module này chỉ giữ một bản chụp (snapshot) các bài ngữ pháp ĐÃ HỌC để ôn lại khi ngoại tuyến, khóa theo id bài gốc
// nên không bao giờ trùng lặp, và được cập nhật lại mỗi khi bài gốc đổi.
// Mọi câu hỏi, đáp án và giải thích đều lấy từ các trường thật của bài; không có dữ liệu bịa.
//
// Trạng thái lưu trong prefs.grammarReview = { v, bank, progress, sessions } (đi cùng prefs nên tự lưu máy + tài khoản).

export const GR_VERSION = 1;
export const STATUS_LABEL = { new: 'Chưa ôn tập', learning: 'Đang ôn tập', mastered: 'Đã nắm vững', review: 'Cần ôn lại' };

const norm = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' ');
const str = (s) => String(s == null ? '' : s).trim();
const HISTORY_CAP = 30;
const SESSIONS_CAP = 50;

export const emptyState = () => ({ v: GR_VERSION, bank: {}, progress: {}, sessions: [] });

// Chuẩn hóa trạng thái đọc từ prefs (thiếu hoặc hỏng thì trả về trạng thái rỗng)
export const normalizeState = (gr) => {
  const g = gr && typeof gr === 'object' ? gr : {};
  return {
    v: GR_VERSION,
    bank: g.bank && typeof g.bank === 'object' ? g.bank : {},
    progress: g.progress && typeof g.progress === 'object' ? g.progress : {},
    sessions: Array.isArray(g.sessions) ? g.sessions : [],
  };
};

/* ---------------------------------------------------------------- Đồng bộ từ Lantern Lane */

// Bài học là bài ngữ pháp khi có `fields` (cùng điều kiện RmLesson dùng để vẽ thẻ ngữ pháp) và có tên + ý nghĩa/cách kết hợp.
export const isGrammarLesson = (l) => {
  if (!l || !l.id || !l.fields || typeof l.fields !== 'object') return false;
  return !!str(l.title) && !!(str(l.fields.meaning) || str(l.fields.connection));
};

export const keyOfLesson = (lessonId) => 'rm:' + lessonId;

const CONTENT_KEYS = ['meaning', 'connection', 'example', 'translation', 'context', 'mistake', 'similar', 'difference', 'tip'];

// Dựng một mục ngữ pháp từ bài học + sách chứa nó
export const itemFromLesson = (lesson, book) => {
  const f = lesson.fields || {};
  const it = {
    key: keyOfLesson(lesson.id),
    lessonId: lesson.id,
    bookId: lesson.book_id || (book && book.id) || '',
    bookTitle: str(book && book.title),
    level: str(book && book.level),
    lang: str((book && book.lang) || 'ja') || 'ja',
    chapter: str(lesson.note),
    sort: Number(lesson.sort) || 0,
    name: str(lesson.title),
  };
  CONTENT_KEYS.forEach((k) => { it[k] = str(f[k]); });
  return it;
};

// Chữ ký nội dung: đổi khi bài gốc được sửa
const sigOf = (it) => JSON.stringify([it.name, it.level, it.bookTitle, it.chapter, ...CONTENT_KEYS.map((k) => it[k])]);
// Hai bài có cùng tên + nghĩa + cách kết hợp được coi là một ngữ pháp (trùng nội dung)
const dupKeyOf = (it) => [norm(it.name), norm(it.meaning), norm(it.connection)].join('|');

// Đồng bộ ngân hàng ngữ pháp với danh sách bài học đang có.
// - Chỉ nhận bài ngữ pháp ĐÃ HỌC (done[lesson.id]).
// - Khóa theo id bài gốc: thêm mới nếu chưa có, cập nhật nếu nội dung bài gốc đổi, không bao giờ nhân đôi.
// - Bài khác id nhưng nội dung giống hệt một mục đã có được gộp vào `alsoIn` của mục đó, không tạo mục mới.
// - Mục mà bài gốc không còn trong danh sách bị đánh dấu sourceMissing (vẫn giữ để ôn), có lại thì bỏ dấu.
// Trả về { bank, added, updated, changed }. Không đổi gì thì `bank` là chính đối tượng đầu vào.
export const syncBank = (bank, lessons, books, done, now = Date.now()) => {
  const cur = bank || {};
  const next = { ...cur };
  const bookById = new Map((books || []).map((b) => [b.id, b]));
  const ts = new Date(now).toISOString();
  let added = 0;
  let updated = 0;
  let changed = false;

  const dupIndex = new Map();
  Object.values(next).forEach((it) => dupIndex.set(dupKeyOf(it), it.key));
  const aliasOf = new Map();
  Object.values(next).forEach((it) => (it.alsoIn || []).forEach((id) => aliasOf.set(id, it.key)));

  const ordered = [...(lessons || [])].sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0));
  const liveIds = new Set();
  ordered.forEach((l) => {
    if (!l || !l.id) return;
    liveIds.add(l.id);
    if (!done || !done[l.id] || !isGrammarLesson(l)) return;
    const it = itemFromLesson(l, bookById.get(l.book_id));
    const old = next[it.key];
    if (old) {
      if (sigOf(old) !== sigOf(it) || old.sourceMissing) {
        const merged = { ...old, ...it, addedAt: old.addedAt, updatedAt: ts };
        if (old.alsoIn) merged.alsoIn = old.alsoIn;
        next[it.key] = merged;
        dupIndex.set(dupKeyOf(merged), it.key);
        updated++;
        changed = true;
      }
      return;
    }
    if (aliasOf.has(l.id)) return;
    const dupKey = dupKeyOf(it);
    const twin = dupIndex.get(dupKey);
    if (twin && next[twin]) {
      const t = next[twin];
      if (!(t.alsoIn || []).includes(l.id)) {
        next[twin] = { ...t, alsoIn: [...(t.alsoIn || []), l.id], updatedAt: ts };
        aliasOf.set(l.id, twin);
        changed = true;
      }
      return;
    }
    next[it.key] = { ...it, addedAt: ts, updatedAt: ts };
    dupIndex.set(dupKey, it.key);
    added++;
    changed = true;
  });

  // Chỉ đánh dấu "mất nguồn" khi đã nhận được danh sách bài (không đánh dấu khi tải lỗi, danh sách rỗng)
  if ((lessons || []).length) {
    Object.values(next).forEach((it) => {
      if (it.source === 'notebook') return; // mục từ sổ tay do syncNotebookGrammar quản lý
      const gone = !liveIds.has(it.lessonId);
      if (gone !== !!it.sourceMissing) {
        next[it.key] = { ...it, sourceMissing: gone };
        changed = true;
      }
    });
  }
  return { bank: changed ? next : cur, added, updated, changed };
};

/* ---------------------------------------------------------------- Ngữ pháp ghi trong sổ tay */

// Tìm lại trang và id thẻ từ khóa mục sổ tay ("nb:<pageId>:<entryId>")
export const notebookRefOf = (it) => {
  const rest = String((it && it.key) || '').slice(3);
  const i = rest.lastIndexOf(':');
  return i < 0 ? null : { pageId: rest.slice(0, i), entryId: rest.slice(i + 1) };
};

// Trả về danh sách trang mới với thẻ (pageId, entryId) được gộp thêm `patch`; không sửa đối tượng cũ
export const updateNotebookEntry = (pages, pageId, entryId, patch) =>
  (pages || []).map((p) => (p.id !== pageId ? p : { ...p, grammarList: (p.grammarList || []).map((g) => (g.id === entryId ? { ...g, ...patch } : g)) }));

// Một mục ngữ pháp trên thẻ trong trang sổ tay thành một mục ôn tập (khóa theo id trang + id mục)
export const itemFromNotebook = (page, g) => ({
  key: 'nb:' + page.id + ':' + g.id,
  source: 'notebook',
  pageId: page.id,
  lessonId: null,
  bookId: '',
  bookTitle: str(page.title),
  level: '',
  lang: 'ja',
  chapter: '',
  sort: 0,
  name: str(g.structure),
  meaning: str(g.meaning),
  connection: str(g.connection),
  example: str(g.example),
  translation: str(g.translation),
  context: str(g.context),
  mistake: str(g.commonMistake),
  similar: str(g.similar),
  difference: str(g.difference),
  tip: str(g.memoryTip),
});

// Đồng bộ ngữ pháp từ các trang sổ tay vào kho: thêm mục mới, cập nhật khi nội dung đổi, xóa mục khi thẻ bị xóa khỏi sổ.
// Không làm gì khi `pages` không phải danh sách (chưa tải xong), để tránh xóa nhầm.
export const syncNotebookGrammar = (bank, pages, now = Date.now()) => {
  const cur = bank || {};
  if (!Array.isArray(pages)) return { bank: cur, added: 0, updated: 0, changed: false };
  const next = { ...cur };
  const ts = new Date(now).toISOString();
  let added = 0;
  let updated = 0;
  let changed = false;
  const live = new Set();
  pages.forEach((p) => {
    if (!p || !p.id || !Array.isArray(p.grammarList)) return;
    p.grammarList.forEach((g) => {
      if (!g || !g.id || !str(g.structure)) return;
      const it = itemFromNotebook(p, g);
      live.add(it.key);
      const old = next[it.key];
      if (!old) {
        next[it.key] = { ...it, addedAt: ts, updatedAt: ts };
        added++;
        changed = true;
      } else if (sigOf(old) !== sigOf(it)) {
        next[it.key] = { ...old, ...it, addedAt: old.addedAt, updatedAt: ts };
        updated++;
        changed = true;
      }
    });
  });
  Object.values(cur).forEach((it) => {
    if (it.source === 'notebook' && !live.has(it.key)) {
      delete next[it.key];
      changed = true;
    }
  });
  return { bank: changed ? next : cur, added, updated, changed };
};

/* ---------------------------------------------------------------- Trạng thái ghi nhớ */

export const emptyProgress = () => ({ seen: 0, ok: 0, bad: 0, streak: 0, lastOk: null, last: null, history: [], updatedAt: null });

// Trạng thái ghi nhớ của một cấu trúc:
// - new: chưa làm câu nào
// - mastered: đã trả lời >= 4 câu, đúng liên tiếp >= 3 và tỷ lệ đúng >= 80%
// - review (cần ôn lại): câu gần nhất sai, hoặc tỷ lệ đúng < 50% sau >= 3 câu
// - learning: còn lại
export const statusOf = (p) => {
  if (!p || !p.seen) return 'new';
  const rate = p.ok / p.seen;
  if (p.seen >= 4 && p.streak >= 3 && rate >= 0.8) return 'mastered';
  if (p.lastOk === false || (p.seen >= 3 && rate < 0.5)) return 'review';
  return 'learning';
};

// Ghi kết quả một lượt làm bài vào tiến độ. results: [{ key, ok, mode }]
export const recordResults = (progress, results, now = Date.now()) => {
  const out = { ...(progress || {}) };
  const t = new Date(now).toISOString();
  results.forEach((r) => {
    const p = { ...emptyProgress(), ...(out[r.key] || {}) };
    p.seen += 1;
    if (r.ok) { p.ok += 1; p.streak += 1; } else { p.bad += 1; p.streak = 0; }
    p.lastOk = !!r.ok;
    p.last = t;
    p.updatedAt = t;
    p.history = [...(p.history || []), { t, ok: !!r.ok, mode: r.mode || '' }].slice(-HISTORY_CAP);
    out[r.key] = p;
  });
  return out;
};

// Tỷ trọng khi chọn câu hỏi: chưa ôn và hay sai thì cao hơn, đã vững thì thấp hơn
export const weightOf = (p) => {
  if (!p || !p.seen) return 2;
  const badRate = p.bad / p.seen;
  let w = 1 + 3 * badRate + (p.lastOk === false ? 2 : 0);
  if (statusOf(p) === 'mastered') w -= 0.5;
  return Math.max(0.3, w);
};

export const overview = (bank, progress) => {
  const items = Object.values(bank || {});
  const c = { total: items.length, new: 0, learning: 0, mastered: 0, review: 0 };
  items.forEach((it) => { c[statusOf((progress || {})[it.key])]++; });
  const reviewed = c.total - c.new;
  return { ...c, reviewed, needReview: c.review, memoryPct: c.total ? Math.round((c.mastered * 100) / c.total) : 0 };
};

/* ---------------------------------------------------------------- Kho ngữ pháp: lọc, nhóm */

export const sortedItems = (bank) =>
  Object.values(bank || {}).sort((a, b) =>
    (a.level || '').localeCompare(b.level || '') ||
    (a.bookTitle || '').localeCompare(b.bookTitle || '') ||
    (a.chapter || '').localeCompare(b.chapter || '') ||
    (a.sort || 0) - (b.sort || 0));

export const filterItems = (items, progress, f = {}) => {
  const q = norm(f.q);
  return (items || []).filter((it) => {
    if (f.level && it.level !== f.level) return false;
    if (f.bookId && it.bookId !== f.bookId) return false;
    if (f.chapter && it.chapter !== f.chapter) return false;
    if (f.status && statusOf((progress || {})[it.key]) !== f.status) return false;
    if (q && !(norm(it.name).includes(q) || norm(it.meaning).includes(q))) return false;
    return true;
  });
};

// Các giá trị để đổ vào ô lọc (cấp độ, bài học = sách, nhóm = chương)
export const facetsOf = (items) => {
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  const books = new Map();
  (items || []).forEach((it) => { if (it.bookId && !books.has(it.bookId)) books.set(it.bookId, { id: it.bookId, title: it.bookTitle || it.bookId, level: it.level }); });
  return {
    levels: uniq((items || []).map((i) => i.level)).sort(),
    books: [...books.values()],
    chapters: uniq((items || []).map((i) => i.chapter)),
  };
};

/* ---------------------------------------------------------------- Câu hỏi */

export const shuffle = (arr, rng = Math.random) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Phần "lõi" của tên cấu trúc để đục chỗ trống trong câu: bỏ ký hiệu 〜/~/…, tách các biến thể (／ / ・ 、), bỏ ngoặc.
export const stemsOf = (name) =>
  str(name)
    .replace(/[（(][^）)]*[）)]/g, '')
    .split(/[／/・、,，\r\n]+|\s+hoặc\s+/)
    .map((s) => s.replace(/[〜～~…・\s]/g, '').trim())
    .filter((s) => s.length >= 1)
    .sort((a, b) => b.length - a.length);

const blankStem = (it) => stemsOf(it.name).find((s) => it.example.includes(s)) || null;

// Mỗi loại câu hỏi: hideName = không nêu tên cấu trúc trong đề (dùng cho Mixed Grammar / nhận diện)
export const KINDS = {
  nameByMeaning: { hideName: true, label: 'Nghĩa → cấu trúc' },
  nameByCombo: { hideName: true, label: 'Cách kết hợp → cấu trúc' },
  meaning: { hideName: false, label: 'Chọn nghĩa đúng' },
  combo: { hideName: false, label: 'Chọn cách kết hợp đúng' },
  comboByMeaning: { hideName: true, label: 'Nghĩa → cách kết hợp' },
  recognize: { hideName: true, label: 'Nhận diện cấu trúc qua câu' },
  recognizeMeaning: { hideName: true, label: 'Nghĩa của cấu trúc trong câu' },
  recognizeCombo: { hideName: true, label: 'Cách kết hợp của cấu trúc trong câu' },
  fill: { hideName: true, label: 'Điền cấu trúc vào chỗ trống' },
  distinguish: { hideName: false, label: 'Phân biệt với cấu trúc gần nghĩa' },
  typeName: { hideName: true, label: 'Gõ cấu trúc theo nghĩa' },
};

export const MODES = {
  single: { label: 'Ôn từng ngữ pháp', kinds: ['nameByMeaning', 'meaning', 'combo', 'recognize', 'fill', 'distinguish', 'typeName'] },
  mixed: { label: 'Ôn trộn ngữ pháp', kinds: ['nameByMeaning', 'nameByCombo', 'comboByMeaning', 'recognize', 'recognizeMeaning', 'recognizeCombo', 'fill'] },
  meaning: { label: 'Ôn ý nghĩa', kinds: ['meaning', 'nameByMeaning', 'recognizeMeaning', 'typeName'] },
  combo: { label: 'Ôn cách kết hợp', kinds: ['combo', 'comboByMeaning', 'nameByCombo', 'recognizeCombo', 'fill'] },
  sentence: { label: 'Nhận diện qua câu', kinds: ['recognize', 'recognizeMeaning', 'recognizeCombo', 'fill'] },
};
export const DIFFICULTY = { easy: { label: 'Dễ', options: 3 }, normal: { label: 'Vừa', options: 4 }, hard: { label: 'Khó', options: 4 } };

// Câu hỏi của mỗi loại cần những trường nào của mục
const NEEDS = {
  nameByMeaning: (it) => it.meaning,
  nameByCombo: (it) => it.connection,
  meaning: (it) => it.meaning,
  combo: (it) => it.connection,
  comboByMeaning: (it) => it.meaning && it.connection,
  recognize: (it) => it.example,
  recognizeMeaning: (it) => it.example && it.meaning,
  recognizeCombo: (it) => it.example && it.connection,
  fill: (it) => it.example && blankStem(it),
  distinguish: (it) => it.difference,
  typeName: (it) => it.meaning && stemsOf(it.name).length,
};

// Chuẩn hóa đáp án gõ: bỏ phần trong ngoặc, ký hiệu 〜/~/…/・/／, dấu cách và dấu câu; không phân biệt hoa thường.
// Chỉ so phần ngữ pháp cốt lõi, nên "〜おかげで", "おかげで" và "お かげで" đều được coi là đúng.
export const normTyped = (s) =>
  str(s)
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[〜～~…・／/、,，\s「」『』"'。.!！?？]/g, '')
    .toLowerCase();

// Các dạng đúng của mục để so với câu gõ (đã chuẩn hóa)
export const acceptedForms = (item) =>
  [...new Set([...stemsOf(item.name), str(item.name)].map(normTyped).filter(Boolean))];

// Kiểm tra câu gõ của người học với đáp án của câu hỏi gõ
export const typedMatches = (q, typed) => {
  const v = normTyped(typed);
  return !!v && (q.accepted || []).includes(v);
};

const explainOf = (item) => ({
  name: item.name,
  meaning: item.meaning,
  connection: item.connection,
  example: item.example,
  translation: item.translation,
  context: item.context,
  similar: item.similar,
  difference: item.difference,
  mistake: item.mistake,
  tip: item.tip,
});

// Chọn các phương án gây nhiễu từ dữ liệu thật của những cấu trúc KHÁC.
// textOf(it): văn bản phương án; ok(it): loại bỏ mục không hợp lệ. Mức khó "hard" ưu tiên cùng sách/chương (dễ nhầm hơn).
const pickDistractors = (target, pool, textOf, count, difficulty, rng, ok = () => true) => {
  const seen = new Set([norm(textOf(target))]);
  const cands = [];
  shuffle(pool, rng).forEach((it) => {
    if (it.key === target.key || !ok(it)) return;
    const t = textOf(it);
    if (!str(t) || seen.has(norm(t))) return;
    seen.add(norm(t));
    cands.push(it);
  });
  if (difficulty === 'hard') {
    const near = (it) => (it.bookId === target.bookId ? 1 : 0) + (it.chapter && it.chapter === target.chapter ? 2 : 0);
    cands.sort((a, b) => near(b) - near(a));
  }
  return cands.slice(0, count).map(textOf);
};

const SENT_LABEL = '＿＿＿';

// Dựng một câu hỏi trắc nghiệm. Trả về null nếu mục thiếu dữ liệu hoặc không đủ phương án nhiễu (không bịa phương án).
export const buildQuestion = (item, kind, pool, difficulty = 'normal', rng = Math.random) => {
  if (!KINDS[kind] || !NEEDS[kind](item)) return null;
  // Câu "Phân biệt" cần điểm khác biệt riêng của mục; nếu trùng với mục khác (dữ liệu nhập nhầm) thì bỏ qua
  if (kind === 'distinguish' && (pool || []).some((o) => o.key !== item.key && o.difference && norm(o.difference) === norm(item.difference))) return null;
  // Gõ cấu trúc theo nghĩa: không có phương án, người học tự gõ; chỉ cần phần ngữ pháp cốt lõi đúng
  if (kind === 'typeName') {
    const accepted = acceptedForms(item);
    if (!accepted.length) return null;
    return { key: item.key, lessonId: item.lessonId, kind, hideName: true, prompt: item.meaning, sub: '', hint: '', typed: true, accepted, options: [], answer: null, explain: explainOf(item) };
  }
  const nOpt = (DIFFICULTY[difficulty] || DIFFICULTY.normal).options;
  const others = nOpt - 1;
  const stemInExample = (it) => stemsOf(it.name).some((s) => item.example.includes(s));
  let prompt = '';
  let sub = '';
  let hint = '';
  let correct = '';
  let wrong = [];

  if (kind === 'nameByMeaning') {
    prompt = 'Cấu trúc nào có ý nghĩa dưới đây?';
    sub = item.meaning;
    correct = item.name;
    wrong = pickDistractors(item, pool, (i) => i.name, others, difficulty, rng);
  } else if (kind === 'nameByCombo') {
    prompt = 'Cấu trúc nào có cách kết hợp dưới đây?';
    sub = item.connection;
    correct = item.name;
    wrong = pickDistractors(item, pool, (i) => i.name, others, difficulty, rng, (i) => norm(i.connection) !== norm(item.connection));
  } else if (kind === 'meaning') {
    prompt = 'Ý nghĩa của cấu trúc này là gì?';
    sub = item.name;
    correct = item.meaning;
    wrong = pickDistractors(item, pool, (i) => i.meaning, others, difficulty, rng);
  } else if (kind === 'combo') {
    prompt = 'Cách kết hợp đúng của cấu trúc này là gì?';
    sub = item.name;
    correct = item.connection;
    wrong = pickDistractors(item, pool, (i) => i.connection, others, difficulty, rng);
  } else if (kind === 'comboByMeaning') {
    prompt = 'Cấu trúc có ý nghĩa dưới đây kết hợp theo cách nào?';
    sub = item.meaning;
    correct = item.connection;
    wrong = pickDistractors(item, pool, (i) => i.connection, others, difficulty, rng);
  } else if (kind === 'recognize') {
    prompt = 'Câu này sử dụng cấu trúc ngữ pháp nào?';
    sub = item.example;
    hint = difficulty === 'easy' ? item.translation : '';
    correct = item.name;
    wrong = pickDistractors(item, pool, (i) => i.name, others, difficulty, rng, (i) => !stemInExample(i));
  } else if (kind === 'recognizeMeaning') {
    prompt = 'Cấu trúc ngữ pháp trong câu này mang ý nghĩa gì?';
    sub = item.example;
    hint = difficulty === 'easy' ? item.translation : '';
    correct = item.meaning;
    wrong = pickDistractors(item, pool, (i) => i.meaning, others, difficulty, rng);
  } else if (kind === 'recognizeCombo') {
    prompt = 'Cấu trúc trong câu này kết hợp theo cách nào?';
    sub = item.example;
    hint = difficulty === 'easy' ? item.translation : '';
    correct = item.connection;
    wrong = pickDistractors(item, pool, (i) => i.connection, others, difficulty, rng);
  } else if (kind === 'fill') {
    const stem = blankStem(item);
    prompt = 'Chọn cấu trúc điền vào chỗ trống:';
    sub = item.example.replace(stem, SENT_LABEL);
    hint = difficulty === 'easy' ? item.translation : '';
    correct = stem;
    const used = new Set([stem]);
    const pool2 = [];
    shuffle(pool, rng).forEach((it) => {
      if (it.key === item.key) return;
      stemsOf(it.name).forEach((s) => {
        if (!used.has(s) && !item.example.includes(s)) { used.add(s); pool2.push(s); }
      });
    });
    wrong = pool2.slice(0, others);
  } else if (kind === 'distinguish') {
    prompt = 'Điểm khác biệt nào đúng với cấu trúc này?';
    sub = item.name + (item.similar ? '  (gần nghĩa: ' + item.similar + ')' : '');
    correct = item.difference;
    wrong = pickDistractors(item, pool, (i) => i.difference, others, difficulty, rng);
  }

  if (wrong.length < 1 || wrong.length < Math.min(others, 2)) return null;
  const texts = shuffle([correct, ...wrong], rng);
  const options = texts.map((text, i) => ({ id: 'o' + i, text }));
  return {
    key: item.key,
    lessonId: item.lessonId,
    kind,
    hideName: KINDS[kind].hideName,
    prompt,
    sub,
    hint,
    options,
    answer: options.find((o) => o.text === correct).id,
    // Giải thích lấy nguyên từ bài gốc
    explain: {
      name: item.name,
      meaning: item.meaning,
      connection: item.connection,
      example: item.example,
      translation: item.translation,
      context: item.context,
      similar: item.similar,
      difference: item.difference,
      mistake: item.mistake,
      tip: item.tip,
    },
  };
};

// Các loại câu hỏi có thể dựng cho một mục theo chế độ (đủ dữ liệu và đủ phương án nhiễu)
export const kindsFor = (item, mode, pool, difficulty = 'normal') => {
  const allowed = (MODES[mode] || MODES.mixed).kinds;
  return allowed.filter((k) => buildQuestion(item, k, pool, difficulty, () => 0.5));
};

// Chọn n mục không lặp, có trọng số (sai nhiều / chưa ôn xuất hiện sớm hơn)
const weightedPick = (items, progress, n, rng) => {
  const left = [...items];
  const out = [];
  while (out.length < n && left.length) {
    const ws = left.map((it) => weightOf(progress[it.key]));
    let r = rng() * ws.reduce((a, b) => a + b, 0);
    let idx = 0;
    for (; idx < ws.length - 1; idx++) { r -= ws[idx]; if (r <= 0) break; }
    out.push(left.splice(idx, 1)[0]);
  }
  return out;
};

// Dựng một phiên ôn tập.
// opts: { items (các mục được chọn), pool (toàn bộ ngân hàng, để lấy phương án nhiễu), progress, mode, count, difficulty, rng }
// Mỗi mục xuất hiện ít nhất một lần nếu count >= số mục; phần còn lại ưu tiên mục hay sai. Thứ tự đã trộn.
export const buildSession = ({ items, pool, progress = {}, mode = 'mixed', count = 10, difficulty = 'normal', rng = Math.random }) => {
  const sel = items || [];
  const all = pool && pool.length ? pool : sel;
  const target = Math.max(1, Math.min(Number(count) || 10, 200));
  const kindMap = new Map(sel.map((it) => [it.key, kindsFor(it, mode, all, difficulty)]));
  const usable = sel.filter((it) => kindMap.get(it.key).length);
  const skipped = sel.filter((it) => !kindMap.get(it.key).length).map((it) => it.key);
  const usedKinds = new Map();
  const questions = [];
  let guard = 0;
  while (questions.length < target && usable.length && guard++ < target * 6) {
    const round = weightedPick(usable, progress, Math.min(target - questions.length, usable.length), rng);
    let madeInRound = 0;
    round.forEach((it) => {
      if (questions.length >= target) return;
      const ks = kindMap.get(it.key);
      const used = usedKinds.get(it.key) || [];
      const fresh = ks.filter((k) => !used.includes(k));
      const k = shuffle(fresh.length ? fresh : ks, rng)[0];
      const q = buildQuestion(it, k, all, difficulty, rng);
      if (!q) return;
      usedKinds.set(it.key, [...used, k]);
      questions.push(q);
      madeInRound++;
    });
    if (!madeInRound) break;
  }
  const finalQs = shuffle(questions, rng).map((q, i) => ({ ...q, id: 'q' + (i + 1) }));
  return { mode, difficulty, questions: finalQs, skipped };
};

// Ôn chuyên sâu một ngữ pháp: mỗi loại câu hỏi có thể dựng được một câu
export const buildSingleSession = ({ item, pool, difficulty = 'normal', rng = Math.random }) => {
  const kinds = kindsFor(item, 'single', pool && pool.length ? pool : [item], difficulty);
  const qs = kinds.map((k) => buildQuestion(item, k, pool, difficulty, rng)).filter(Boolean);
  return { mode: 'single', difficulty, questions: shuffle(qs, rng).map((q, i) => ({ ...q, id: 'q' + (i + 1) })), skipped: qs.length ? [] : [item.key] };
};

/* ---------------------------------------------------------------- Chấm điểm */

export const isCorrect = (q, picked) => (q.typed ? typedMatches(q, picked) : picked === q.answer);

// Tổng kết sau khi làm xong. answers: { [questionId]: optionId }
export const summarize = (questions, answers, progressAfter = {}) => {
  const results = questions.map((q) => ({ key: q.key, ok: isCorrect(q, answers[q.id]), mode: q.kind, id: q.id }));
  const correct = results.filter((r) => r.ok).length;
  const keys = [...new Set(results.map((r) => r.key))];
  const lastOkBy = {};
  results.forEach((r) => { lastOkBy[r.key] = lastOkBy[r.key] === undefined ? r.ok : lastOkBy[r.key] && r.ok; });
  return {
    total: questions.length,
    correct,
    wrong: questions.length - correct,
    accuracy: questions.length ? Math.round((correct * 100) / questions.length) : 0,
    results,
    mastered: keys.filter((k) => statusOf(progressAfter[k]) === 'mastered'),
    needReview: keys.filter((k) => statusOf(progressAfter[k]) === 'review' || lastOkBy[k] === false),
    wrongIds: results.filter((r) => !r.ok).map((r) => r.id),
  };
};

// Các câu sai để luyện lại (đảo lại thứ tự phương án để không nhớ vị trí)
export const retryQuestions = (questions, answers, rng = Math.random) =>
  questions
    .filter((q) => !isCorrect(q, answers[q.id]))
    .map((q, i) => ({ ...q, id: 'r' + (i + 1), options: shuffle(q.options, rng) }));

export const sessionRecord = (session, summary, now = Date.now()) => ({
  id: 's' + now,
  t: new Date(now).toISOString(),
  mode: session.mode,
  difficulty: session.difficulty,
  total: summary.total,
  correct: summary.correct,
  keys: [...new Set(session.questions.map((q) => q.key))],
});

// Hoàn tất một phiên: ghi tiến độ và lịch sử, trả về trạng thái mới (không sửa trạng thái cũ)
export const finishSession = (state, session, answers, now = Date.now()) => {
  const base = normalizeState(state);
  const draft = summarize(session.questions, answers, base.progress);
  const progress = recordResults(base.progress, draft.results, now);
  const summary = summarize(session.questions, answers, progress);
  return {
    state: { ...base, progress, sessions: [...base.sessions, sessionRecord(session, summary, now)].slice(-SESSIONS_CAP) },
    summary,
  };
};

/* ---------------------------------------------------------------- Hợp nhất giữa máy và tài khoản */

const newerTs = (a, b) => ((Date.parse(a || '') || 0) >= (Date.parse(b || '') || 0) ? a : b);

// Hợp nhất hai bản grammarReview (dùng trong mergeData): không mất mục nào, số liệu lấy giá trị lớn hơn, lịch sử gộp theo thời điểm.
export const mergeGrammarReview = (x, y) => {
  if (!x && !y) return undefined;
  const a = normalizeState(x);
  const b = normalizeState(y);
  const bank = { ...b.bank };
  Object.entries(a.bank).forEach(([k, it]) => {
    const o = bank[k];
    bank[k] = !o || (Date.parse(it.updatedAt || '') || 0) >= (Date.parse(o.updatedAt || '') || 0) ? it : o;
  });
  const progress = { ...b.progress };
  Object.entries(a.progress).forEach(([k, p]) => {
    const o = progress[k];
    if (!o) { progress[k] = p; return; }
    const hist = new Map();
    [...(o.history || []), ...(p.history || [])].forEach((h) => hist.set(h.t + '|' + h.mode, h));
    const history = [...hist.values()].sort((m, n) => (m.t < n.t ? -1 : 1)).slice(-HISTORY_CAP);
    const newer = newerTs(p.updatedAt, o.updatedAt) === p.updatedAt ? p : o;
    progress[k] = {
      ...newer,
      seen: Math.max(p.seen || 0, o.seen || 0),
      ok: Math.max(p.ok || 0, o.ok || 0),
      bad: Math.max(p.bad || 0, o.bad || 0),
      history,
    };
  });
  const sess = new Map();
  [...b.sessions, ...a.sessions].forEach((s) => sess.set(s.id, s));
  const sessions = [...sess.values()].sort((m, n) => (m.t < n.t ? -1 : 1)).slice(-SESSIONS_CAP);
  return { v: GR_VERSION, bank, progress, sessions };
};
