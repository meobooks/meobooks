# MEEBOOKS – SESSION HANDOFF (Story)

**Cập nhật:** 2026-12-08  
**Phạm vi:** MEEBOOKS – STORY / nội dung chương Việt – Nhật đan xen  
**Project Supabase:** `mewhocbai` (ref `dlbmzzawxmedyulfduib`, region ap-southeast-1)  
**Repo:** `meobooks/meobooks`

## 1. Quyết định nội dung mới

Người dùng xác nhận:
- `title_vi` bắt buộc khi publish chương.
- `title_ja` không bắt buộc.
- `body_ja` bắt buộc và chứa toàn bộ nội dung chương, cho phép tiếng Việt + tiếng Nhật đan xen.
- `translation_vi` không bắt buộc; NULL nếu không có bản dịch riêng.

Không dịch toàn bộ truyện sang tiếng Nhật. Các câu tiếng Nhật có thể gắn Grammar ID theo cú pháp `{{grammar-id|chữ}}`.

## 2. Kiểm tra frontend đã thực hiện

Đã đọc các file trên `main`:
- `src/features/story-data.js`
- `src/features/story-grammar.js`
- `src/ui/story-reader.js`
- `src/ui/annotated-story.js`

Kết luận:
- `chapterParagraphs(row.body_ja)` tách đoạn theo dòng và giữ văn bản gốc.
- `AnnotatedStory` hiển thị đoạn thường và chỉ làm tương tác với phần có Grammar ID hợp lệ trong inventory.
- `translation_vi` được đọc riêng; nút xem bản dịch chỉ hiện khi có đoạn bản dịch.
- Tiêu đề Reader dùng `row.title_ja || chapter.title`, còn `chapter.title` ưu tiên `title_vi`; vì vậy để trống `title_ja` vẫn có tiêu đề tiếng Việt.
- Chưa cần sửa frontend cho luồng này.

## 3. Migration chuẩn bị

Migration mới:
`supabase/migrations/20261208231300_story_mixed_language_chapters.sql`

Rollback:
`supabase/rollback/20261208231300_story_mixed_language_chapters_rollback.sql`

SQL test:
`supabase/tests/story_mixed_language_chapters_test.sql`

Migration chỉ:
- Thay `story_chapter_publish_guard()` để chỉ bắt buộc `title_vi` và `body_ja`.
- Thay `story_content_check` để không báo thiếu `title_ja` / `translation_vi`.
- Giữ `security_invoker = true` và revoke quyền view khỏi anon/authenticated.
- Cập nhật COMMENT ON cho bốn cột chương.

Không đổi schema, dữ liệu, RLS, GRANT, policy hoặc quyền truy cập. Không áp dụng production.

## 4. Đối chiếu database thật lúc 2026-12-08 23:13 +07

- Project ref `dlbmzzawxmedyulfduib` phản hồi đúng migration history; migration story hiện có version `20261208153112` (`story_manual_entry`).
- `story_series` hiện có 1 dòng: `mua-hoa-no-muon` / **Mùa Hoa Nở Muộn**, status `published`.
- `story_chapters` hiện có 0 dòng.
- `story_content_check` đang có `security_invoker=true`; quyền SELECT chỉ được cấp cho `postgres` (không thấy anon/authenticated).
- Publish guard hiện tại yêu cầu cả `title_ja`, `title_vi`, `body_ja`, `translation_vi`.
- `story_check_grammar_marks()` đã được gọi thử với Grammar ID giả; function đã từ chối đúng.
- Đã kiểm tra regex: dạng một backslash trong SQL regex nhận diện `{{id|chữ}}`; dạng hai backslash không nhận diện. Migration mới dùng dạng đúng cho view `story_content_check`, sửa lỗi regex hiện tại của view.

## 5. Trạng thái thực thi và giới hạn

- Đã thử tạo branch GitHub `feat/story-mixed-language-chapters` nhưng GitHub integration trả 403 `Resource not accessible by integration`.
- Vì vậy chưa ghi file lên GitHub, chưa commit/push, chưa tạo PR.
- Chưa áp dụng migration lên Supabase production.
- Bộ file trong gói bàn giao là bản chuẩn bị để review; cần kiểm tra cú pháp và chạy SQL test trên môi trường phù hợp trước khi áp dụng production.
