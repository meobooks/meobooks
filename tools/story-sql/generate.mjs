#!/usr/bin/env node
// Sinh file SQL nhập một bộ truyện (1 series + nhiều chương) vào Supabase từ bản thảo JSON.
// Mọi dữ liệu mới là 'draft'. Không ON CONFLICT, không ghi đè. Toàn bộ chạy trong một transaction.
//
// Dùng:  node tools/story-sql/generate.mjs <ban-thao.json> [--out <file.sql>] [--ids <ids.txt>] [--dry-run]
//   --ids      file danh sách id roadmap_lessons (mỗi dòng một id) để kiểm tra Grammar ID ngay trên máy
//   --dry-run  kết thúc bằng ROLLBACK thay vì COMMIT (dùng để thử)
//
// Mode trong bản thảo: "new_series" (mặc định, tạo series mới) hoặc "append_chapters" (thêm chương vào series đã có).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const GENRES = ['isekai', 'rebirth', 'comeback', 'palace', 'detective', 'school', 'slice', 'fantasy'];
export const LEVELS = ['n1', 'n2', 'mixed'];
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COVER_RE = /^[a-z0-9][a-z0-9._-]*\.(jpe?g|png|webp)$/i;
const MARK_RE = /\{\{([^{}|]*)\|([^{}|]*)\}\}/g;

// Chuỗi dollar-quoted của PostgreSQL. Tự chọn thẻ không xuất hiện trong nội dung, nên không cần escape dấu nháy.
export function dollarQuote(value, base = 'q') {
  if (value == null) return 'NULL';
  const text = String(value).replace(/\r\n?/g, '\n');
  let tag = '$' + base + '$';
  let i = 0;
  while (text.includes(tag)) { i++; tag = '$' + base + i + '$'; }
  return tag + text + tag;
}

// Giá trị tùy chọn: chuỗi rỗng hoặc null thành NULL.
export function lit(value, base = 's') {
  if (value == null || String(value) === '') return 'NULL';
  return dollarQuote(value, base);
}

export const padChapter = (n) => String(n).padStart(3, '0');
export const chapterSlug = (seriesSlug, c) => c.slug || (seriesSlug + '-ch-' + padChapter(c.chapter_number));

// Kiểm tra bản thảo. knownGrammarIds (Set, tùy chọn): nếu có thì báo id không tồn tại ngay trên máy.
export function validate(m, { knownGrammarIds = null } = {}) {
  const errors = [];
  const warnings = [];
  const s = m.series || {};
  const mode = m.mode || 'new_series';
  const chapters = Array.isArray(m.chapters) ? m.chapters : [];
  if (!['new_series', 'append_chapters'].includes(mode)) errors.push('mode phải là new_series hoặc append_chapters');
  if (!SLUG_RE.test(s.slug || '')) errors.push('series.slug không hợp lệ: "' + (s.slug || '') + '" (chữ thường, số, dấu -)');
  if (!s.title_ja || !String(s.title_ja).trim()) errors.push('series.title_ja trống');
  if (s.genre && !GENRES.includes(s.genre)) errors.push('series.genre không hợp lệ: ' + s.genre);
  if (s.level && !LEVELS.includes(s.level)) errors.push('series.level không hợp lệ: ' + s.level);
  if (s.cover_path && !COVER_RE.test(s.cover_path)) errors.push('series.cover_path không hợp lệ: ' + s.cover_path);
  if (s.status && s.status !== 'draft') warnings.push('series.status ghi "' + s.status + '", sẽ được đặt thành draft');
  if (chapters.length === 0) errors.push('Không có chương nào');

  const numbers = new Map();
  const slugs = new Map();
  const ids = new Set();
  chapters.forEach((c, idx) => {
    const label = 'Chương thứ ' + (idx + 1) + (c.chapter_number != null ? ' (số ' + c.chapter_number + ')' : '');
    if (!Number.isInteger(c.chapter_number) || c.chapter_number < 1) {
      errors.push(label + ': chapter_number phải là số nguyên từ 1');
    } else if (numbers.has(c.chapter_number)) {
      errors.push(label + ': trùng chapter_number với chương thứ ' + (numbers.get(c.chapter_number) + 1));
    } else {
      numbers.set(c.chapter_number, idx);
    }
    if (c.series_slug && c.series_slug !== s.slug) errors.push(label + ': series_slug "' + c.series_slug + '" khác series của bản thảo');
    if (c.slug && !SLUG_RE.test(c.slug)) errors.push(label + ': slug không hợp lệ: ' + c.slug);
    if (Number.isInteger(c.chapter_number) && c.chapter_number >= 1 && s.slug) {
      const slug = chapterSlug(s.slug, c);
      if (slugs.has(slug)) errors.push(label + ': slug "' + slug + '" trùng với chương thứ ' + (slugs.get(slug) + 1));
      else slugs.set(slug, idx);
    }
    if (c.status && c.status !== 'draft') warnings.push(label + ': status ghi "' + c.status + '", sẽ được đặt thành draft');
    if (!c.body_ja || !String(c.body_ja).trim()) errors.push(label + ': thiếu body_ja');
    if (!c.translation_vi) warnings.push(label + ': chưa có translation_vi');

    const body = String(c.body_ja || '');
    let matched = 0;
    for (const mk of body.matchAll(MARK_RE)) {
      matched++;
      const id = mk[1].trim();
      if (!id || !mk[2].trim()) errors.push(label + ': đánh dấu thiếu Grammar ID hoặc chữ: ' + mk[0]);
      else ids.add(id);
    }
    const opens = (body.match(/\{\{/g) || []).length;
    const closes = (body.match(/\}\}/g) || []).length;
    if (opens !== matched || closes !== matched) errors.push(label + ': ký hiệu {{ }} không khép đúng (cần dạng {{grammar-id|chữ}})');
  });

  const grammarIds = [...ids].sort();
  if (knownGrammarIds) {
    const missing = grammarIds.filter((id) => !knownGrammarIds.has(id));
    if (missing.length) errors.push('Grammar ID không tồn tại trong roadmap_lessons: ' + missing.join(', '));
  }
  return { errors, warnings, grammarIds, chapterCount: chapters.length };
}

// Dựng toàn bộ SQL. Giả định bản thảo đã qua validate().
export function buildSql(m, { dryRun = false, grammarIds = [] } = {}) {
  const s = m.series;
  const mode = m.mode || 'new_series';
  const chapters = m.chapters.slice().sort((a, b) => a.chapter_number - b.chapter_number);
  const slugs = chapters.map((c) => chapterSlug(s.slug, c));
  const nums = chapters.map((c) => c.chapter_number);
  const out = [];
  out.push('-- Nhập truyện: ' + s.slug + ' (' + mode + '), ' + chapters.length + ' chương. Mọi dữ liệu mới là draft.');
  out.push(dryRun ? '-- CHẠY THỬ: kết thúc bằng ROLLBACK, không ghi gì vào database.' : '-- Chạy thật: kết thúc bằng COMMIT.');
  out.push('BEGIN;', '');
  out.push('-- 1. Kiểm tra trước khi ghi. Lỗi ở đây thì không ghi gì cả.');
  out.push('DO $check$', 'DECLARE v_missing text[]; v_dup text;', 'BEGIN');
  if (mode === 'new_series') {
    out.push('  IF EXISTS (SELECT 1 FROM public.story_series WHERE slug = ' + lit(s.slug) + ') THEN');
    out.push("    RAISE EXCEPTION 'Series slug đã tồn tại, không ghi đè: %', " + lit(s.slug) + ';');
    out.push('  END IF;');
  } else {
    out.push('  IF NOT EXISTS (SELECT 1 FROM public.story_series WHERE slug = ' + lit(s.slug) + ') THEN');
    out.push("    RAISE EXCEPTION 'Series chưa tồn tại: %', " + lit(s.slug) + ';');
    out.push('  END IF;');
    out.push("  SELECT string_agg(c.chapter_number::text, ', ') INTO v_dup FROM public.story_chapters c JOIN public.story_series x ON x.id = c.series_id WHERE x.slug = " + lit(s.slug) + ' AND c.chapter_number IN (' + nums.join(', ') + ');');
    out.push("  IF v_dup IS NOT NULL THEN RAISE EXCEPTION 'Chương đã tồn tại trong series, số: %', v_dup; END IF;");
  }
  out.push('  SELECT string_agg(c.slug, \', \') INTO v_dup FROM public.story_chapters c WHERE c.slug IN (' + slugs.map((x) => lit(x, 'k')).join(', ') + ');');
  out.push("  IF v_dup IS NOT NULL THEN RAISE EXCEPTION 'Slug chương đã tồn tại: %', v_dup; END IF;");
  if (grammarIds.length) {
    out.push('  SELECT array_agg(i) INTO v_missing FROM unnest(ARRAY[' + grammarIds.map((x) => lit(x, 'g')).join(', ') + ']::text[]) AS i WHERE NOT EXISTS (SELECT 1 FROM public.roadmap_lessons r WHERE r.id = i);');
    out.push("  IF v_missing IS NOT NULL THEN RAISE EXCEPTION 'Grammar ID không tồn tại trong roadmap_lessons: %', array_to_string(v_missing, ', '); END IF;");
  }
  out.push('END $check$;', '');

  if (mode === 'new_series') {
    out.push('-- 2. Series (id tự sinh)');
    out.push('INSERT INTO public.story_series (slug, title_ja, title_vi, genre, level, sort, cover_path, status) VALUES (' + [
      lit(s.slug), lit(s.title_ja), lit(s.title_vi), lit(s.genre), lit(s.level || 'n2'),
      String(Number.isInteger(s.sort) ? s.sort : 0), lit(s.cover_path), "'draft'",
    ].join(', ') + ');', '');
  }

  out.push('-- ' + (mode === 'new_series' ? '3' : '2') + '. Chương (series_id tự điền từ series_slug)');
  out.push('INSERT INTO public.story_chapters (series_slug, chapter_number, slug, title_ja, title_vi, body_ja, translation_vi, note, status) VALUES');
  out.push(chapters.map((c, i) => '  (' + [
    lit(s.slug), String(c.chapter_number), lit(slugs[i]), lit(c.title_ja), lit(c.title_vi),
    lit(c.body_ja, 'b'), lit(c.translation_vi, 'v'), lit(c.note), "'draft'",
  ].join(', ') + ')').join(',\n') + ';', '');

  out.push('-- 4. Kiểm tra kết quả (trong transaction)');
  out.push("SELECT x.slug, count(c.id) AS so_chuong, min(c.chapter_number) AS tu_so, max(c.chapter_number) AS den_so FROM public.story_series x LEFT JOIN public.story_chapters c ON c.series_id = x.id WHERE x.slug = " + lit(s.slug) + ' GROUP BY x.slug;', '');
  out.push(dryRun ? 'ROLLBACK;' : 'COMMIT;');
  return out.join('\n') + '\n';
}

function main(argv) {
  const args = argv.slice(2);
  const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
  const file = args.find((a, i) => !a.startsWith('--') && !['--out', '--ids'].includes(args[i - 1]));
  if (!file) { console.error('Dùng: node tools/story-sql/generate.mjs <ban-thao.json> [--out file.sql] [--ids ids.txt] [--dry-run]'); return 2; }
  const manuscript = JSON.parse(readFileSync(file, 'utf8'));
  const idsFile = flag('--ids');
  const knownGrammarIds = idsFile ? new Set(readFileSync(idsFile, 'utf8').split(/\r?\n/).map((x) => x.trim()).filter(Boolean)) : null;
  const r = validate(manuscript, { knownGrammarIds });
  console.error('Series: ' + manuscript.series.slug + ' | mode: ' + (manuscript.mode || 'new_series') + ' | chương: ' + r.chapterCount);
  console.error('Grammar ID đã dùng: ' + (r.grammarIds.join(', ') || '(không có)'));
  r.warnings.forEach((w) => console.error('CẢNH BÁO: ' + w));
  if (r.errors.length) { r.errors.forEach((e) => console.error('LỖI: ' + e)); console.error('Không sinh SQL vì có lỗi.'); return 1; }
  const sql = buildSql(manuscript, { dryRun: argv.includes('--dry-run'), grammarIds: r.grammarIds });
  const outFile = flag('--out');
  if (outFile) { writeFileSync(outFile, sql); console.error('Đã ghi ' + outFile); } else { process.stdout.write(sql); }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv);
}
