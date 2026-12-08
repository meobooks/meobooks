# MEEBOOKS – SESSION HANDOFF (Story)

**Cập nhật:** 2026-12-08
**Phạm vi:** MEEBOOKS – STORY / nhập truyện trực tiếp qua Supabase Table Editor
**Project Supabase:** `mewhocbai` (ref `dlbmzzawxmedyulfduib`, region ap-southeast-1)
**Repo:** `meobooks/meobooks`, branch `main`

## 1. Trạng thái tổng quát

Quy trình nhập truyện trực tiếp trên Table Editor đã hoàn thiện và đã kiểm thử trên database thật.
Người dùng không cần SQL INSERT. Hướng dẫn: `MEEBOOKS_SUPABASE_MANUAL_CONTENT_GUIDE.md`.

Các việc trong bàn giao cũ đã được xử lý:
- Đọc định nghĩa `story_check_grammar_marks`: xong. Hàm kiểm tra annotation và Grammar ID, không SECURITY DEFINER, không có EXECUTE cho anon/authenticated.
- Quyền SELECT của anon trên `roadmap_books` và `roadmap_lessons`: xong. Policy `roadmap_*_read` cho phép `anon, authenticated` đọc (`qual = true`). Đây là cấu hình có chủ đích cho trang học.
- Đối chiếu hướng dẫn với database thật: xong, hướng dẫn mới đã viết theo cột và trigger thật.
- `02_check_story_content_readonly.sql`: file này không có trong repo ở commit hiện tại. Không kiểm tra được.

## 2. Thay đổi database (đã áp dụng)

Migration `story_manual_entry` (file `supabase/migrations/20261208000000_story_manual_entry.sql`) đã chạy thành công trên `mewhocbai`:
- Trigger `story_chapters_publish_guard` (BEFORE INSERT/UPDATE trên `story_chapters`): khi `status = 'published'` yêu cầu `title_ja`, `title_vi`, `body_ja`, `translation_vi` không rỗng.
- Trigger `story_series_publish_guard` (BEFORE INSERT/UPDATE trên `story_series`): khi `status = 'published'` yêu cầu `title_vi` không rỗng.
- Hàm `story_chapter_publish_guard()`, `story_series_publish_guard()`: revoke EXECUTE khỏi public, anon, authenticated.
- View `story_content_check` (một dòng mỗi chương) và `story_series_check` (một dòng mỗi bộ), cột `issues text[]`. Đều `security_invoker = true`, đã revoke mọi quyền khỏi anon và authenticated.
- `COMMENT ON` cho bảng và các cột của `story_series`, `story_chapters` (hiện trong Table Editor).

Không thay đổi: bảng, cột, khóa, index, RLS policy, GRANT của bảng, dữ liệu, `story_progress`, `roadmap_*`, các hàm/trigger cũ.

Trạng thái sau migration (đã xác minh):
- `story_series`: 0 dòng. `story_chapters`: 0 dòng. `story_progress`: 0 dòng.
- Quyền bảng truyện: anon và authenticated chỉ có SELECT. Không có INSERT/UPDATE cho anon/authenticated.
- Quyền hàm: anon, authenticated, public đều không có EXECUTE trên các hàm `story_*`.
- Security advisor: chỉ còn cảnh báo có sẵn `auth_leaked_password_protection` (không liên quan).

Rollback (`supabase/rollback/20261208000000_story_manual_entry_rollback.sql`): đã chạy thử trong transaction và `ROLLBACK`. Production không đổi. Chưa áp dụng thật. Nếu cần gỡ, chạy file này.

## 3. Kiểm thử đã chạy

- Toàn bộ `test/*.test.mjs`: 86/86 đạt (sau mọi thay đổi).
- SQL test `supabase/tests/story_manual_entry_test.sql`: 7/7 đạt trên database thật. Test chạy trong DO block và luôn kết thúc bằng lỗi có chủ đích `TEST_PASS (rolled back)`. Kiểm tra sau đó: bảng truyện vẫn 0 dòng.
  - T1 series publish thiếu title_vi bị chặn.
  - T2 nháp chương thiếu bản dịch được lưu.
  - T3 chương thiếu translation_vi không publish được.
  - T4 Grammar ID sai bị chặn khi lưu.
  - T5 chương đủ nội dung publish được; view cảnh báo series còn draft.
  - T6 chương và series hợp lệ không còn issues.
  - T7 xóa Grammar ID khỏi roadmap: view phát hiện được.
- Test SQL không tự chạy trong CI. Phải chạy thủ công trong SQL Editor (xem đầu file).

## 4. Git

- `6e5ef0d` feat(story): nhập truyện trực tiếp trên Supabase Table Editor
  (migration, rollback, SQL test, hướng dẫn).
- Commit chứa file này là commit tiếp theo trên `main`.
- Trạng thái push: xem báo cáo cuối phiên. Push thẳng lên `main` theo yêu cầu người dùng.
- Không có secret trong file mới (đã quét). Không commit `.env`.

## 5. Vấn đề còn tồn tại / rủi ro

1. **Grammar check chỉ quét `body_ja`.** Annotation `{{id|chữ}}` đặt trong `translation_vi` hoặc `note` không được kiểm tra.
2. **Kiểm tra nội dung kiến thức chưa nằm trong DB.** `auditChapter` (front-end, `src/features/story-grammar.js`) kiểm tra các trường `meaning`, `connection`, `context`, `example`, `translation`, `structure`, `level` của mục ngữ pháp. Trigger DB không kiểm tra những trường này. Chỉ phát hiện khi chạy audit trong app.
3. **Giới hạn 1.000 dòng của PostgREST.** `roadmap_lessons` có 637 dòng. Một số truy vấn trong app dùng `select('*')` không phân trang (ví dụ `src/ui/grammar-review.js`). Khi dữ liệu vượt 1.000 dòng, kết quả sẽ bị cắt. Chưa xử lý.
4. **Xóa chương xóa tiến độ đọc.** `story_progress.chapter_id` có `ON DELETE CASCADE`. Hướng dẫn đã cảnh báo, nhưng chưa có ràng buộc DB.
5. **Đổi `chapter_number` của chương đã có người đọc** có thể làm sai tiến độ `readCount` trong app. Chỉ có cảnh báo trong hướng dẫn.
6. **Chưa có UI kiểm tra riêng.** Kiểm tra dựa vào view trong Table Editor. Không có nút trong app.
7. **File `02_check_story_content_readonly.sql` không có trong repo.** Không rõ bản thật đang ở đâu.
8. **Tool `tools/story-sql` (sinh SQL INSERT)** vẫn còn, giữ nguyên theo bàn giao. Các chương nó sinh ra là `draft`, nên không bị ảnh hưởng bởi trigger publish. Khi publish bằng SQL phải dùng `status = 'published'` và đủ nội dung.
9. **Khớp file và database:** SQL áp dụng trên database khớp file migration, trừ phần comment đầu file.

## 6. Công việc dang dở

Không có công việc đang dở trong phạm vi nhập truyện.

Gợi ý cho phiên sau (không bắt buộc):
- Thêm kiểm tra annotation trong `translation_vi` vào `story_check_grammar_marks` (cần migration mới, có rollback, có phê duyệt).
- Xử lý phân trang hoặc giới hạn cho `roadmap_lessons` trước khi vượt 1.000 dòng.
- Thêm `02_check_story_content_readonly.sql` vào repo nếu tìm được bản gốc.

## 7. Quy tắc vẫn áp dụng

- Không mở quyền INSERT/UPDATE cho anon hoặc authenticated.
- Mọi migration có file migration, file rollback, giải thích tác động, và được phê duyệt trước khi áp dụng thật.
- Không thay đổi có tính phá hủy (xóa bảng, xóa dữ liệu, đổi khóa) nếu chưa được phê duyệt.
- Không xóa chương để nhập lại.

## 8. Prompt cho phiên Claude tiếp theo

> Bạn tiếp quản MEEBOOKS – STORY tại repo `meobooks/meobooks` (branch `main`), project Supabase `mewhocbai` (ref `dlbmzzawxmedyulfduib`).
> Đọc `MEEBOOKS_SESSION_HANDOFF.md` và `MEEBOOKS_SUPABASE_MANUAL_CONTENT_GUIDE.md` trước.
> Quy trình nhập truyện trên Table Editor đã hoàn thiện (migration `story_manual_entry` đã áp dụng). Đừng làm lại phần đó.
> Việc đầu tiên: xác minh trạng thái thật bằng truy vấn chỉ đọc (định nghĩa trigger/hàm, số dòng `story_*`, `list_migrations`), rồi chạy `test/*.test.mjs`.
> Sau đó chọn một trong các việc ở mục 5–6 của handoff. Mọi thay đổi DB phải có migration, rollback, và được người dùng phê duyệt trước khi áp dụng thật. Không mở quyền ghi cho anon/authenticated.
> Cập nhật `MEEBOOKS_SESSION_HANDOFF.md` sau mỗi giai đoạn lớn.
