-- Sửa view public.story_series_check: kiểm tra ảnh bìa theo object key thực tế 'story-covers/<cover_path>'.
-- Ảnh bìa được lưu trong bucket story-covers với key có folder prefix; frontend (story-data.js, coverObjectKey)
-- tạo public URL từ đúng key này. Điều kiện cũ o.name = s.cover_path làm cảnh báo sai cho các series đã có ảnh.
-- Chỉ thay đổi định nghĩa view và comment. Không đụng dữ liệu, CHECK constraint, bucket hay file trong Storage.
-- Migration 20261208000000 giữ nguyên, không sửa.

create or replace view public.story_series_check
with (security_invoker = true) as
select
  s.id as series_id,
  s.slug,
  s.status,
  (select count(*) from public.story_chapters c where c.series_id = s.id) as chapter_count,
  (select count(*) from public.story_chapters c where c.series_id = s.id and c.status = 'published') as published_chapter_count,
  coalesce(
    array(
      select i
      from unnest(array[
        case when btrim(coalesce(s.title_vi, '')) = '' then 'Thiếu title_vi' end,
        case when s.cover_path is not null and not exists (
               select 1 from storage.objects o
               where o.bucket_id = 'story-covers' and o.name = 'story-covers/' || s.cover_path)
             then 'cover_path chưa có file trong bucket story-covers' end,
        case when s.status = 'published' and not exists (
               select 1 from public.story_chapters c
               where c.series_id = s.id and c.status = 'published')
             then 'Series đã published nhưng chưa có chương published' end
      ]) as i
      where i is not null
    ),
    '{}'
  ) as issues
from public.story_series s;

revoke all on public.story_series_check from anon, authenticated;

comment on column public.story_series.cover_path is 'Tên file ảnh bìa (ví dụ lantern-lane.webp), không kèm thư mục. File nằm trong bucket story-covers với key story-covers/<tên file>. Để trống nếu chưa có.';
