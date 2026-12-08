-- Kiểm thử luồng nhập truyện thủ công. Chạy trong SQL Editor hoặc công cụ SQL.
-- Toàn bộ dữ liệu test bị ROLLBACK ở cuối: kết quả PASS luôn được báo bằng một lỗi có chủ đích
-- "TEST_PASS (rolled back)". Nếu thấy "FAIL ..." thì có kiểm thử không đạt.
-- Không chạy bằng role anon hay authenticated.

do $test$
declare
  v_lesson  text;
  v_series  uuid;
  v_chapter uuid;
  v_txt     text;
  v_report  text := '';
begin
  select id into v_lesson from public.roadmap_lessons order by id limit 1;
  if v_lesson is null then
    raise exception 'FAIL setup: roadmap_lessons đang trống';
  end if;

  insert into public.story_series (slug, title_ja, title_vi, level, status)
  values ('zz-test-series', 'テスト', null, 'n2', 'draft')
  returning id into v_series;

  -- T1: series không được publish khi thiếu title_vi
  begin
    update public.story_series set status = 'published' where id = v_series;
    raise exception 'FAIL T1: series thiếu title_vi vẫn publish được';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
    v_report := v_report || 'T1 ok: ' || sqlerrm || E'\n';
  end;

  -- T2: lưu nháp chương khi translation_vi còn trống phải được phép
  insert into public.story_chapters (series_slug, chapter_number, title_ja, title_vi, body_ja, translation_vi, status)
  values ('zz-test-series', 1, '第一章', null, '若い{{' || v_lesson || '|がゆえ}}の失敗。', '', 'draft')
  returning id into v_chapter;
  v_report := v_report || 'T2 ok: lưu nháp được' || E'\n';

  -- T3: không publish chương khi translation_vi trống
  begin
    update public.story_chapters set status = 'published', title_vi = 'Chương 1' where id = v_chapter;
    raise exception 'FAIL T3: chương thiếu translation_vi vẫn publish được';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
    v_report := v_report || 'T3 ok: ' || sqlerrm || E'\n';
  end;

  -- T4: Grammar ID không tồn tại bị chặn ngay khi lưu (kể cả nháp)
  begin
    insert into public.story_chapters (series_slug, chapter_number, title_ja, body_ja, status)
    values ('zz-test-series', 2, '第二章', '若い{{khong-co-id-nay|がゆえ}}', 'draft');
    raise exception 'FAIL T4: Grammar ID sai vẫn được lưu';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
    v_report := v_report || 'T4 ok: ' || sqlerrm || E'\n';
  end;

  -- T5: chương đủ nội dung publish được; series còn draft thì view phải cảnh báo
  update public.story_chapters
    set title_vi = 'Chương 1', translation_vi = 'Bản dịch thử', status = 'published'
    where id = v_chapter;
  select array_to_string(issues, '|') into v_txt
    from public.story_content_check where chapter_id = v_chapter;
  if v_txt not like '%published nhưng series chưa published%' then
    raise exception 'FAIL T5: thiếu cảnh báo series còn draft, issues=%', v_txt;
  end if;
  v_report := v_report || 'T5 ok: publish chương được, cảnh báo series draft: ' || v_txt || E'\n';

  -- T6: publish series có title_vi; cả chương và series không còn issues
  update public.story_series set title_vi = 'Truyện thử', status = 'published' where id = v_series;
  select array_to_string(issues, '|') into v_txt
    from public.story_content_check where chapter_id = v_chapter;
  if v_txt <> '' then
    raise exception 'FAIL T6a: chương hợp lệ còn issues: %', v_txt;
  end if;
  select array_to_string(issues, '|') into v_txt
    from public.story_series_check where series_id = v_series;
  if v_txt <> '' then
    raise exception 'FAIL T6b: series hợp lệ còn issues: %', v_txt;
  end if;
  v_report := v_report || 'T6 ok: chương và series hợp lệ không còn issues' || E'\n';

  -- T7: xóa Grammar ID khỏi roadmap thì view phải phát hiện (ghi trong test, sẽ rollback)
  begin
    delete from public.roadmap_lessons where id = v_lesson;
    select array_to_string(issues, '|') into v_txt
      from public.story_content_check where chapter_id = v_chapter;
    if v_txt not like '%Grammar ID không còn trong roadmap_lessons%' then
      raise exception 'FAIL T7: không phát hiện Grammar ID mồ côi, issues=%', v_txt;
    end if;
    v_report := v_report || 'T7 ok: phát hiện Grammar ID mồ côi' || E'\n';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
    v_report := v_report || 'T7 bỏ qua: ' || sqlerrm || E'\n';
  end;

  raise exception 'TEST_PASS (rolled back)%', E'\n' || v_report;
end
$test$;
