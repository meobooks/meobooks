# MEEBOOKS – Hướng dẫn nhập truyện bằng một lệnh SQL

## Quan trọng: nhập là công khai ngay

Mọi series và chương nhập bằng template này được **published ngay** khi lệnh chạy thành công. Người đọc sẽ thấy truyện trên website ngay lập tức. Kiểm tra kỹ nội dung trước khi Run.

## Cách dùng

1. Mở Supabase > **SQL Editor**, dán toàn bộ file `MEEBOOKS_STORY_SQL_TEMPLATE.sql`.
2. Điền mục **A** (series) và mục **B** (chương). Chỉ sửa chỗ có chú thích "ĐIỀN".
3. Nhấn **Run** một lần.

Lệnh tự **COMMIT** ở cuối nếu không có lỗi. Không có bước xem trước rồi mới quyết định ghi.

Muốn chỉ thử mà không ghi: sao chép file, đổi dòng `COMMIT;` cuối cùng thành `ROLLBACK;` trong bản sao, rồi chạy bản sao đó. Không chạy bản thử trên production nếu không cần thiết.

Không cần Table Editor. Không cần viết SQL riêng cho từng chương. Không cần tự tạo UUID hay slug (có thể để trống để tự sinh).

## Quy tắc an toàn

- Toàn bộ lệnh nằm trong một transaction (`BEGIN` … `COMMIT`). Nếu bất kỳ bước kiểm tra hoặc ghi nào lỗi, toàn bộ bị rollback.
- Slug series hoặc slug chương đã tồn tại sẽ bị từ chối. Không có `ON CONFLICT DO UPDATE`, không có lệnh `DELETE`, không ghi đè dữ liệu cũ.
- Template chặn các placeholder còn sót: chữ "ĐIỀN" trong title hoặc body, và slug mẫu `ten-slug-series`.
- Không thay đổi RLS, GRANT, trigger hay view.

## Mục A: thông tin series

| Trường | Bắt buộc | Ý nghĩa và giá trị hợp lệ |
|---|---|---|
| `slug` | Có | Chữ thường, số và dấu gạch ngang. Không được trùng series đã có. |
| `title_vi` | Có | Tên truyện tiếng Việt. |
| `title_ja` | Không | Tên tiếng Nhật. Để `NULL` nếu chưa có. Không tự lấy `title_vi` thay thế. Chuỗi rỗng hoặc chỉ có khoảng trắng được lưu thành `NULL`. |
| `genre` | Không | `NULL` hoặc một trong: `isekai`, `rebirth`, `comeback`, `palace`, `detective`, `school`, `slice`, `fantasy`. |
| `level` | Có | `n1`, `n2` hoặc `mixed`. |
| `sort` | Không | Số nhỏ đứng trước trong danh sách. Mặc định 0. |
| `cover_path` | Không | `NULL` hoặc tên file ảnh `.jpg`, `.jpeg`, `.png`, `.webp` (chữ thường). Ví dụ: `bia-1.webp`. |

## Mục B: danh sách chương

Mỗi chương là một dòng trong `VALUES`, theo thứ tự cột:

```
(chapter_number, slug, title_vi, title_ja, body_ja, translation_vi, note)
```

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| `chapter_number` | Có | Số nguyên từ 1 trở lên. Không được trùng trong cùng lệnh. |
| `slug` | Không | Để `NULL` để tự sinh theo số chương, ví dụ `ten-slug-series-ch-001`. Nếu đặt tay, chỉ dùng chữ thường, số và dấu gạch ngang. Không được trùng slug chương đã có. |
| `title_vi` | Có | Tên chương tiếng Việt. |
| `title_ja` | Không | Tên chương tiếng Nhật, hoặc `NULL`. Chuỗi rỗng hoặc chỉ có khoảng trắng được lưu thành `NULL`. |
| `body_ja` | Có | Nội dung chương. Dán nguyên văn giữa `$mb_body$` và `$mb_body$`. |
| `translation_vi` | Không | Bản dịch riêng, hoặc `NULL` nếu nội dung đã có tiếng Việt trong `body_ja`. Không được chứa `{{` hoặc `}}`. Có thể dán giữa `$mb_tr$` và `$mb_tr$` nếu bản dịch có dấu nháy. |
| `note` | Không | Ghi chú nội bộ, hoặc `NULL`. |

### Cách viết body_ja

- Dán nguyên văn. Tiếng Việt và tiếng Nhật có thể xen kẽ.
- **Mỗi dòng là một đoạn.** Dòng trống bị bỏ khi hiển thị.
- Dấu nháy đơn `'`, dấu nháy kép `"`, dấu `\`, `%`, emoji và Unicode được giữ nguyên.
- Khoảng trắng và xuống dòng ở đầu và cuối nội dung được cắt. Các dòng ở giữa giữ nguyên.

### Nội dung chứa chuỗi phân cách

Template dùng dollar-quote `$mb_body$` (và `$mb_tr$` cho bản dịch) thay vì `$body$`, để giảm nguy cơ trùng với nội dung.

Nếu nội dung vô tình chứa đúng chuỗi `$mb_body$` (hoặc `$mb_tr$`), chuỗi đó sẽ kết thúc phần nội dung sớm. Phần còn lại bị hiểu là SQL và lệnh báo `syntax error`. Vì toàn bộ là một transaction, không có dòng nào được ghi. Khi gặp lỗi này, hãy đổi tên tag trong toàn bộ file (ví dụ `$mb_body2$`) cho cả mở và đóng, rồi chạy lại.

### Grammar ID (tùy chọn)

- Dạng đánh dấu: `{{grammar-id|văn bản}}`. Ví dụ: `彼女は{{n2-shinkanzen-01|際}}、静かに笑った。`
- `grammar-id` phải tồn tại trong bảng `roadmap_lessons`. Nếu không, lệnh bị hủy và thông báo ghi rõ ID sai.
- Không lồng ngoặc. Mỗi đánh dấu phải có đủ `{{`, `|` và `}}`.
- Chương không có Grammar ID vẫn nhập bình thường.

### Thêm chương

Copy một khối chương, đổi số `chapter_number`, và đảm bảo các dòng trước đều có dấu phẩy. Dòng cuối trong `VALUES` không có dấu phẩy.

## Kiểm tra trước khi ghi và báo cáo sau khi ghi

- **Trước khi ghi** (mục C): chuẩn hóa dữ liệu và kiểm tra slug, số chương, title, body, placeholder, bản dịch. Grammar ID được trigger của database kiểm tra khi ghi, nên lỗi Grammar ID xuất hiện ở bước ghi và vẫn rollback toàn bộ.
- **Ghi** (mục D): tạo series và chương ở trạng thái `published`.
- **Báo cáo sau khi ghi** (mục E): hiện trạng thái và cột `van_de`. Các truy vấn này chỉ đọc. Cột `van_de` rỗng nghĩa là chương đủ điều kiện.
- **Lưu** (mục F): `COMMIT` ghi và publish.

Không cần sửa mục C đến F.

## Những trường trong yêu cầu nhưng không có trong database

| Trường | Tình trạng | Cách xử lý |
|---|---|---|
| `description` của series | Bảng `story_series` không có cột này | Template không lưu. Cần migration mới nếu muốn lưu. |
| `sort` của chương | Bảng `story_chapters` không có cột này | Thứ tự chương dựa trên `chapter_number`. Không lưu `sort`. |

## Giới hạn đã biết

- **Thời gian chạy:** Dashboard SQL Editor có giới hạn thời gian khoảng 1–2 phút. Hãy thử với một phần trước khi nhập truyện dài.
- **Kích thước lệnh:** Chưa kiểm chứng giới hạn kích thước văn bản dán vào SQL Editor.
- Nếu lệnh bị timeout, toàn bộ bị hủy, không có dữ liệu dở dang. Template không hỗ trợ nhập thêm chương vào series đã có: lần chạy sau sẽ bị chặn vì trùng slug series.

## Trạng thái schema production

- Migration `story_title_ja_nullable` đã áp dụng trên production (`mewhocbai`). `story_series.title_ja` nullable, CHECK không rỗng vẫn giữ.
- Template tương thích với schema production hiện tại.

## Kiểm thử

### Trên production (transaction rollback, không ghi dữ liệu)
- Chạy nguyên khối nhập của ví dụ 3 chương, kết thúc bằng lệnh raise để rollback. Kết quả: series và 3 chương ở `published`; `title_ja` NULL đúng ở series và hai chương; `translation_vi` NULL ở hai chương; checksum `body_ja` và `translation_vi` khớp với file gốc. Sau đó kiểm tra lại: không còn dòng thử nào.

### Trên bản sao cục bộ (Postgres 16, schema dựng lại từ định nghĩa production và hai migration trong repo)
Chạy 24 ca, tất cả đạt:

| Ca | Kết quả |
|---|---|
| Template nguyên gốc còn placeholder | Bị chặn. |
| Ví dụ 3 chương: series và chương ghi ra `published`, `title_ja` NULL | Đạt. |
| Không còn cờ publish và bước UPDATE | Đạt. |
| `title_ja` chỉ có khoảng trắng | Lưu thành NULL, không lấy `title_vi`. |
| Thiếu `title_vi` của series | Bị chặn. |
| Thiếu `title_vi` của chương | Bị chặn. |
| Thiếu `body_ja` | Bị chặn. |
| Grammar ID sai | Bị chặn bởi trigger; rollback toàn bộ. |
| `translation_vi` có `{{...}}` | Bị chặn. |
| Trùng slug series đã có | Bị chặn. |
| Trùng slug chương đã có | Bị chặn. |
| Trùng `chapter_number` | Bị chặn. |
| Slug tự sinh và slug đặt tay | Đúng. |
| Lỗi giữa chừng | Không có dòng dở dang. |
| Nội dung chứa `$mb_body$` | Lỗi `syntax error`, không ghi gì. |
| Rollback migration khi còn `title_ja` NULL | Bị chặn. |
| Commit thật trên bản sao cục bộ | Đạt. Checksum khớp file gốc. |

### Chỉ phân tích tĩnh (chưa chạy thực tế)
- Giới hạn kích thước lệnh và timeout trên giao diện Dashboard SQL Editor.
- Ca `title_vi` của chương chỉ có khoảng trắng: được chặn bằng cùng logic với chuỗi rỗng (`btrim`), nhưng không chạy riêng.
- Hiển thị trên website (danh sách, đọc chương, Grammar ID bấm được, mobile): cần kiểm tra bằng trình duyệt trên URL website thật.

## Lỗi thường gặp

| Thông báo | Nguyên nhân | Cách sửa |
|---|---|---|
| `Bạn chưa đổi slug mẫu "ten-slug-series"` | Quên đổi slug ở mục A | Đặt slug thật. |
| `Slug series "..." đã tồn tại` | Đã có series cùng slug | Đổi slug. |
| `Slug chương "..." đã tồn tại` | Chương cùng slug đã có | Đổi slug hoặc để `NULL`. |
| `Grammar ID không tồn tại trong roadmap_lessons` | ID viết sai | Sửa theo `roadmap_lessons`. |
| `Vẫn còn chữ "ĐIỀN"` | Chưa thay nội dung mẫu | Thay toàn bộ phần mẫu. |
| `Trùng chapter_number` | Hai chương cùng số | Đánh số lại. |
| `translation_vi không được chứa ký hiệu` | Đánh dấu nằm trong bản dịch | Xóa đánh dấu khỏi bản dịch. |
| `syntax error` gần `$mb_body$` | Nội dung chứa đúng chuỗi phân cách | Đổi tên tag trong toàn bộ file. |
