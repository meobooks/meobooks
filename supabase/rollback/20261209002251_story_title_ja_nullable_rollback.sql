-- Rollback cho 20261209002251_story_title_ja_nullable.sql.
-- Khôi phục NOT NULL cho story_series.title_ja.
-- Chỉ chạy được khi không còn series nào có title_ja NULL; nếu còn, lệnh dừng và không đổi gì.

do $rb$
begin
  if exists (select 1 from public.story_series where title_ja is null) then
    raise exception 'Không thể rollback: còn series có title_ja NULL. Hãy điền title_ja trước.';
  end if;
end
$rb$;

alter table public.story_series alter column title_ja set not null;

comment on column public.story_series.title_ja is
  'Tên truyện tiếng Nhật. Bắt buộc.';
