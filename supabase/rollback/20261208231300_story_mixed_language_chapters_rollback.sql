-- Rollback cho 20261208231300_story_mixed_language_chapters.sql.
-- Khôi phục publish guard và story_content_check theo migration 20261208000000.
-- Không thay đổi schema, RLS, GRANT, policy hoặc dữ liệu.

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

create or replace view public.story_content_check
with (security_invoker = true) as
with base as (
  select
    c.id, c.series_id, c.chapter_number, c.slug, c.status,
    c.title_vi, c.title_ja, c.body_ja, c.translation_vi,
    s.slug as series_slug, s.status as series_status,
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

revoke all on public.story_content_check from anon, authenticated;

comment on column public.story_chapters.title_ja is
  'Tên chương tiếng Nhật. Bắt buộc trước khi publish.';
comment on column public.story_chapters.title_vi is
  'Tên chương tiếng Việt. Bắt buộc trước khi publish.';
comment on column public.story_chapters.body_ja is
  'Nội dung tiếng Nhật. Bắt buộc trước khi publish. Ngữ pháp đánh dấu: {{grammar-id|chữ}}, ID lấy từ roadmap_lessons.id. Không lồng ngoặc, không xuống dòng trong ngoặc.';
comment on column public.story_chapters.translation_vi is
  'Bản dịch tiếng Việt. Bắt buộc trước khi publish. Mỗi dòng là một đoạn.';
