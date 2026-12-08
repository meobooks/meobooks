# Nhập truyện bằng Supabase Table Editor

Project: `mewhocbai` (Supabase → **Table Editor**). Không cần SQL.

## Bước 1: Tạo bộ truyện (làm một lần)

Bảng **`story_series`** → nút **Insert** → **Insert row**.

| Cột | Điền gì |
|---|---|
| `slug` | Mã đường dẫn, ví dụ `lantern-lane-n2` (chữ thường, số, dấu `-`). |
| `title_ja` | Tên tiếng Nhật. Bắt buộc. |
| `title_vi` | Tên tiếng Việt. Bắt buộc trước khi publish. |
| `genre` | Một trong: isekai, rebirth, comeback, palace, detective, school, slice, fantasy. Hoặc để trống. |
| `level` | `n1`, `n2` hoặc `mixed`. |
| `sort` | Số thứ tự hiển thị (nhỏ lên trước). |
| `cover_path` | Tên file ảnh trong bucket `story-covers`, ví dụ `lantern-lane.webp`. Hoặc để trống. |
| `status` | Giữ `draft`. |

Để trống: `id`, `created_at`, `updated_at`.

## Bước 2: Thêm từng chương

Bảng **`story_chapters`** → **Insert** → **Insert row**. Làm lại cho mỗi chương.

| Cột | Điền gì |
|---|---|
| `series_slug` | Đúng `slug` của bộ truyện. Bắt buộc. |
| `chapter_number` | Số chương, bắt đầu từ 1, không trùng trong cùng bộ. Bắt buộc. |
| `title_ja` / `title_vi` | Tên chương. |
| `body_ja` | Nội dung tiếng Nhật. Mỗi dòng là một đoạn. |
| `translation_vi` | Bản dịch tiếng Việt. Mỗi dòng là một đoạn. |
| `note` | Ghi chú nội bộ (không hiện cho người đọc). Không ghi thông tin riêng tư. |
| `status` | Giữ `draft`. |

Để trống: `id`, `series_id` (tự điền từ `series_slug`), `slug` (tự tạo, ví dụ `lantern-lane-n2-ch-001`), `created_at`, `updated_at`.

**Đánh dấu ngữ pháp trong `body_ja`:**

```
若い{{n2-shinkanzen-01|がゆえ}}の失敗。
```

- `n2-shinkanzen-01` là cột `id` của bảng `roadmap_lessons`.
- Không lồng `{{ }}`, không dùng dấu `|` trong phần chữ hiển thị.
- Nếu sai, **Save** sẽ báo lỗi và dòng đó không được lưu. Sửa rồi Save lại.

## Bước 3: Kiểm tra trước khi publish

Mở **Table Editor** → mục **Views** → xem:

- **`story_content_check`**: mỗi chương một dòng. Cột `issues` phải trống.
- **`story_series_check`**: mỗi bộ truyện một dòng. Cột `issues` phải trống.

Nếu có nội dung trong `issues`, đọc dòng chữ đó, sửa bảng gốc rồi xem lại.

## Bước 4: Publish

1. Mở `story_series`, đổi `status` từ `draft` sang `published`, rồi **Save**.
2. Mở `story_chapters`, đổi `status` của từng chương sang `published`, rồi **Save**.

Nếu chương còn thiếu nội dung (`title_vi`, `body_ja`, `translation_vi`), Save sẽ báo lỗi và chương vẫn ở `draft`.

Người đọc chỉ thấy chương khi **cả bộ truyện và chương** đều `published`. Publish theo thứ tự nào cũng được.

## Ẩn truyện

Đổi `status` về `draft`. Đừng xóa chương: xóa chương sẽ xóa tiến độ đọc của người dùng.

## Lưu ý

- Không sửa `id`, `series_id`, `created_at`, `updated_at`.
- Không đổi `chapter_number` của chương đã có người đọc.
- Đổi `slug` của bộ truyện sẽ tự cập nhật `series_slug` của các chương.
- Rê chuột vào tên cột trong Table Editor để xem mô tả ngắn.
