-- Kiểm thử quy tắc chương Việt – Nhật đan xen.
-- Chạy bằng role quản trị. Dữ liệu test nằm trong transaction và luôn ROLLBACK.
-- Kết quả đạt kết thúc bằng exception có chủ đích TEST_PASS (rolled back).

do $test$
declare
  v_lesson text;
  v_series uuid;
  v_chapter_mixed uuid;
  v_chapter_bilingual uuid;
  v_txt text;
  v_report text := '';
begin
  select id into v_lesson from public.roadmap_lessons order by id limit 1;
  if v_lesson is null then
    raise exception 'FAIL setup: roadmap_lessons đang trống';
  end if;

  insert into public.story_series (slug, title_ja, title_vi, level, status)
  values ('zz-mixed-test-series', 'テスト', 'Truyện kiểm thử', 'n2', 'draft')
  returning id into v_series;

  -- T1: lưu draft không cần title_ja và không cần translation_vi.
  insert into public.story_chapters
    (series_slug, chapter_number, title_ja, title_vi, body_ja, translation_vi, status)
  values
    ('zz-mixed-test-series', 1, null, 'Buổi chiếu cuối cùng',
     E'Đây là văn xuôi tiếng Việt.\n彼女は{{' || v_lesson || '|微笑んだ}}。',
     null, 'draft')
  returning id into v_chapter_mixed;
  v_report := v_report || 'T1 ok: draft mixed-language, title_ja/translation_vi NULL được lưu' || E'\\n';

  -- T2: chương mixed-language được publish dù title_ja và translation_vi NULL.
  update public.story_chapters
    set status = 'published'
    where id = v_chapter_mixed;
  select array_to_string(issues, '|') into v_txt
    from public.story_content_check where chapter_id = v_chapter_mixed;
  if v_txt not like '%series chưa published%' or v_txt like '%Thiếu title_ja%' or v_txt like '%translation_vi đang trống%' then
    raise exception 'FAIL T2: mixed chapter không được chấp nhận đúng cách, issues=%', v_txt;
  end if;
  v_report := v_report || 'T2 ok: publish mixed-language khi thiếu title_ja/translation_vi' || E'\\n';

  -- T3: tương thích ngược với chương có title_ja và bản dịch riêng.
  insert into public.story_chapters
    (series_slug, chapter_number, title_ja, title_vi, body_ja, translation_vi, status)
  values
    ('zz-mixed-test-series', 2, '最後の上映', 'Chương song ngữ',
     '彼女は映画館を見つめた。', 'Cô nhìn về phía rạp chiếu phim.', 'published')
  returning id into v_chapter_bilingual;
  v_report := v_report || 'T3 ok: chương có title_ja + translation_vi vẫn publish được' || E'\\n';

  -- T4: Grammar ID sai vẫn bị trigger cũ chặn khi lưu.
  begin
    insert into public.story_chapters (series_slug, chapter_number, title_vi, body_ja, status)
    values ('zz-mixed-test-series', 3, 'Chương lỗi', '若い{{khong-co-id|がゆえ}}', 'draft');
    raise exception 'FAIL T4: Grammar ID sai vẫn được lưu';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
    v_report := v_report || 'T4 ok: Grammar ID sai bị chặn' || E'\\n';
  end;

  -- T5: series publish; hai chương hợp lệ không còn issues.
  update public.story_series set status = 'published' where id = v_series;
  select array_to_string(issues, '|') into v_txt
    from public.story_content_check where chapter_id = v_chapter_mixed;
  if coalesce(v_txt, '') <> '' then
    raise exception 'FAIL T5a: mixed chapter còn issues: %', v_txt;
  end if;
  select array_to_string(issues, '|') into v_txt
    from public.story_content_check where chapter_id = v_chapter_bilingual;
  if coalesce(v_txt, '') <> '' then
    raise exception 'FAIL T5b: bilingual chapter còn issues: %', v_txt;
  end if;
  select array_to_string(issues, '|') into v_txt
    from public.story_series_check where series_id = v_series;
  if coalesce(v_txt, '') <> '' then
    raise exception 'FAIL T5c: series còn issues: %', v_txt;
  end if;
  v_report := v_report || 'T5 ok: cả hai kiểu chương và series không còn issues' || E'\\n';

  raise exception 'TEST_PASS (rolled back)%', E'\\n' || v_report;
end
$test$;
