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

t('n2-roadmap: Story chỉ hiện ở tiếng Nhật, tải series/chương từ Supabase một lần', () => {
  const s = read('src/ui/n2-roadmap.js');
  assert.ok(s.includes("import { StoryLibrary } from './story-library.js';"));
  assert.ok(s.includes("import { StoryReader } from './story-reader.js';"));
  assert.ok(s.includes('lg==="ja"?E("div"'));
  assert.ok(s.includes('supabase.from("story_series")'));
  assert.ok(s.includes('supabase.from("story_chapters")'));
  assert.ok(s.includes('.eq("status","published")'));
  assert.ok(s.includes('E(StoryLibrary,{theme:a,series:storySeries'));
  assert.ok(s.includes('if(!storyActive||storyLoaded)return;'));
});

t('Story Library không hardcode series giả', () => {
  const s = read('src/ui/story-library.js');
  assert.ok(s.includes('series = []'));
  assert.ok(!s.includes('supabase'));
});

t('3 tab tiếng Nhật: 1 hàng 3 cột, icon ngang chữ, cao 54px, chọn = nền nhạt + viền đậm', () => {
  const s = read('src/ui/n2-roadmap.js');
  assert.ok(s.includes('grid grid-cols-3 gap-2'));
  assert.ok(s.includes('flex flex-row items-center justify-center gap-2'));
  assert.ok(s.includes('h-[54px]'));
  assert.ok(s.includes('backgroundColor:on?a.accentSoft:a.card,borderColor:on?a.accent:a.border'));
});

t('danh sách sách là accordion: mặc định đóng, một thẻ mở, mũi tên xoay', () => {
  const s = read('src/ui/n2-roadmap.js');
  assert.ok(s.includes('const[openBook,setOpenBook]=React.useState(null);'));
  assert.ok(s.includes('const isClosed=openBook!==b.id;'));
  assert.ok(s.includes('setOpenBook(isClosed?b.id:null)'));
  assert.ok(s.includes('const pickLv=id=>{setLv(id);setOpenBook(null)};'));
  assert.ok(s.includes('rotate(90deg)'));
  assert.ok(s.includes('Tiếp tục bài kế tiếp'));
  assert.ok(s.includes('max-h-80 overflow-y-auto'));
});

t('Story Library cũng là accordion có nút tiếp tục và vùng cuộn max-h-80', () => {
  const s = read('src/ui/story-library.js');
  assert.ok(s.includes('const [openId, setOpenId] = React.useState(null);'));
  assert.ok(s.includes('setOpenId(isClosed ? s.id : null)'));
  assert.ok(s.includes('Tiếp tục chương kế tiếp'));
  assert.ok(s.includes('max-h-80 overflow-y-auto'));
  assert.ok(s.includes('rotate(90deg)'));
});

t('lưới thể loại: các ô bằng nhau, 2/3/4 cột, không cắt chữ', () => {
  const s = read('src/ui/story-library.js');
  const css = read('src/styles/global.css');
  assert.ok(s.includes("className: 'story-genre-grid'"));
  assert.ok(s.includes("'aria-pressed': on"));
  for (const n of [2, 3, 4]) assert.ok(css.includes(`grid-template-columns: repeat(${n}, minmax(0, 1fr));`));
  assert.ok(/\.story-genre-btn \{[^}]*height: 40px;/.test(css));
  assert.ok(!/story-genre[^}]*(line-clamp|text-overflow)/.test(css));
});

t('tiến độ đọc: tải theo người dùng, ghi last_read_at khi mở, completed_at khi đánh dấu', () => {
  const s = read('src/ui/n2-roadmap.js');
  const r = read('src/ui/story-reader.js');
  assert.ok(s.includes('supabase.from("story_progress").select("chapter_id").not("completed_at","is",null)'));
  assert.ok(s.includes('supabase.from("story_progress").upsert({chapter_id:chapterId,last_read_at:new Date().toISOString()},{onConflict:"user_id,chapter_id"})'));
  assert.ok(s.includes('completed_at:now},{onConflict:"user_id,chapter_id"}'));
  assert.ok(s.includes('onOpenChapter:openStoryChapter'));
  assert.ok(r.includes('Đánh dấu đã đọc xong'));
  assert.ok(r.includes('Đăng nhập để lưu tiến độ đọc.'));
});

t('ảnh bìa series: đọc cover_path và lấy URL từ bucket story-covers', () => {
  const s = read('src/ui/n2-roadmap.js');
  assert.ok(s.includes('select("id,slug,title_ja,title_vi,genre,level,sort,status,cover_path")'));
  assert.ok(s.includes('supabase.storage.from("story-covers").getPublicUrl(p).data.publicUrl'));
});
