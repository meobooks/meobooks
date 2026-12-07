// Dữ liệu trang ngữ pháp N2 (mẫu). Mỗi mẫu gồm lý thuyết và bài tập; thêm mẫu mới bằng cách thêm một object vào mảng.
// Loại bài tập: 'mcq' (answer = chỉ số đáp án), 'fill' (answer + accept), 'order' (words + sentence).

export const GRAMMAR_N2 = [
  {
    id: 'sai',
    title: '～際(に)',
    meaning: 'Khi, vào lúc, nhân dịp (cách nói trang trọng, hay gặp trong văn bản)',
    forms: ['Vる + 際(に)', 'Vた + 際(に)', 'Vている + 際(に)', 'Nの + 際(に)'],
    examples: [
      { ja: '日本に来る際に、パスポートを忘れないでください。', vi: 'Khi đến Nhật Bản, xin đừng quên hộ chiếu.' },
      { ja: '会議に参加した際に、気になった点を質問しました。', vi: 'Khi tham gia cuộc họp, tôi đã đặt câu hỏi về những điểm còn băn khoăn.' },
      { ja: '食事をしている際に、電話がかかってきました。', vi: 'Đang ăn thì có điện thoại gọi đến.' },
      { ja: '試験の際には、辞書を使うことができません。', vi: 'Trong kỳ thi, không được sử dụng từ điển.' },
      { ja: '地震が起きた際は、エレベーターを使わないでください。', vi: 'Khi xảy ra động đất, xin đừng dùng thang máy.' },
    ],
    notes: {
      context: 'Dùng trong văn viết, thông báo, hướng dẫn, tin tức và các tình huống quan trọng như họp, thi cử, tai nạn, phỏng vấn.',
      mistakes: [
        'Gắn trực tiếp vào tính từ đuôi い: 「大きい際」 → 「大きいとき」',
        'Quên の sau danh từ: 「学生際」 → 「学生の際」',
        'Dùng trong hội thoại thân mật nghe gượng, nên dùng 「～とき」',
      ],
      similar: [
        '～とき: trung tính, dùng được trong mọi tình huống hằng ngày',
        '～ところ: ngay lúc đang làm gì hoặc vừa làm xong',
        '～場合: trong trường hợp (điều kiện, giả định)',
      ],
      diff: 'Vる際 = lúc đang chuẩn bị hoặc đang làm; Vた際 = ngay sau khi đã làm xong. ～際 nhấn mạnh thời điểm cần lưu ý và trang trọng hơn ～とき.',
      tip: '際 gốc nghĩa là "mép, biên giới". Hãy hình dung đó là điểm giao giữa hành động này và hành động kia.',
    },
    exercises: [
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
  },
];
