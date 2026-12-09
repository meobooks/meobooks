// Ảnh bìa Story: chuẩn hóa cover_path thành object key, không có subtitle giả, migration sửa view có đúng phạm vi.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coverObjectKey, toStorySeries } from '../src/features/story-data.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

t('coverObjectKey: cover_path hợp lệ -> story-covers/<tên file>', () => {
  assert.equal(coverObjectKey('lan-thu-hai-de-sua-so-phan-cover.jpg'), 'story-covers/lan-thu-hai-de-sua-so-phan-cover.jpg');
  assert.equal(coverObjectKey('bia-1.webp'), 'story-covers/bia-1.webp');
  assert.equal(coverObjectKey('X.JPG'), 'story-covers/X.JPG');
});

t('coverObjectKey: NULL, chuỗi rỗng, chuỗi chỉ khoảng trắng -> null', () => {
  assert.equal(coverObjectKey(null), null);
  assert.equal(coverObjectKey(undefined), null);
  assert.equal(coverObjectKey(''), null);
  assert.equal(coverObjectKey('   '), null);
});

t('coverObjectKey: trim khoảng trắng hai đầu', () => {
  assert.equal(coverObjectKey('  a.jpg \n'), 'story-covers/a.jpg');
});

t('coverObjectKey: có sẵn folder prefix thì không ghép lần nữa', () => {
  assert.equal(coverObjectKey('story-covers/a.jpg'), 'story-covers/a.jpg');
  assert.equal(coverObjectKey('story-covers/story-covers/a.jpg'), 'story-covers/a.jpg');
  assert.equal(coverObjectKey('/story-covers/a.jpg'), 'story-covers/a.jpg');
});

t('coverObjectKey: đường dẫn không hợp lệ -> null', () => {
  assert.equal(coverObjectKey('folder/a.jpg'), null);
  assert.equal(coverObjectKey('../a.jpg'), null);
  assert.equal(coverObjectKey('a b.jpg'), null);
  assert.equal(coverObjectKey('a.gif'), null);
  assert.equal(coverObjectKey('story-covers/'), null);
});

t('toStorySeries: cover chỉ gọi coverUrl với object key đã chuẩn hóa; sai định dạng thì null', () => {
  const chapters = [{ id: 'c1', series_id: 's1', status: 'published', chapter_number: 1, title_vi: 'Một' }];
  const row = (cp) => ({ id: 's1', slug: 'x', title_vi: 'T', title_ja: 'T ja', status: 'published', sort: 1, cover_path: cp });
  const seen = [];
  const url = (k) => { seen.push(k); return 'https://u.test/' + k; };
  assert.equal(toStorySeries([row('  a.jpg ')], chapters, new Set(), url)[0].cover, 'https://u.test/story-covers/a.jpg');
  assert.equal(toStorySeries([row('folder/a.jpg')], chapters, new Set(), url)[0].cover, null);
  assert.equal(toStorySeries([row('   ')], chapters, new Set(), url)[0].cover, null);
  assert.deepEqual(seen, ['story-covers/a.jpg']);
});

t('toStorySeries: không có subtitle khi chưa có nguồn dữ liệu riêng (không lấy từ title_ja)', () => {
  const chapters = [
    { id: 'c1', series_id: 's1', status: 'published', chapter_number: 1, title_vi: 'Một' },
    { id: 'c2', series_id: 's2', status: 'published', chapter_number: 1, title_vi: 'Một' },
  ];
  const rows = [
    { id: 's1', slug: 'mua', title_vi: 'Mùa Hoa Nở Muộn', title_ja: '遅咲きの花', status: 'published', sort: 1, cover_path: null },
    { id: 's2', slug: 'lan-thu', title_vi: 'LẦN THỨ HAI', title_ja: 'LẦN THỨ HAI', status: 'published', sort: 2, cover_path: null },
  ];
  const out = toStorySeries(rows, chapters);
  assert.equal(out.length, 2);
  for (const s of out) assert.equal('subtitle' in s, false);
});

t('migration mới: view dùng o.name = story-covers/ || cover_path, giữ các điều kiện khác, không DML', () => {
  const mig = read('supabase/migrations/20261209130000_story_series_check_cover_prefix.sql');
  const old = read('supabase/migrations/20261208000000_story_manual_entry.sql');
  const rb = read('supabase/rollback/20261209130000_story_series_check_cover_prefix_rollback.sql');
  const migCode = mig.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
  assert.ok(migCode.includes("o.name = 'story-covers/' || s.cover_path"));
  assert.ok(!/o\.name = s\.cover_path/.test(migCode));
  assert.ok(mig.includes("btrim(coalesce(s.title_vi, '')) = ''"));
  assert.ok(mig.includes("s.status = 'published' and not exists"));
  assert.ok(mig.includes('security_invoker = true'));
  const code = mig.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
  assert.ok(!/\b(insert|update|delete|drop|alter table|truncate)\b/i.test(code.replace(/comment on column[^;]*;/i, '')));
  assert.ok(old.includes('o.name = s.cover_path'), 'migration cũ không bị sửa');
  assert.ok(rb.includes('o.name = s.cover_path') && !rb.includes("'story-covers/' || s.cover_path"));
});
