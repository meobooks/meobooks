# Sinh SQL nhập truyện

Chuyển một bản thảo truyện (JSON) thành file SQL để dán vào Supabase SQL Editor.

## Quy trình

1. Bạn đưa nội dung bộ truyện cho Claude. Claude lập bản thảo JSON theo mẫu `examples/sample-manuscript.json`.
2. Chạy kiểm tra và sinh SQL:

   ```
   node tools/story-sql/generate.mjs ban-thao.json --out nhap-truyen.sql
   ```

   Thêm `--ids ids.txt` (danh sách id từ `roadmap_lessons`, mỗi dòng một id) để kiểm tra Grammar ID ngay trên máy. Nếu không có, SQL vẫn kiểm tra Grammar ID khi chạy trên database.

3. Nếu có lỗi, công cụ in ra từng lỗi và không sinh SQL. Sửa bản thảo rồi chạy lại.
4. Mở Supabase → **SQL Editor** → **New query**, dán toàn bộ nội dung file, rồi bấm **Run**.

## Chế độ

- `new_series` (mặc định): tạo một series mới và toàn bộ chương.
- `append_chapters`: thêm chương vào series đã có. Series phải tồn tại và các số chương không được trùng.

## Quy tắc an toàn

- Mọi bản ghi mới là `draft`. SQL không bao giờ đặt `published`.
- Trước khi ghi, SQL kiểm tra: series đã tồn tại chưa, slug chương đã tồn tại chưa, Grammar ID có trong `roadmap_lessons` không. Nếu có vấn đề, lỗi được báo ra và không ghi gì.
- Toàn bộ chạy trong một transaction (`BEGIN … COMMIT`). Nếu một dòng lỗi, không dòng nào được lưu.
- Không dùng `ON CONFLICT`, không ghi đè truyện cũ, không xóa dữ liệu, không đụng `story_progress`.
- `series_id` và `id` không được nhập. Database tự sinh UUID và tự liên kết chương với series qua `series_slug`.
- Nội dung được bọc trong chuỗi dollar-quoted, nên dấu nháy đơn, dấu `$`, xuống dòng và tiếng Nhật được giữ nguyên.

## Chạy thử trước

Thêm `--dry-run` để sinh SQL kết thúc bằng `ROLLBACK`. Chạy trong SQL Editor, bạn sẽ thấy số chương sẽ được thêm, và không có gì được ghi.

```
node tools/story-sql/generate.mjs ban-thao.json --dry-run --out thu.sql
```

## Chạy kiểm thử

```
node test/story-sql.test.mjs
```
