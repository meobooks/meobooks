// Kiểm thử Lantern Lane tiếng Nhật: chỉ N2, N1, Story; Story Library là giao diện cơ bản, không đụng dữ liệu.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { RM_LV_BY_LANG } from '../src/data/ui-data.js';
import { STORY_GENRES, STORY_LEVELS, filterSeries } from '../src/data/story-meta.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

t('tiếng Nhật chỉ còn N2, N1, Story (thứ tự đó)', () => {
  assert.deepEqual(RM_LV_BY_LANG.ja.map((x) => x.id), ['n2', 'n1', 'story']);
  assert.equal(RM_LV_BY_LANG.ja[2].kind, 'story');
});

t('tiếng Trung và tiếng Anh giữ nguyên', () => {
  assert.deepEqual(RM_LV_BY_LANG.zh.map((x) => x.id), ['hsk1', 'hsk2', 'hsk3', 'hsk4', 'hsk5', 'hsk6', 'hsk7-9']);
  assert.deepEqual(RM_LV_BY_LANG.en.map((x) => x.id), ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']);
});

t('Story có đủ 8 thể loại và bộ lọc cấp độ N2/N1/Mixed', () => {
  assert.equal(STORY_GENRES.length, 8);
  assert.deepEqual(STORY_LEVELS.map((x) => x.id), ['all', 'n2', 'n1', 'mixed']);
});

t('filterSeries lọc theo thể loại và cấp độ', () => {
  const s = [{ id: 1, genre: 'isekai', level: 'n2' }, { id: 2, genre: 'palace', level: 'n1' }, { id: 3, genre: 'isekai', level: 'mixed' }];
  assert.deepEqual(filterSeries(s, 'isekai', 'all').map((x) => x.id), [1, 3]);
  assert.deepEqual(filterSeries(s, 'all', 'n1').map((x) => x.id), [2]);
  assert.deepEqual(filterSeries(undefined, 'all', 'all'), []);
});

t('n2-roadmap: Story chỉ hiện ở tiếng Nhật, không gọi Supabase thêm', () => {
  const s = read('src/ui/n2-roadmap.js');
  assert.ok(s.includes("import { StoryLibrary } from './story-library.js';"));
  assert.ok(s.includes('lg==="ja"&&lvE==="story"?E(StoryLibrary'));
  assert.ok(s.includes('lg==="ja"?E("div"'));
  assert.ok(!/story_/i.test(s.replace(/StoryLibrary|story-library/g, '')), 'không có bảng story');
});

t('Story Library không hardcode series giả', () => {
  const s = read('src/ui/story-library.js');
  assert.ok(s.includes('series = []'));
  assert.ok(!s.includes('supabase'));
});
