-- =====================================================================
-- VÍ DỤ: 3 chương GIẢ LẬP (dữ liệu thử). KHÔNG chạy trên production:
-- lệnh này sẽ PUBLISH ngay series và chương giả lập 'vi-du-ba-chuong'.
-- Dùng để xem mẫu điền. Khi nhập truyện thật, dùng MEEBOOKS_STORY_SQL_TEMPLATE.sql.
-- =====================================================================
-- MEEBOOKS – MẪU NHẬP TRUYỆN MỘT LẦN (SUPABASE SQL EDITOR)
-- =====================================================================
-- CẢNH BÁO: mọi series và chương trong mẫu này được PUBLISH NGAY khi Run thành công.
-- Người đọc trên website sẽ thấy chúng ngay lập tức. Kiểm tra kỹ trước khi Run.
--
-- CÁCH DÙNG
--   1. Mở Supabase > SQL Editor, dán toàn bộ file này.
--   2. Điền mục A (series) và mục B (các chương). Chỉ sửa những chỗ có chú thích "ĐIỀN".
--   3. Nhấn Run một lần. Lệnh TỰ COMMIT ở cuối (mục F) nếu không có lỗi.
--   Muốn chỉ thử, không ghi: sao chép file, đổi dòng COMMIT cuối thành ROLLBACK trong bản sao.
--
-- AN TOÀN
--   - Toàn bộ lệnh nằm trong một transaction. Nếu có lỗi, không có dòng nào được ghi.
--   - Không ghi đè dữ liệu cũ: slug series hoặc slug chương đã tồn tại sẽ bị từ chối.
--   - Không cần sửa phần C và D. Các phần đó tự kiểm tra và tự ghi.
--
-- Hướng dẫn chi tiết: MEEBOOKS_STORY_SQL_GUIDE.md
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- A. THÔNG TIN SERIES (điền đúng một dòng)
-- ---------------------------------------------------------------------
create temp table _in_series (
  slug text,
  title_vi text,
  title_ja text,
  genre text,
  level text,
  sort integer,
  cover_path text
) on commit drop;

insert into _in_series (slug, title_vi, title_ja, genre, level, sort, cover_path) values (
  'vi-du-ba-chuong',
  'Truyện ví dụ ba chương',
  NULL,
  NULL,
  'n2',
  0,
  NULL
);

-- ---------------------------------------------------------------------
-- B. DANH SÁCH CHƯƠNG (mỗi chương là một khối, copy để thêm chương)
--    Thứ tự cột trong mỗi dòng:
--      chapter_number, slug, title_vi, title_ja, body_ja, translation_vi, note
--    - chapter_number: ĐIỀN số thứ tự 1, 2, 3... Không được trùng.
--    - slug: để NULL để tự sinh (ví dụ ten-slug-series-ch-001).
--    - title_vi: ĐIỀN bắt buộc.
--    - title_ja: ĐIỀN hoặc để NULL (tùy chọn).
--    - body_ja: ĐIỀN bắt buộc. Dán nguyên văn giữa $mb_body$ và $mb_body$.
--      Tiếng Việt và tiếng Nhật có thể xen kẽ. Mỗi dòng là một đoạn.
--      Nội dung không được chứa chuỗi $mb_body$ (xem mục B trong hướng dẫn).
--      Grammar ID (tùy chọn) viết dạng {{grammar-id|chữ}}, ví dụ {{n2-shinkanzen-01|際}}.
--    - translation_vi: ĐIỀN hoặc để NULL (tùy chọn). Không được chứa {{ hoặc }}.
--    - note: ĐIỀN hoặc để NULL (tùy chọn).
--    Dòng cuối của VALUES không có dấu phẩy; các dòng trước đều có dấu phẩy.
-- ---------------------------------------------------------------------
create temp table _in_chapters (
  chapter_number integer,
  slug text,
  title_vi text,
  title_ja text,
  body_ja text,
  translation_vi text,
  note text
) on commit drop;

insert into _in_chapters (chapter_number, slug, title_vi, title_ja, body_ja, translation_vi, note) values
(1, NULL, 'Chương thử nghiệm một', NULL, $mb_body$
Đây là đoạn văn thử nghiệm đầu tiên, có dấu nháy kép “như thế này” và dấu nháy đơn 'như thế này'.
彼女は{{n2-shinkanzen-01|際}}、静かに笑った。
Dòng này kiểm tra dấu tiếng Việt: ăâđêôơư, ạảấầẩẫậ, và ký tự đặc biệt 🌸.
Dòng cuối có dấu gạch chéo ngược \ và dấu phần trăm %.
$mb_body$, NULL, 'Ghi chú thử nghiệm chương 1'),
(2, NULL, 'Chương thử nghiệm hai', '第二話', $mb_body$
Chương này có bản dịch riêng ở trường translation_vi.
文章はここにあります。
Đoạn cuối của chương hai.
$mb_body$, $mb_tr$Chương này có bản dịch riêng ở trường translation_vi.
Đây là bản dịch thử nghiệm.$mb_tr$, NULL),
(3, 'vi-du-chuong-ba', 'Chương thử nghiệm ba', NULL, $mb_body$
Chương ba chỉ có tiếng Việt để kiểm tra trường hợp title_ja và translation_vi đều NULL.
Đây là dòng thứ hai của chương ba.
$mb_body$, NULL, NULL);

-- ---------------------------------------------------------------------
-- C. CHUẨN HÓA VÀ KIỂM TRA (tự động, không cần sửa)
-- ---------------------------------------------------------------------
create temp table _ready_chapters on commit drop as
select
  c.chapter_number,
  coalesce(nullif(btrim(c.slug), ''), s.slug || '-ch-' || lpad(c.chapter_number::text, 3, '0')) as slug,
  btrim(coalesce(c.title_vi, '')) as title_vi,
  nullif(btrim(coalesce(c.title_ja, '')), '') as title_ja,
  btrim(coalesce(c.body_ja, ''), E' \t\r\n') as body_ja,
  nullif(btrim(coalesce(c.translation_vi, '')), '') as translation_vi,
  nullif(btrim(coalesce(c.note, '')), '') as note
from _in_chapters c
cross join _in_series s;

do $check$
declare
  v_slug text;
  v_title text;
  v_bad text;
begin
  select slug, btrim(coalesce(title_vi, '')) into v_slug, v_title from _in_series;

  if v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'Slug series không hợp lệ: "%". Chỉ dùng chữ thường, số và dấu gạch ngang.', coalesce(v_slug, '(trống)');
  end if;
  if v_slug = 'ten-slug-series' then
    raise exception 'Bạn chưa đổi slug mẫu "ten-slug-series" ở mục A.';
  end if;
  if exists (select 1 from public.story_series where slug = v_slug) then
    raise exception 'Slug series "%" đã tồn tại. Chọn slug khác (không ghi đè dữ liệu cũ).', v_slug;
  end if;
  if v_title = '' then
    raise exception 'Thiếu title_vi của series.';
  end if;
  if v_title like '%ĐIỀN%' then
    raise exception 'title_vi của series vẫn còn chữ "ĐIỀN": bạn chưa thay nội dung mẫu.';
  end if;
  if not exists (select 1 from _ready_chapters) then
    raise exception 'Chưa có chương nào trong mục B.';
  end if;

  if exists (select 1 from _ready_chapters where chapter_number is null or chapter_number < 1) then
    raise exception 'chapter_number phải là số nguyên từ 1 trở lên.';
  end if;

  select chapter_number::text into v_bad from _ready_chapters
    group by chapter_number having count(*) > 1 limit 1;
  if v_bad is not null then
    raise exception 'Trùng chapter_number % trong danh sách chương.', v_bad;
  end if;

  select slug into v_bad from _ready_chapters
    group by slug having count(*) > 1 limit 1;
  if v_bad is not null then
    raise exception 'Trùng slug chương "%" trong danh sách.', v_bad;
  end if;

  select slug into v_bad from _ready_chapters
    where slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' limit 1;
  if v_bad is not null then
    raise exception 'Slug chương "%" không hợp lệ. Chỉ dùng chữ thường, số và dấu gạch ngang.', v_bad;
  end if;

  select r.slug into v_bad from _ready_chapters r
    join public.story_chapters e on e.slug = r.slug limit 1;
  if v_bad is not null then
    raise exception 'Slug chương "%" đã tồn tại trong database (không ghi đè).', v_bad;
  end if;

  if exists (select 1 from _ready_chapters where title_vi = '') then
    raise exception 'Có chương thiếu title_vi.';
  end if;
  if exists (select 1 from _ready_chapters where title_vi like '%ĐIỀN%') then
    raise exception 'Có title_vi vẫn còn chữ "ĐIỀN": bạn chưa thay nội dung mẫu.';
  end if;
  if exists (select 1 from _ready_chapters where body_ja = '') then
    raise exception 'Có chương thiếu body_ja (nội dung truyện).';
  end if;
  if exists (select 1 from _ready_chapters where body_ja like '%ĐIỀN%') then
    raise exception 'Vẫn còn chữ "ĐIỀN" trong body_ja: bạn chưa thay nội dung mẫu.';
  end if;
  if exists (select 1 from _ready_chapters
             where translation_vi like '%{{%' or translation_vi like '%}}%') then
    raise exception 'translation_vi không được chứa ký hiệu đánh dấu {{...}}.';
  end if;
end
$check$;

-- ---------------------------------------------------------------------
-- D. GHI DỮ LIỆU (mặc định PUBLISHED)
--    title_ja để NULL nếu không có; không tự thay bằng title_vi.
--    Trigger trong database kiểm tra Grammar ID trong body_ja.
--    Nếu có Grammar ID sai, lỗi sẽ hiện ra và toàn bộ lệnh bị hủy.
-- ---------------------------------------------------------------------
insert into public.story_series (slug, title_ja, title_vi, genre, level, sort, status, cover_path)
select
  slug,
  nullif(btrim(coalesce(title_ja, '')), ''),
  btrim(title_vi),
  nullif(btrim(coalesce(genre, '')), ''),
  level,
  coalesce(sort, 0),
  'published',
  nullif(btrim(coalesce(cover_path, '')), '')
from _in_series;

insert into public.story_chapters (series_slug, chapter_number, slug, title_ja, title_vi, body_ja, translation_vi, note, status)
select
  s.slug,
  r.chapter_number,
  r.slug,
  r.title_ja,
  r.title_vi,
  r.body_ja,
  r.translation_vi,
  r.note,
  'published'
from _ready_chapters r
cross join _in_series s
order by r.chapter_number;

-- ---------------------------------------------------------------------
-- E. ĐỐI CHIẾU SAU KHI GHI (chỉ để xem; mục F vẫn COMMIT tự động)
--    Cột van_de rỗng nghĩa là chương đủ điều kiện. Các truy vấn này không thay đổi dữ liệu.
-- ---------------------------------------------------------------------
select s.slug, s.status as trang_thai_series, s.title_vi, s.title_ja,
       (select count(*) from public.story_chapters c where c.series_id = s.id) as so_chuong
from public.story_series s
where s.slug = (select slug from _in_series);

select c.chapter_number, c.slug, c.status as trang_thai,
       (select array_to_string(k.issues, ' | ') from public.story_content_check k where k.chapter_id = c.id) as van_de
from public.story_chapters c
where c.series_slug = (select slug from _in_series)
order by c.chapter_number;

-- ---------------------------------------------------------------------
-- F. LƯU
--    COMMIT ghi toàn bộ vào database và publish ngay. Lỗi ở bất kỳ bước nào trước đó đã làm rollback.
-- ---------------------------------------------------------------------
COMMIT;
