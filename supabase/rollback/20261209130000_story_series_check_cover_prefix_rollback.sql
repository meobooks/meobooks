-- Rollback cho supabase/migrations/20261209130000_story_series_check_cover_prefix.sql
-- Khôi phục định nghĩa view story_series_check trước khi sửa (so khớp o.name = s.cover_path).
-- Chỉ thay định nghĩa view và comment. Không chạm dữ liệu, bucket, hay file trong Storage.
-- Lưu ý: sau rollback, view lại báo sai cảnh báo ảnh bìa cho các series có ảnh nằm trong folder story-covers/.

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
               where o.bucket_id = 'story-covers' and o.name = s.cover_path)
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

comment on column public.story_series.cover_path is 'Tên file ảnh bìa trong bucket story-covers (ví dụ lantern-lane.webp). Để trống nếu chưa có.';
