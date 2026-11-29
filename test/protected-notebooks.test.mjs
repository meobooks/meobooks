// Kiểm thử: "Sổ ghi chép" và "Learning Journal" không đổi tên và không thể xóa.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const modal = readFileSync(new URL('../src/ui/nb-edit-modal.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');

t('Modal: hai sổ hệ thống khóa ô tên và không hiện nút Xóa sổ', () => {
  assert.ok(modal.includes("const locked = ['Sổ ghi chép', 'Learning Journal'].includes(nb.title);"));
  assert.ok(modal.includes('disabled: locked'));
  assert.ok(modal.includes("(locked || !onDelete) ? null : E('button'"));
  assert.equal(modal.includes('Không thể xóa'), false, 'không còn nút "Không thể xóa"');
});

t('app.js: hai sổ hệ thống không nhận hàm xóa và giữ nguyên tên khi lưu', () => {
  assert.ok(app.includes('onDelete:["Sổ ghi chép","Learning Journal"].includes(nbEd.title)?undefined:()=>{'));
  assert.ok(app.includes('...(["Sổ ghi chép","Learning Journal"].includes(r.title)?{title:r.title}:{})'));
});

t('Thẻ sổ và chi tiết sổ: hai sổ hệ thống không có nút Sửa, Xóa và Đổi tên sổ', () => {
  const P = '["Sổ ghi chép","Learning Journal"]';
  assert.ok(app.includes(P + '.includes(e.title)?null:React.createElement("button",{onClick:r=>{r.stopPropagation(),setNbEd(e)}'), 'nút Sửa');
  assert.ok(app.includes(P + '.includes(e.title)?null:React.createElement("button",{onClick:r=>{r.stopPropagation(),te({title:"Xóa cuốn sổ này?"'), 'nút Xóa');
  assert.ok(app.includes(P + '.includes((e==null?void 0:e.title))?null:React.createElement("button",{onClick:()=>{je(pe)'), 'nút Đổi tên sổ');
});
