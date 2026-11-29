// Kiểm thử đợt chuyển hằng số thuần (bước 27): các bảng màu, nhãn, cấu hình menu và bảng cửa hàng nằm trong src/data/ui-data.js.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const data = readFileSync('src/data/ui-data.js', 'utf8');
const legacy = readFileSync('public/legacy/index.html', 'utf8');
const NAMES = ['NOTE_TEMPLATES', 'GRAMMAR_FIELDS', 'G_PALETTES', 'INK_COLORS', 'NB_COLORS', 'SUBJECT_COLORS', 'CL_BG', 'CL_LABEL', 'STATUS_LABEL', 'WORD_TYPES', 'MODES', 'RANKS', 'RM_LANGS', 'RM_LV_BY_LANG', 'SHOP_ITEMS', 'NAV_GROUPS', 'NAV_TO_PATH', 'ROUTE_TO_NAV', 'DEF_COLS', 'FIXED_COLS', 'UI_STYLES', 'DEFAULT_SUBJECTS', 'EMPTY_PROFILE', 'EMPTY_V', 'YT_ERR', 'BT_ICONS', 'DAYN'];

t('src/data/ui-data.js xuất đủ các hằng số của đợt này', () => {
  for (const n of NAMES) assert.ok(data.includes('export const ' + n + '='), n);
});

t('legacy đọc từng hằng số qua meoFeat.uiData, không còn giá trị nguyên khối', () => {
  for (const n of NAMES) assert.ok(legacy.includes(n + '=meoFeat.uiData.' + n), n);
});

t('Supabase config và phần có logic (ACCPOS) không bị chuyển', () => {
  assert.ok(legacy.includes('SUPABASE_URL="https://'));
  assert.ok(!data.includes('SUPABASE_URL'));
  assert.ok(readFileSync('src/ui/mochi-mascot.js', 'utf8').includes('ACCPOS='));
});
