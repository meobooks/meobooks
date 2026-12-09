// Kiểm thử điều kiện cài đặt PWA: manifest, icon, Service Worker và đăng ký SW.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const readBytes = (p) => readFileSync(new URL('../' + p, import.meta.url));

// Đọc kích thước thật của PNG từ chunk IHDR (byte 16-23, big-endian).
const pngSize = (buf) => {
  assert.equal(buf.subarray(1, 4).toString(), 'PNG', 'không phải file PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
};

const BASE = '/meobooks/';
const ORIGIN = 'https://meobooks.github.io';
const MANIFEST_PATH = 'public/manifest.webmanifest';

let manifest = null;
t('1. Manifest tồn tại và JSON hợp lệ', () => {
  assert.ok(existsSync(new URL('../' + MANIFEST_PATH, import.meta.url)), 'thiếu public/manifest.webmanifest');
  manifest = JSON.parse(read(MANIFEST_PATH));
  assert.equal(typeof manifest, 'object');
});

t('2. Đủ các trường bắt buộc', () => {
  assert.equal(manifest.name, 'MEEBOOKS – My Little Learning World');
  assert.equal(manifest.short_name, 'MEEBOOKS');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.theme_color, '#ffffff');
  assert.equal(manifest.background_color, '#FFFDF8');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'thiếu icons');
});

t('3. start_url và scope không trỏ ra ngoài /meobooks/', () => {
  const manifestUrl = `${ORIGIN}${BASE}manifest.webmanifest`;
  for (const field of ['start_url', 'scope']) {
    const resolved = new URL(manifest[field], manifestUrl);
    assert.equal(resolved.origin, ORIGIN, `${field} đổi origin`);
    assert.ok(resolved.pathname.startsWith(BASE), `${field} trỏ ra ngoài ${BASE}: ${resolved.pathname}`);
  }
});

t('4. Icon 192x192 đúng kích thước thực tế', () => {
  const icon = manifest.icons.find((i) => i.sizes === '192x192');
  assert.ok(icon, 'thiếu khai báo icon 192x192');
  const file = 'public/' + icon.src.replace(/^\.\//, '');
  assert.ok(existsSync(new URL('../' + file, import.meta.url)), file + ' thiếu');
  assert.deepEqual(pngSize(readBytes(file)), { width: 192, height: 192 });
});

t('5. Icon 512x512 đúng kích thước thực tế', () => {
  const icon = manifest.icons.find((i) => i.sizes === '512x512');
  assert.ok(icon, 'thiếu khai báo icon 512x512');
  const file = 'public/' + icon.src.replace(/^\.\//, '');
  assert.ok(existsSync(new URL('../' + file, import.meta.url)), file + ' thiếu');
  assert.deepEqual(pngSize(readBytes(file)), { width: 512, height: 512 });
});

t('6. Service Worker tồn tại và có fetch handler', () => {
  assert.ok(existsSync(new URL('../public/sw.js', import.meta.url)), 'thiếu public/sw.js');
  const sw = read('public/sw.js');
  assert.match(sw, /addEventListener\(\s*'fetch'/);
  assert.match(sw, /addEventListener\(\s*'install'/);
  assert.match(sw, /addEventListener\(\s*'activate'/);
});

t('7. Không có logic cache dữ liệu hoặc Supabase trong Service Worker', () => {
  // Chỉ kiểm tra mã thực thi, bỏ qua comment.
  const sw = read('public/sw.js')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  assert.equal(/\bcaches\b/.test(sw), false, 'không được dùng Cache Storage');
  assert.equal(/\.put\(/.test(sw), false, 'không được ghi cache');
  assert.equal(/supabase/i.test(sw), false, 'không được đụng request Supabase');
  assert.equal(/stale-while-revalidate|cache-first/i.test(sw), false, 'không được dùng chiến lược cache');
});

t('8. src/main.jsx đăng ký SW bằng BASE_URL, chỉ trong production', () => {
  const main = read('src/main.jsx');
  assert.match(main, /import\.meta\.env\.PROD/);
  assert.match(main, /register\(\s*`\$\{import\.meta\.env\.BASE_URL\}sw\.js`/);
  assert.match(main, /\{\s*scope:\s*import\.meta\.env\.BASE_URL\s*\}/);
});

t('9. index.html liên kết đúng manifest', () => {
  const html = read('index.html');
  assert.match(html, /<link rel="manifest" href="\.\/manifest\.webmanifest">/);
});

t('Legacy không đăng ký Service Worker', () => {
  assert.equal(/serviceWorker/.test(read('public/legacy/index.html')), false);
  assert.equal(/serviceWorker/.test(read('public/legacy/services.js')), false);
});
