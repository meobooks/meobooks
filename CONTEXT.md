# CONTEXT — meobooks

App học tiếng Nhật (JLPT N2, từ vựng, ngữ pháp, đọc, trò chơi). Đang migrate từ một file HTML nguyên khối sang Vite + React. `README.md` ghi chi tiết từng giai đoạn.

## 1. Tech stack & triển khai
- Vite 5 + React 18 (`@vitejs/plugin-react`). `base: '/meobooks/'` cho GitHub Pages.
- Dependencies: `@supabase/supabase-js`, `hanzi-writer`, `react`, `react-dom`.
- Scripts: `npm run dev | build | preview`. Không có script `test`.
- Supabase: `public/legacy/index.html` khai báo URL và anon key trực tiếp, rồi gắn `window.meoSupabase`. `public/legacy/services.js` (`window.meobooksServices`) giữ auth, localStorage và sync (`fetchRow`, `upsertRow`, realtime). `.env.example` có `VITE_SUPABASE_*` nhưng giai đoạn 1 chưa đọc biến này. Scaffold không chạy SQL, không migrate và không sửa bảng.
- Kiến trúc: `src/app/App.jsx` nạp `public/legacy/index.html` qua `LegacyHost`. Legacy là script thuần nên đọc logic từ `window.meobooksFeatures`, do App gắn lên trước.
- CI/CD: `.github/workflows/deploy-pages.yml` chạy khi push lên `main`. Quy trình: Node 22, chạy `node test/*.test.mjs`, `npm run build`, upload `dist` rồi deploy GitHub Pages. Mọi push lên `main` đều deploy production.

## 2. Bản đồ thư mục
- `src/main.jsx`: entry React. `src/app/`: `App.jsx` (gắn features, nạp legacy), `LegacyHost.jsx`.
- `src/features/`: logic thuần, không React/DOM, test bằng node.
  - `srs.js` (SM-2, `planToday`), `answer.js` (chấm đáp án), `smart-session.js` (buổi học JLPT).
  - `roadmap.js` (Lantern Lane: chọn cấp, lọc sách), `dashboard.js` (biểu đồ, mục tiêu ngày).
  - `noitu.js`, `mochi-pet.js`, `pomodoro.js`, `reader.js`, `youtube-text.js`.
  - `grammar-review.js`, `grammar-page.js`, `vocab.js`, `plan.js`, `sync-policy.js`, `seed.js` (dữ liệu tài khoản mới), `data-merge.js`.
- `src/ui/`: giao diện React đã tách.
  - `dashboard.js` (Home), `n2-roadmap.js` (Lantern Lane).
  - `notebook-planner.js`, `notebook-merger.js` (My Notebooks: tab sổ, gộp sổ).
  - `games-hub.js` (Bắn Từ, Nối Từ), `jlpt-game.js`, `jlpt-study.js`, `jlpt-vocab.js`.
  - `grammar-lesson.js`, `grammar-review.js`, `yt-listening.js`, `mochi-pet.js`, `book-viewer.js`, `read-view.js`.
  - `index.js` gom export cho legacy.
- `src/data/`: dữ liệu tĩnh. `grammar-exercises-n2.js` (`EXERCISES_N2`, khóa `n2-shinkanzen-NN`), `ui-data.js` (theme, font, sticker, câu nói Mochi), `sticker-assets.js` (ảnh base64).
- `src/styles/`: `global.css`, `legacy.css`.
- `public/legacy/`: app cũ (`index.html`) và `services.js`. Sửa legacy là sửa file tĩnh này, không qua Vite.
- `test/`: 81 file `*.test.mjs` dùng `node:assert`.

## 3. Quy tắc kiểm thử (`test/`)
- Mỗi file chạy độc lập bằng `node test/<tên>.test.mjs`. CI chạy toàn bộ. Hàm `t` đặt `process.exitCode = 1` khi có lỗi, nên build fail.
- `grammar-exercises-n2.test.mjs` khóa cấu trúc `EXERCISES_N2`:
  - Id khớp `n2-shinkanzen-\d{2,3}` và không trùng. Mẫu 01 có đúng 6 câu, các mẫu khác có 3–4 câu.
  - Mỗi mẫu có ít nhất 2 loại câu. Mỗi câu có `type` thuộc `mcq | fill | order`, `q` dài trên 5 ký tự, `why` dài trên 10 ký tự.
  - `mcq`: 2–4 lựa chọn, không trùng, `answer` là chỉ số hợp lệ.
  - `fill`: đề có chỗ trống `（　）` (full-width), `answer` không rỗng, và `answer` nằm trong `accept`.
  - `order`: `words` ghép lại phải có đúng ký tự của `sentence`, không được sẵn đúng thứ tự, số mảnh từ 4 đến 7.
  - Mẫu mới (khác 01) phải có cả `mcq` lẫn `fill` hoặc `order`.
- Khi sửa dữ liệu: giữ nguyên tên khóa `type/q/why/options/answer/accept/words/sentence` và dấu `（　）` full-width.

## 4. Quy tắc làm việc cho AI (tiết kiệm token)
- Không in lại file lớn. Chỉ xuất diff/patch hoặc sửa trực tiếp file. Không dùng comment cắt cụt kiểu `// giữ nguyên phần còn lại`.
- Trước khi hoàn tất: chạy `node test/*.test.mjs` và `npm run build`. Nếu chưa có `node_modules` thì chạy `npm install` trước.
- Git: commit rồi push thẳng `main` bằng `git push origin main`. Không tạo nhánh phụ, không mở PR.
- Sau khi xong: báo cáo ngắn 3–5 gạch đầu dòng.
- Push lên `main` kích hoạt deploy production (xem mục 1).
