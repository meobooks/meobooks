import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');
const lineOf = key => src.split('\n').find(l => l.includes(key)) || '';

// Hằng số sổ hệ thống có trong makeApp.
assert.match(src, /const SYS_NB_TITLES\s*=\s*\["Sổ ghi chép","Learning Journal"\]/);

// Học bài (jstudy) và Playroom (games) nhận danh sách sổ đã lọc.
const study = lineOf('w==="jstudy"&&React.createElement(JlptStudy');
const games = lineOf('w==="games"&&React.createElement(GamesHub');
assert.ok(study && games, 'không tìm thấy dòng render Học bài hoặc Playroom');
assert.ok(study.includes('notebooks:E.filter(x=>!SYS_NB_TITLES.includes(x.title))'), 'Học bài chưa lọc sổ hệ thống');
assert.ok(games.includes('notebooks:E.filter(x=>!SYS_NB_TITLES.includes(x.title))'), 'Playroom chưa lọc sổ hệ thống');

// Hằng số phải khai báo trước khi dùng (tránh TDZ).
assert.ok(src.indexOf('const SYS_NB_TITLES') < src.indexOf('w==="jstudy"'));

console.log('study-playroom-hide-system-notebooks: ok');
