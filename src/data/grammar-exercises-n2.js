// Bài tập cho các mẫu ngữ pháp N2. Khóa là id của dòng trong roadmap_lessons (quyển n2-shinkanzen).
// Nội dung lý thuyết lấy từ Supabase; file này chỉ thêm bài tập. Mẫu nào chưa có bài thì không hiện phần bài tập.
// Loại bài: 'mcq' (answer = chỉ số đáp án), 'fill' (answer + accept), 'order' (words + sentence).

export const EXERCISES_N2 = {
  'n2-shinkanzen-01': [
    {
      type: 'mcq',
      q: '会議（　）際に、資料を配ってください。',
      options: ['の', 'な', 'を', 'で'],
      answer: 0,
      why: 'Danh từ đi với 際 cần の: 会議の際に.',
    },
    {
      type: 'mcq',
      q: 'Câu nào đúng ngữ pháp?',
      options: ['学生際に、割引があります。', '学生の際に、割引があります。'],
      answer: 1,
      why: 'Danh từ phải có の trước 際: 学生の際に (khi là sinh viên thì có giảm giá).',
    },
    {
      type: 'fill',
      q: '地震が起きた（　）、慌てずに行動してください。',
      answer: '際に',
      accept: ['際に', '際'],
      why: '起きた際に = khi động đất xảy ra (Vた + 際に).',
    },
    {
      type: 'fill',
      q: '試験の（　）には、携帯電話の電源を切ってください。',
      answer: '際',
      accept: ['際'],
      why: 'Nの際には: 際 + には để nhấn mạnh "vào lúc ấy".',
    },
    {
      type: 'order',
      q: 'Sắp xếp thành câu đúng. (Khi gửi email xong, tôi đã kiểm tra tệp đính kèm.)',
      words: ['添付ファイルを', '確認しました。', '際に、', 'メールを', '送った'],
      sentence: 'メールを送った際に、添付ファイルを確認しました。',
      why: 'Vた + 際に、 đứng trước mệnh đề chính.',
    },
    {
      type: 'order',
      q: 'Sắp xếp thành câu đúng. (Khi làm thủ tục ở quầy lễ tân, cần có giấy tờ tùy thân.)',
      words: ['身分証が', '必要です。', '受付で', '手続きをする', '際に、'],
      sentence: '受付で手続きをする際に、身分証が必要です。',
      why: 'Vる + 際に、: 手続きをする際に = khi làm thủ tục.',
    },
  ],
};
