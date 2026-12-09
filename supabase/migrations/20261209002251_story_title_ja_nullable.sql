-- MEEBOOKS – STORY: cho phép story_series.title_ja nhận NULL (tiêu đề tiếng Nhật không bắt buộc).
-- Chỉ bỏ NOT NULL. Giữ nguyên CHECK story_series_title_ja_not_blank:
--   NULL được chấp nhận; chuỗi rỗng hoặc toàn khoảng trắng vẫn bị từ chối.
-- Không đổi dữ liệu, RLS, GRANT, trigger, view hay hàm.
-- Chạy sau 20261208231300_story_mixed_language_chapters.sql (tên file trong repo; version trên production là 20261208230334).
-- Rollback: supabase/rollback/20261209002251_story_title_ja_nullable_rollback.sql

alter table public.story_series alter column title_ja drop not null;

comment on column public.story_series.title_ja is
  'Tên truyện tiếng Nhật. Không bắt buộc; để NULL nếu chưa có.';
