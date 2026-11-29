import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../src/ui/jlpt-vocab.js', import.meta.url), 'utf8');

// Hai sổ hệ thống không được xuất hiện như nhóm trong Kho Từ Vựng.
assert.match(src, /SYSTEM_NB_TITLES\s*=\s*\[\s*"Sổ ghi chép"\s*,\s*"Learning Journal"\s*\]/);
assert.match(src, /nbs\.filter\(n=>!SYSTEM_NB_TITLES\.includes\(n\.title\)\)\.map\(/);

// Dropdown chọn sổ vẫn dùng danh sách đầy đủ, nên không bị ẩn theo.
assert.equal((src.match(/nbs\.map\(n=>E\("option"/g) || []).length, 2);

// Tập known vẫn lấy từ toàn bộ sổ để từ thuộc sổ hệ thống không rơi vào "Chưa phân sổ".
assert.match(src, /const known=new Set\(nbs\.map\(n=>n\.id\)\);/);

console.log('vocab-vault-hide-system-notebooks: ok');
