// Bộ sinh SQL nhập truyện: escape, kiểm tra bản thảo, cấu trúc SQL sinh ra.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dollarQuote, lit, validate, buildSql, chapterSlug } from '../tools/story-sql/generate.mjs';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const sample = JSON.parse(readFileSync(new URL('../tools/story-sql/examples/sample-manuscript.json', import.meta.url), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(sample));

t('dollarQuote giữ nguyên dấu nháy, xuống dòng, Unicode', () => {
  const text = "it's 'quoted'\n日本語 ✓\n\n二行目";
  const q = dollarQuote(text);
  assert.equal(q.slice(q.indexOf('$', 1) + 1, q.length - q.indexOf('$', 1) - 1), text);
});

t('dollarQuote đổi thẻ khi nội dung chứa đúng thẻ đó', () => {
  const q = dollarQuote('a $q$ b $q1$ c');
  assert.ok(q.startsWith('$q2$') && q.endsWith('$q2$'));
  assert.ok(!q.slice(4, -4).includes('$q2$'));
});

t('lit: null hoặc chuỗi rỗng thành NULL', () => {
  assert.equal(lit(null), 'NULL');
  assert.equal(lit(''), 'NULL');
  assert.equal(lit(undefined), 'NULL');
});

t('bản thảo mẫu hợp lệ, không lỗi, không cảnh báo về grammar', () => {
  const r = validate(sample, { knownGrammarIds: new Set(['n2-shinkanzen-01']) });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.grammarIds, ['n2-shinkanzen-01']);
});

t('chặn: slug series sai định dạng, cover_path sai, genre lạ', () => {
  const m = clone(); m.series.slug = 'Bad Slug'; m.series.cover_path = '../x.gif'; m.series.genre = 'romance';
  const r = validate(m);
  assert.equal(r.errors.length, 3);
});

t('chặn: chapter_number trùng, slug trùng, thiếu body', () => {
  const m = clone();
  m.chapters.push({ chapter_number: 2, body_ja: 'x' });
  m.chapters.push({ chapter_number: 3, slug: 'zz-sample-series-ch-001', body_ja: 'y' });
  m.chapters.push({ chapter_number: 4, body_ja: '   ' });
  const errs = validate(m).errors.join('\n');
  assert.match(errs, /trùng chapter_number/);
  assert.match(errs, /slug "zz-sample-series-ch-001" trùng/);
  assert.match(errs, /thiếu body_ja/);
});

t('chặn: Grammar ID không có trong danh sách, đánh dấu hỏng', () => {
  const m = clone();
  m.chapters[0].body_ja = '前{{no-such-id|x}}後 {{n2-shinkanzen-01|}} {{ thiếu';
  const r = validate(m, { knownGrammarIds: new Set(['n2-shinkanzen-01']) });
  assert.match(r.errors.join('\n'), /Grammar ID không tồn tại.*no-such-id/);
  assert.match(r.errors.join('\n'), /thiếu Grammar ID hoặc chữ/);
  assert.match(r.errors.join('\n'), /không khép đúng/);
});

t('status ghi published bị ép thành draft và có cảnh báo', () => {
  const m = clone(); m.chapters[0].status = 'published';
  const r = validate(m);
  assert.deepEqual(r.errors, []);
  assert.match(r.warnings.join('\n'), /sẽ được đặt thành draft/);
  const sql = buildSql(m, { grammarIds: ['n2-shinkanzen-01'] });
  assert.ok(!sql.includes("'published'"));
});

t('SQL: có transaction, không ON CONFLICT, không tự ghi series_id, mọi bản ghi draft', () => {
  const sql = buildSql(sample, { grammarIds: ['n2-shinkanzen-01'] });
  assert.match(sql, /^-- [^\n]*\nBEGIN;/m);
  assert.ok(sql.trimEnd().endsWith('COMMIT;'));
  assert.ok(!/ON CONFLICT/i.test(sql));
  assert.ok(!/INSERT INTO public\.story_chapters \([^)]*series_id/.test(sql));
  assert.ok(!/INSERT INTO public\.story_series \([^)]*\bid\b/.test(sql));
  assert.equal((sql.match(/'draft'/g) || []).length, 3);
});

t('SQL: nội dung từng chương được giữ nguyên trong chuỗi dollar-quoted, chương sắp theo số', () => {
  const sql = buildSql(sample, { grammarIds: ['n2-shinkanzen-01'] });
  for (const c of sample.chapters) {
    const body = c.body_ja.replace(/\r\n?/g, '\n');
    assert.ok(sql.includes(dollarQuote(c.body_ja, 'b')), 'thiếu nội dung chương ' + c.chapter_number);
    assert.ok(sql.includes(dollarQuote(body, 'b')));
  }
  const insertAt = sql.indexOf('INSERT INTO public.story_chapters');
  assert.ok(sql.indexOf('zz-sample-series-ch-001', insertAt) < sql.indexOf('zz-sample-series-ch-002', insertAt));
});

t('SQL: chế độ dry-run kết thúc bằng ROLLBACK', () => {
  const sql = buildSql(sample, { dryRun: true, grammarIds: ['n2-shinkanzen-01'] });
  assert.ok(sql.trimEnd().endsWith('ROLLBACK;'));
  assert.ok(!/\bCOMMIT;/.test(sql));
});

t('append_chapters: không tạo series, kiểm tra series tồn tại và số chương', () => {
  const m = clone(); m.mode = 'append_chapters';
  const sql = buildSql(m, { grammarIds: [] });
  assert.ok(!sql.includes('INSERT INTO public.story_series'));
  assert.match(sql, /Series chưa tồn tại/);
  assert.match(sql, /Chương đã tồn tại trong series/);
});

t('chapterSlug: tự tạo theo số chương khi không nhập slug', () => {
  assert.equal(chapterSlug('abc', { chapter_number: 7 }), 'abc-ch-007');
  assert.equal(chapterSlug('abc', { chapter_number: 7, slug: 'custom' }), 'custom');
});
