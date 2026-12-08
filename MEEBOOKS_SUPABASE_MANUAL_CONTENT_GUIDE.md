# Nhập truyện bằng Supabase Table Editor

Project: `mewhocbai` (Supabase → **Table Editor**).

## 1. Tạo bộ truyện (một lần)

Bảng **`story_series`** → **Insert** → **Insert row**.

| Cột | Điền gì |
|---|---|
| `slug` | Mã đường dẫn, ví dụ `lantern-lane-n2` (chữ thường, số, dấu `-`). |
| `title_ja` | Tên truyện tiếng Nhật. |
| `title_vi` | Tên truyện tiếng Việt. Bắt buộc trước khi publish. |
| `genre` | Một trong: isekai, rebirth, comeback, palace, detective, school, slice, fantasy. Hoặc để trống. |
| `level` | `n1`, `n2` hoặc `mixed`. |
| `sort` | Số thứ tự hiển thị (nhỏ lên trước). |
| `cover_path` | Tên file ảnh trong bucket `story-covers`, hoặc để trống. |
| `status` | Giữ `draft` khi nhập. |

Để trống `id`, `created_at`, `updated_at`.

## 2. Thêm từng chương

Bảng **`story_chapters`** → **Insert** → **Insert row**.

| Cột | Điền gì |
|---|---|
| `series_slug` | Đúng `slug` của bộ truyện. Bắt buộc. |
| `chapter_number` | Số nguyên từ 1, không trùng trong cùng bộ. |
| `title_vi` | Tên chương tiếng Việt. Bắt buộc trước khi publish. |
| `title_ja` | Tên chương tiếng Nhật. Không bắt buộc; có thể để trống. |
| `body_ja` | Toàn bộ nội dung chương. Có thể viết tiếng Việt và tiếng Nhật đan xen trong cùng một trường. |
| `translation_vi` | Bản dịch tiếng Việt riêng. Không bắt buộc; để `NULL` nếu nội dung đã có tiếng Việt đan xen trong `body_ja`. |
| `note` | Ghi chú nội bộ, không hiển thị cho người đọc. |
| `status` | Giữ `draft` khi nhập. |

Để trống `id`, `series_id` (tự điền), `slug` (tự tạo), `created_at`, `updated_at`.

**Ví dụ nội dung `body_ja`:**

```text
Rạp chiếu phim Ánh Sao sắp đóng cửa. Tường Vy đứng lặng trước tấm biển cũ.

彼女は{{n2-shinkanzen-01|がゆえ}}に、もう一度ここへ来た。
Vì lý do ấy, cô lại một lần nữa quay trở về nơi này.
```

- Chỉ đánh dấu những cụm tiếng Nhật cần tương tác Grammar ID theo mẫu `{{grammar-id|chữ}}`.
- ID phải tồn tại trong `roadmap_lessons.id`.
- Không lồng `{{ }}` và không dùng dấu `|` trong phần chữ hiển thị.
- Giữ các đoạn văn cách nhau bằng xuống dòng; Reader hiển thị từng dòng thành đoạn.
- Không cần dịch toàn bộ chương sang tiếng Nhật.

## 3. Kiểm tra trước khi publish

Trong **Views**, kiểm tra:
- `story_content_check`: cột `issues` của chương cần trống.
- `story_series_check`: cột `issues` của bộ truyện cần trống.

## 4. Publish

1. Publish series bằng cách đổi `story_series.status` thành `published`.
2. Publish từng chương bằng cách đổi `story_chapters.status` thành `published`.

Điều kiện publish chương:
- `title_vi` có nội dung.
- `body_ja` có nội dung.
- `title_ja` được phép NULL hoặc để trống.
- `translation_vi` được phép NULL hoặc để trống.

Người đọc chỉ thấy chương khi cả series và chương đều `published`. Nếu `translation_vi` có nội dung, Reader vẫn hiện nút xem bản dịch; nếu NULL/rỗng, nút đó tự ẩn.

## 5. Ẩn truyện và lưu ý

- Đổi `status` về `draft` để ẩn truyện.
- Không xóa chương: xóa chương sẽ xóa tiến độ đọc của người dùng.
- Không sửa `id`, `series_id`, `created_at`, `updated_at`.
- Không đổi `chapter_number` của chương đã có người đọc.
