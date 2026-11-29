// Kiểm thử: hoàn thành bài lộ trình thì thêm việc "Ôn ngữ pháp: <tên bài>" vào việc cần làm.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const rm = readFileSync(new URL('../src/ui/rm-lesson.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');

t('rm-lesson phát meo:lesson-done kèm tên bài khi bài vừa hoàn thành', () => {
  assert.match(rm, /new CustomEvent\("meo:lesson-done",\{detail:\{id:l\.id,title:l\.title\|\|""\}\}\)/);
  assert.equal(/onDone\(\[l\.id\]\)/.test(rm), false, 'mọi chỗ hoàn thành phải đi qua finish');
});

t('app.js nghe meo:lesson-done và thêm việc "Ôn ngữ pháp: <tên>" cho hôm nay, không trùng', () => {
  assert.ok(app.includes("window.addEventListener('meo:lesson-done',onLessonDone)"));
  assert.ok(app.includes("const text='Ôn ngữ pháp: '+title"));
  assert.ok(app.includes("x.title===text&&x.deadline===k&&!x.completed"));
  assert.ok(app.includes("window.removeEventListener('meo:lesson-done',onLessonDone)"));
});

t('effect nghe meo:lesson-done khai báo SAU const activeSubj (tránh lỗi TDZ làm trắng trang)', () => {
  const decl = app.indexOf('const[activeSubj,setActiveSubj]');
  const eff = app.indexOf("'meo:lesson-done',onLessonDone");
  assert.ok(decl > 0 && eff > 0);
  assert.ok(eff > decl, 'effect phải nằm sau khai báo activeSubj');
});
