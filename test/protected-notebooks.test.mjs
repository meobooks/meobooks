// Kiểm thử: "Sổ ghi chép" và "Learning Journal" không thể xóa.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const modal = readFileSync(new URL('../src/ui/nb-edit-modal.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');

t('Modal: nút Xóa bị khóa khi không có onDelete và không gọi xóa', () => {
  assert.ok(modal.includes("disabled: !onDelete"));
  assert.ok(modal.includes("if (onDelete && confirm("));
  assert.ok(modal.includes("'Không thể xóa'"));
});

t('app.js: hai sổ được bảo vệ không nhận hàm xóa', () => {
  assert.ok(app.includes('onDelete:["Sổ ghi chép","Learning Journal"].includes(nbEd.title)?undefined:()=>{'));
});
