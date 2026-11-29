// Kiểm thử hộp xác nhận riêng của app (bước 35): mochiConfirm trong src/features/dialog.js, dùng document giả.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { mochiConfirm } from '../src/features/dialog.js';

const t = async (name, fn) => { try { await fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const legacy = readFileSync(new URL('../public/legacy/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app/App.jsx', import.meta.url), 'utf8');

function makeDom() {
  const body = { appended: [], append(...els) { this.appended.push(...els); } };
  globalThis.document = {
    body,
    createElement(tag) {
      const el = {
        tag, style: {}, children: [], textContent: '', removed: false,
        append(...c) { this.children.push(...c); },
        remove() { this.removed = true; },
      };
      return el;
    },
  };
  return body;
}
const findBtn = (root, label) => {
  const box = root.children[0], row = box.children[1];
  return row.children.find((b) => b.textContent === label);
};

await t('bấm Đồng ý thì trả về true và gỡ hộp', async () => {
  const body = makeDom();
  const p = mochiConfirm('Xóa sổ này?');
  const root = body.appended[0];
  assert.equal(root.children[0].children[0].textContent, 'Xóa sổ này?');
  findBtn(root, 'Đồng ý').onclick();
  assert.equal(await p, true);
  assert.equal(root.removed, true);
});

await t('bấm Hủy thì trả về false', async () => {
  const body = makeDom();
  const p = mochiConfirm('Tiếp tục?');
  findBtn(body.appended[0], 'Hủy').onclick();
  assert.equal(await p, false);
});

await t('bấm nền mờ bên ngoài thì trả về false', async () => {
  const body = makeDom();
  const p = mochiConfirm('Thoát?');
  const root = body.appended[0];
  root.onclick({ target: root });
  assert.equal(await p, false);
});

await t('legacy dùng meoFeat.dialog, App gắn dialog lên window', () => {
  assert.ok(legacy.includes('const mochiConfirm=meoFeat.dialog.mochiConfirm;'));
  assert.ok(!legacy.includes('const mochiConfirm=msg=>new Promise'));
  assert.ok(app.includes("import * as dialog from '../features/dialog.js';"));
});
