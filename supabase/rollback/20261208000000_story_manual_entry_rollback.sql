-- Rollback cho supabase/migrations/20261208000000_story_manual_entry.sql
-- Chỉ gỡ phần đã thêm. Không chạm dữ liệu truyện, tiến độ đọc, hay bảng roadmap.
-- Sau khi chạy, nhập truyện trở lại như trước: publish không còn bị chặn tự động.

drop trigger if exists story_chapters_publish_guard on public.story_chapters;
drop trigger if exists story_series_publish_guard on public.story_series;

drop view if exists public.story_content_check;
drop view if exists public.story_series_check;

drop function if exists public.story_chapter_publish_guard();
drop function if exists public.story_series_publish_guard();

comment on table public.story_series is null;
comment on column public.story_series.id is null;
comment on column public.story_series.slug is null;
comment on column public.story_series.title_ja is null;
comment on column public.story_series.title_vi is null;
comment on column public.story_series.genre is null;
comment on column public.story_series.level is null;
comment on column public.story_series.sort is null;
comment on column public.story_series.status is null;
comment on column public.story_series.cover_path is null;
comment on column public.story_series.created_at is null;
comment on column public.story_series.updated_at is null;

comment on table public.story_chapters is null;
comment on column public.story_chapters.id is null;
comment on column public.story_chapters.series_slug is null;
comment on column public.story_chapters.series_id is null;
comment on column public.story_chapters.chapter_number is null;
comment on column public.story_chapters.slug is null;
comment on column public.story_chapters.title_ja is null;
comment on column public.story_chapters.title_vi is null;
comment on column public.story_chapters.body_ja is null;
comment on column public.story_chapters.translation_vi is null;
comment on column public.story_chapters.note is null;
comment on column public.story_chapters.status is null;
comment on column public.story_chapters.created_at is null;
comment on column public.story_chapters.updated_at is null;
