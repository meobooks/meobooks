// Logic trò chơi Xây Câu: ghép câu ví dụ theo cụm từ để lát ván qua hẻm núi. Hàm thuần, không phụ thuộc React hay DOM.
// Mỗi cụm là một từ kèm các trợ từ đi sau nó, ví dụ: 私は | パンを | 食べます.

export const LIVES = 3;
// Số câu mỗi lượt; 0 nghĩa là tất cả câu còn lại
export const ROUND_SIZES = [5, 10, 20, 0];
// Lưu riêng cho Xây Câu, không dùng chung với Nối Từ / Bắn Từ
export const XC_PLAYED_KEY = 'xc_played';

// Trợ từ kết thúc một cụm. Trợ từ đứng liền nhau (には) chỉ cắt sau trợ từ cuối.
const PARTICLE_RE = /から|まで|より|は|が|を|に|で|と|も|へ|の|や/g;
// Dấu và khoảng trắng không hiển thị trên ván cầu
// Chữ Latin hoặc tiếng Việt có dấu: dấu hiệu phần dịch lẫn vào câu tiếng Nhật
const LATIN_RE = /[A-Za-zÀ-ỹĐđ]/;
const PUNCT_RE = /[\s、。，．,.!?！？「」『』（）()…・~〜"'“”‘’]/g;

// Phần gốc của động từ / tính từ đuôi い để nhận ra dạng chia trong câu (終わる → 終わ trong 終わった, 荒れる → 荒れ trong 荒れて).
// Chỉ áp dụng cho từ có chữ Hán và kết thúc bằng một kana đuôi động từ / tính từ; từ katakana hoặc danh từ không có phần gốc.
const KANJI_RE = /[\u4e00-\u9fff]/;
const stemOf = (w) => (KANJI_RE.test(w) && /[うくぐすつぬぶむるい]$/.test(w) ? w.slice(0, -1) : '');

// Một ô từ có thể ghi nhiều cách viết ngăn bằng dấu cách / ・ / ／ / dấu phẩy (vd "偏る　片寄る"): tách thành từng cách viết.
const variantsOf = (c) => String(c || '').split(/[\s\u3000・／/、,，;；]+/).map((x) => x.trim()).filter(Boolean);

// Từ được đánh dấu trong câu: thử nguyên văn kanji, từ gốc, cách đọc (cả ô, rồi từng cách viết); nếu không có thì thử phần gốc
// của kanji / từ gốc (dạng chia). Phần gốc một ký tự chỉ nhận khi đi liền một kana (okurigana) để tránh khớp nhầm vào từ ghép.
// Trả về chuỗi xuất hiện trong câu hoặc ''.
export const findTarget = (v, sentence) => {
  const s = String(sentence || '');
  const fields = [v.kanji, v.word, v.reading];
  for (const c of fields) {
    const t = String(c || '').trim();
    if (t && s.includes(t)) return t;
  }
  for (const c of fields) {
    for (const t of variantsOf(c)) if (s.includes(t)) return t;
  }
  const stems = [v.kanji, v.word].flatMap(variantsOf).map(stemOf).filter(Boolean).sort((a, b) => b.length - a.length);
  for (const t of stems) {
    if (t.length >= 2 ? s.includes(t) : new RegExp(t + '[ぁ-ん]').test(s)) return t;
  }
  return '';
};

// Cắt câu thành các cụm theo thứ tự. Trả về { chunks, targetIdx } hoặc null nếu câu không dùng được.
export const splitChunks = (sentence, target) => {
  const s = String(sentence || '').replace(/[。！？!?.]+$/u, '').trim();
  const t = String(target || '');
  if (!s || !t) return null;
  const i = s.indexOf(t);
  if (i < 0) return null;
  const j = i + t.length;

  const cuts = new Set([0, s.length, i]);
  const ms = [...s.matchAll(PARTICLE_RE)];
  ms.forEach((m, k) => {
    const end = m.index + m[0].length;
    const next = ms[k + 1];
    if (next && next.index === end) return;      // trợ từ liền nhau: cắt sau trợ từ cuối
    if (m[0] === 'で' && s[end] === 'す') return; // です không phải trợ từ
    cuts.add(end);
  });

  // Từ đánh dấu phải nằm trọn trong một cụm
  const sorted = [...cuts].filter((c) => !(c > i && c < j)).sort((a, b) => a - b);
  const chunks = [];
  for (let k = 0; k < sorted.length - 1; k++) {
    const start = sorted[k];
    const text = s.slice(start, sorted[k + 1]).replace(PUNCT_RE, '');
    if (text) chunks.push({ text, start });
  }
  const targetIdx = chunks.findIndex((c) => c.start === i);
  if (targetIdx < 0 || chunks.length < 2 || chunks.length > 8) return null;
  return { chunks: chunks.map((c) => c.text), targetIdx };
};

const shuffle = (arr, rng = Math.random) => {
  const a = [...arr];
  for (let c = a.length - 1; c > 0; c--) {
    const b = Math.floor(rng() * (c + 1));
    [a[c], a[b]] = [a[b], a[c]];
  }
  return a;
};

// Tách câu ví dụ của một từ thành phần tiếng Nhật và bản dịch. Bản dịch lấy từ example_vi; nếu trống thì lấy phần tiếng Việt
// nối liền sau câu tiếng Nhật trong example_jp (vd "問題は単純だった。(Vấn đề đơn giản.)"), bỏ dấu ngoặc bao quanh.
export const splitExample = (v) => {
  const raw = String((v && v.example_jp) || '').trim();
  const i = raw.search(LATIN_RE);
  const jp = (i < 0 ? raw : raw.slice(0, i)).replace(/[（(\s—–:：|-]+$/, '').trim();
  const embedded = i < 0 ? '' : raw.slice(i).replace(/[)）\s]+$/, '').trim();
  const own = String((v && v.example_vi) || '').trim();
  return { jp, vi: own || embedded, embedded: !own && !!embedded };
};

// Các câu dùng được từ kho từ vựng: có câu ví dụ, từ đánh dấu xuất hiện trong câu, cắt được thành nhiều cụm. Xáo trộn thứ tự.
export const buildItems = (vocab = [], rng = Math.random) => {
  const seen = new Set();
  const out = [];
  (vocab || []).forEach((v) => {
    // Một số câu ví dụ có bản dịch tiếng Việt nối liền phía sau: chỉ giữ phần tiếng Nhật trước chữ Latin đầu tiên
    const { jp: sentence, vi: viText } = splitExample(v);
    // Cần bản dịch tiếng Việt: đó là đề bài để người chơi tự dịch
    if (!sentence || !viText || seen.has(sentence)) return;
    const target = findTarget(v, sentence);
    const sp = target && splitChunks(sentence, target);
    if (!sp) return;
    seen.add(sentence);
    out.push({
      id: v.id ?? sentence,
      sentence,
      vi: viText,
      target,
      meaning: String(v.meaning || '').trim(),
      reading: String(v.reading || '').trim(),
      chunks: sp.chunks,
      targetIdx: sp.targetIdx,
    });
  });
  return shuffle(out, rng);
};

// Thứ tự hiển thị các cụm trên khay. Không bao giờ trùng thứ tự đúng (trừ khi chỉ có một cụm).
export const shuffleTiles = (n, rng = Math.random) => {
  const base = [...Array(n).keys()];
  if (n < 2) return base;
  let t = shuffle(base, rng);
  let guard = 0;
  while (t.every((x, k) => x === k) && guard++ < 20) t = shuffle(base, rng);
  return t;
};

// Chạm cụm k khi đã lát `placed` cụm: đúng nếu k là cụm kế tiếp.
export const judgeTap = (placed, k) => (k === placed ? 'ok' : 'wrong');

// Điểm một câu: 10 điểm, thêm 2 cho mỗi cụm, phạt 3 điểm mỗi lần chạm sai. Không âm.
export const sentenceScore = ({ n, wrong }) => Math.max(0, 10 + n * 2 - wrong * 3);

// XP nhận khi kết thúc: 1 mỗi 2 câu hoàn thành, từ 1 đến 10 (0 nếu chưa xong câu nào).
export const bridgeXp = (done) => (done > 0 ? Math.min(10, Math.max(1, Math.floor(done / 2))) : 0);

// Các câu đã chơi đúng (theo id từ vựng)
export const readXcPlayed = (get) => {
  try { const a = JSON.parse(get(XC_PLAYED_KEY, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; }
};
export const writeXcPlayed = (set, ids) => set(XC_PLAYED_KEY, JSON.stringify([...new Set(ids)]));

// Chế độ 'fresh' bỏ các câu đã chơi; 'all' giữ tất cả
export const pickMode = (items, playedIds, mode) =>
  mode === 'fresh' ? items.filter((x) => !playedIds.includes(x.id)) : items;

// Cắt một lượt: size 0 là lấy hết
export const takeRound = (items, size) => (size > 0 ? items.slice(0, size) : items);
