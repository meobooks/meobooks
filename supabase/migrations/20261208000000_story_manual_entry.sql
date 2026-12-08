-- MEEBOOKS: hỗ trợ nhập truyện trực tiếp trên Supabase Table Editor.
--
-- Tác động (đã kiểm tra trên database thật trước khi viết):
--   * Không tạo/xóa/đổi bảng, cột, khóa, RLS policy, hay quyền GRANT của bảng truyện.
--   * Không mở quyền INSERT/UPDATE cho anon hoặc authenticated.
--   * Không đụng story_progress, roadmap_books, roadmap_lessons.
--   * Hai bảng truyện hiện có 0 dòng nên không có dữ liệu cũ nào bị ảnh hưởng.
--   * Chỉ thêm: (1) trigger chặn đặt 'published' khi thiếu nội dung, (2) hai view kiểm tra
--     chỉ role quản trị đọc được, (3) chú thích cột hiển thị trong Table Editor.
--   * Trigger chặn chỉ có tác dụng khi ghi trạng thái 'published'. Lưu nháp không bị ảnh hưởng.
--
-- Rollback: xem supabase/rollback/20261208000000_story_manual_entry_rollback.sql

-- ============================================================
-- 1. Chặn publish khi nội dung chưa đủ
-- ============================================================

create or replace function public.story_chapter_publish_guard()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  if new.status = 'published' then
    if btrim(coalesce(new.title_ja, '')) = '' then
      raise exception using message = 'Không thể publish chương: thiếu title_ja (tên chương tiếng Nhật)';
    end if;
    if btrim(coalesce(new.title_vi, '')) = '' then
      raise exception using message = 'Không thể publish chương: thiếu title_vi (tên chương tiếng Việt)';
    end if;
    if btrim(coalesce(new.body_ja, '')) = '' then
      raise exception using message = 'Không thể publish chương: body_ja (nội dung tiếng Nhật) đang trống';
    end if;
    if btrim(coalesce(new.translation_vi, '')) = '' then
      raise exception using message = 'Không thể publish chương: translation_vi (bản dịch tiếng Việt) đang trống';
    end if;
  end if;
  return new;
end $$;

create or replace function public.story_series_publish_guard()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  if new.status = 'published' and btrim(coalesce(new.title_vi, '')) = '' then
    raise exception using message = 'Không thể publish series: thiếu title_vi (tên truyện tiếng Việt)';
  end if;
  return new;
end $$;

-- Tên trigger được chọn để chạy sau story_chapters_prepare (gán series_id, slug) và trước story_set_updated_at.
drop trigger if exists story_chapters_publish_guard on public.story_chapters;
create trigger story_chapters_publish_guard
  before insert or update on public.story_chapters
  for each row execute function public.story_chapter_publish_guard();

drop trigger if exists story_series_publish_guard on public.story_series;
create trigger story_series_publish_guard
  before insert or update on public.story_series
  for each row execute function public.story_series_publish_guard();

-- Trigger function không cần ai gọi trực tiếp.
revoke execute on function public.story_chapter_publish_guard() from public, anon, authenticated;
revoke execute on function public.story_series_publish_guard() from public, anon, authenticated;

-- ============================================================
-- 2. View kiểm tra trước khi publish (đọc bằng Table Editor)
--    security_invoker = true và revoke bên dưới: anon/authenticated không đọc được.
-- ============================================================

-- Một dòng cho mỗi chương. issues rỗng nghĩa là chương đủ điều kiện publish.
create or replace view public.story_content_check
with (security_invoker = true) as
with base as (
  select
    c.id,
    c.series_id,
    c.chapter_number,
    c.slug,
    c.status,
    c.title_vi,
    c.title_ja,
    c.body_ja,
    c.translation_vi,
    s.slug as series_slug,
    s.status as series_status,
    row_number() over (partition by c.series_id order by c.chapter_number) as seq
  from public.story_chapters c
  left join public.story_series s on s.id = c.series_id
),
marks as (
  select
    b.id,
    array(
      select distinct btrim(m[1])
      from regexp_matches(coalesce(b.body_ja, ''), '\{\{([^{}|]*)\|([^{}|]*)\}\}', 'g') as m
    ) as ids
  from base b
),
missing as (
  select
    mk.id,
    array(
      select x
      from unnest(mk.ids) as x
      where not exists (select 1 from public.roadmap_lessons r where r.id = x)
    ) as missing_ids
  from marks mk
)
select
  b.id as chapter_id,
  b.series_slug,
  b.chapter_number,
  b.slug as chapter_slug,
  b.series_status,
  b.status as chapter_status,
  coalesce(
    array(
      select i
      from unnest(array[
        case when b.series_id is null then 'Không gắn được series: kiểm tra series_slug' end,
        case when btrim(coalesce(b.title_vi, '')) = '' then 'Thiếu title_vi' end,
        case when btrim(coalesce(b.body_ja, '')) = '' then 'body_ja đang trống' end,
        case when btrim(coalesce(b.translation_vi, '')) = '' then 'translation_vi đang trống' end,
        case when b.seq <> b.chapter_number then 'Số chương không liên tục từ 1 (thiếu một số)' end,
        case when cardinality(mi.missing_ids) > 0
             then 'Grammar ID không còn trong roadmap_lessons: ' || array_to_string(mi.missing_ids, ', ') end,
        case when b.status = 'published' and b.series_status is distinct from 'published'
             then 'Chương đã published nhưng series chưa published nên người đọc chưa thấy' end
      ]) as i
      where i is not null
    ),
    '{}'
  ) as issues
from base b
left join missing mi on mi.id = b.id;

-- Một dòng cho mỗi series.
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

revoke all on public.story_content_check from anon, authenticated;
revoke all on public.story_series_check from anon, authenticated;

-- ============================================================
-- 3. Hướng dẫn điền ngay trong Table Editor (hiện khi rê chuột vào tên cột)
-- ============================================================

comment on table public.story_series is 'Bộ truyện. Tạo một dòng cho mỗi bộ. Đổi status sang published để hiện trên website.';
comment on column public.story_series.id is 'Tự sinh (UUID). Để trống.';
comment on column public.story_series.slug is 'Mã đường dẫn, chữ thường, số và dấu gạch ngang. Ví dụ: lantern-lane-n2. Các chương dùng mã này trong series_slug.';
comment on column public.story_series.title_ja is 'Tên truyện tiếng Nhật. Bắt buộc.';
comment on column public.story_series.title_vi is 'Tên truyện tiếng Việt. Bắt buộc trước khi publish.';
comment on column public.story_series.genre is 'Một trong: isekai, rebirth, comeback, palace, detective, school, slice, fantasy. Để trống nếu không cần.';
comment on column public.story_series.level is 'n1, n2 hoặc mixed. Mặc định n2.';
comment on column public.story_series.sort is 'Thứ tự hiển thị, số nhỏ lên trước. Mặc định 0.';
comment on column public.story_series.status is 'draft: ẩn. published: hiện. Chỉ publish khi story_series_check không còn issues.';
comment on column public.story_series.cover_path is 'Tên file ảnh bìa trong bucket story-covers (ví dụ lantern-lane.webp). Để trống nếu chưa có.';
comment on column public.story_series.created_at is 'Tự sinh. Để trống.';
comment on column public.story_series.updated_at is 'Tự cập nhật. Để trống.';

comment on table public.story_chapters is 'Chương truyện. Mỗi chương một dòng. Xem story_content_check trước khi publish.';
comment on column public.story_chapters.id is 'Tự sinh (UUID). Để trống.';
comment on column public.story_chapters.series_slug is 'BẮT BUỘC. Nhập đúng slug của series, ví dụ lantern-lane-n2. Database tự điền series_id.';
comment on column public.story_chapters.series_id is 'Tự điền từ series_slug. Để trống.';
comment on column public.story_chapters.chapter_number is 'BẮT BUỘC. Số nguyên từ 1, không trùng trong cùng series.';
comment on column public.story_chapters.slug is 'Để trống để tự tạo (ví dụ lantern-lane-n2-ch-001).';
comment on column public.story_chapters.title_ja is 'Tên chương tiếng Nhật. Bắt buộc trước khi publish.';
comment on column public.story_chapters.title_vi is 'Tên chương tiếng Việt. Bắt buộc trước khi publish.';
comment on column public.story_chapters.body_ja is 'Nội dung tiếng Nhật. Bắt buộc trước khi publish. Ngữ pháp đánh dấu: {{grammar-id|chữ}}, ID lấy từ roadmap_lessons.id. Không lồng ngoặc, không xuống dòng trong ngoặc.';
comment on column public.story_chapters.translation_vi is 'Bản dịch tiếng Việt. Bắt buộc trước khi publish. Mỗi dòng là một đoạn.';
comment on column public.story_chapters.note is 'Ghi chú nội bộ. Không ghi thông tin riêng tư. Không hiển thị cho người đọc.';
comment on column public.story_chapters.status is 'draft: ẩn. published: hiện (khi series cũng published). Trigger chặn publish nếu thiếu nội dung.';
comment on column public.story_chapters.created_at is 'Tự sinh. Để trống.';
comment on column public.story_chapters.updated_at is 'Tự cập nhật. Để trống.';
