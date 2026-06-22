export interface PathWord {
  word: string;
  meaning: string;
  pinyin?: string;
  word_type: string;
  level: string;
  example: string;
  example_meaning: string;
  image_url: string;
}

export interface LearningPath {
  id: string;
  title: string;
  category: "THPT" | "Sách IELTS" | "IELTS" | "TOEIC" | "Người nổi tiếng khuyên dùng" | "Theo level" | "Người đi làm & Chuyên ngành" | "THCS & Tiểu học" | "HSK" | "Phổ thông" | "Giao tiếp" | "Bối cảnh";
  language: "English" | "Chinese";
  sub_count: string;
  difficulty: number; // 1 to 5
  description: string;
  words: PathWord[];
}

export const ENGLISH_PATHS: LearningPath[] = [
  {
    id: "en_thpt_hsa",
    title: "Luyện thi HSA - VACT",
    category: "THPT",
    language: "English",
    sub_count: "29 bộ từ",
    difficulty: 1,
    description: "Trọn bộ từ vựng then chốt trong cấu trúc đề thi đánh giá năng lực đại học quốc gia (HSA) - trung học phổ thông.",
    words: [
      {
        word: "Synthesize",
        meaning: "Tổng hợp, kết hợp thông tin",
        word_type: "Verb",
        level: "B2/C1",
        example: "The research team will synthesize the collected data into a unified model.",
        example_meaning: "Nhóm nghiên cứu sẽ tổng hợp dữ liệu đã thu thập thành một mô hình thống nhất.",
        image_url: "https://images.unsplash.com/photo-1507668077129-56e32842fceb?w=400&auto=format&fit=crop&q=60"
      },
      {
        word: "Evaluate",
        meaning: "Đánh giá, ước lượng",
        word_type: "Verb",
        level: "B1",
        example: "It is important to evaluate the risks before making a final decision.",
        example_meaning: "Điều quan trọng là phải đánh giá rủi ro trước khi đưa ra quyết định cuối cùng.",
        image_url: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&auto=format&fit=crop&q=60"
      },
      {
        word: "Pragmatic",
        meaning: "Thực dụng, thực tế",
        word_type: "Adjective",
        level: "C1",
        example: "Due to budget limits, they took a pragmatic approach to solve the failure.",
        example_meaning: "Do giới hạn ngân sách, họ đã thực hiện phương pháp thực tế để khắc phục sự cố.",
        image_url: "https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "en_vip_90",
    title: "Từ vựng VIP 90 Cô MP (2026)",
    category: "THPT",
    language: "English",
    sub_count: "21 bộ từ",
    difficulty: 2,
    description: "Hệ thống từ vựng siêu trọng điểm chinh phục mục tiêu 9+ điểm trong phòng thi thật năm 2026.",
    words: [
      {
        word: "Ambiguity",
        meaning: "Sự mơ hồ, không rõ ràng",
        word_type: "Noun",
        level: "C1",
        example: "The legal contract was written clearly to avoid any ambiguity.",
        example_meaning: "Hợp đồng pháp lý được viết rõ ràng để tránh bất kỳ sự mơ hồ nào.",
        image_url: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=60"
      },
      {
        word: "Fluctuate",
        meaning: "Dao động, biến động lên xuống",
        word_type: "Verb",
        level: "B2",
        example: "Stock prices fluctuate wildly depending on global market news.",
        example_meaning: "Giá cổ phiếu biến động dữ dội tùy thuộc vào tin tức thị trường toàn cầu.",
        image_url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "en_thpt_500",
    title: "500 từ xuất hiện nhiều nhất đề thi thử THPT",
    category: "THPT",
    language: "English",
    sub_count: "11 bộ từ",
    difficulty: 1,
    description: "Bộ sưu tập 500 từ vựng cốt lõi lọc từ 100 đề thi minh họa và đề thi chính thức các năm.",
    words: [
      {
        word: "Pioneer",
        meaning: "Người tiên phong, khai phá",
        word_type: "Noun/Verb",
        level: "B2",
        example: "She was a pioneer in the field of artificial intelligence research.",
        example_meaning: "Bà là một người tiên phong trong lĩnh vực nghiên cứu trí tuệ nhân tạo.",
        image_url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "en_coll_structures",
    title: "Collocation & structures quan trọng 2026",
    category: "THPT",
    language: "English",
    sub_count: "21 bộ từ",
    difficulty: 3,
    description: "Tổng hợp các cụm động từ (Phrasal Verbs) và giới từ nâng cao, giúp tối ưu hóa điểm số.",
    words: [
      {
        word: "Bear in mind",
        meaning: "Ghi nhớ, lưu ý trong lòng",
        word_type: "Idiomatical Phrase",
        level: "B2",
        example: "Bear in mind that the weather here changes very quickly.",
        example_meaning: "Hãy luôn ghi nhớ là thời tiết ở đây thay đổi rất nhanh chóng.",
        image_url: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "en_4000_words",
    title: "Sách 4000 Essential English Words",
    category: "Người nổi tiếng khuyên dùng",
    language: "English",
    sub_count: "180 bộ từ",
    difficulty: 1,
    description: "Bộ giáo trình huyền thoại giúp xây dựng toàn diện kho từ vựng tiếng Anh giao tiếp và học thuật.",
    words: [
      {
        word: "Hypothesis",
        meaning: "Giả thuyết khoa học",
        word_type: "Noun",
        level: "B2",
        example: "Their hypothesis was tested with several experimental scenarios.",
        example_meaning: "Giả thuyết của họ đã được kiểm nghiệm qua nhiều tình huống thực nghiệm.",
        image_url: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "en_level_b2",
    title: "Sách Destination B2",
    category: "Theo level",
    language: "English",
    sub_count: "14 bộ từ",
    difficulty: 3,
    description: "Bộ từ vựng bám sát ngữ pháp và từ vựng nâng cao chuẩn khung tham chiếu châu Âu (CEFR).",
    words: [
      {
        word: "Abolish",
        meaning: "Bãi bỏ, hủy bỏ (đạo luật, hệ thống)",
        word_type: "Verb",
        level: "B2",
        example: "The tax was abolished in 2021 to support local merchants.",
        example_meaning: "Khoản thuế này đã được bãi bỏ vào năm 2021 để hỗ trợ thương gia địa phương.",
        image_url: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400&auto=format&fit=crop&q=60"
      }
    ]
  }
];

export const CHINESE_PATHS: LearningPath[] = [
  {
    id: "zh_hsk1",
    title: "Từ vựng HSK 1 - Vỡ lòng",
    category: "HSK",
    language: "Chinese",
    sub_count: "15 bộ từ",
    difficulty: 1,
    description: "150 từ vựng HSK 1 nền tảng nhất cho người bắt đầu học tiếng Trung Quốc.",
    words: [
      {
        word: "谢谢",
        meaning: "Cảm ơn",
        pinyin: "xièxie",
        word_type: "Động từ",
        level: "HSK 1",
        example: "谢谢你帮我找到钥匙。",
        example_meaning: "Cảm ơn bạn đã giúp tôi tìm thấy chìa khóa.",
        image_url: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&auto=format&fit=crop&q=60"
      },
      {
        word: "很高兴认识你",
        meaning: "Rất vui được làm quen với bạn",
        pinyin: "hěn gāoxìng rènshi nǐ",
        word_type: "Cụm từ",
        level: "HSK 1",
        example: "很高兴认识你，我是林先生。",
        example_meaning: "Rất vui được làm quen với bạn, tôi là Mr. Lâm.",
        image_url: "https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "zh_hsk3",
    title: "Băng thông HSK 3 - Trung cấp sơ bộ",
    category: "HSK",
    language: "Chinese",
    sub_count: "30 bộ từ",
    difficulty: 3,
    description: "Chinh phục 600 từ vựng nâng cấp giao tiếp tự tin và làm bài thi tự luận HSK 3.",
    words: [
      {
        word: "愿意",
        meaning: "Bằng lòng, tự nguyện, mong muốn",
        pinyin: "yuànyì",
        word_type: "Động từ năng nguyện",
        level: "HSK 3",
        example: "你愿意和我一起去北京旅游吗？",
        example_meaning: "Bạn có bằng lòng cùng tôi đi du lịch Bắc Kinh không?",
        image_url: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "zh_hsk5",
    title: "HSK 5 Cao cấp - Chuyên đề chinh phục",
    category: "HSK",
    language: "Chinese",
    sub_count: "45 bộ từ",
    difficulty: 5,
    description: "Bộ 1300 từ vựng khó chuyên đề ngữ văn, sự kiện xã hội và bài luận học thuật khoa học.",
    words: [
      {
        word: "逻辑",
        meaning: "Logic, quy luật tư duy",
        pinyin: "luójī",
        word_type: "Danh từ",
        level: "HSK 5",
        example: "这篇文章的论证很有逻辑性。",
        example_meaning: "Lập điểm luận chứng của bài viết này rất có tính logic.",
        image_url: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "zh_tourism",
    title: "Tiếng Trung Du Lịch - Giao tiếp",
    category: "Giao tiếp",
    language: "Chinese",
    sub_count: "12 bộ từ",
    difficulty: 2,
    description: "Tổng hợp các mẫu câu và thực đơn, từ vựng hỏi đường thực tế khi đặt chân tới Trung Quốc.",
    words: [
      {
        word: "扫码支付",
        meaning: "Quét mã thanh toán",
        pinyin: "sǎo mǎ zhīfù",
        word_type: "Cụm danh động từ",
        level: "Thực chiến",
        example: "在中国，扫码支付非常方便和普及。",
        example_meaning: "Ở Trung Quốc, quét mã thanh toán vô cùng tiện lợi và phổ biến.",
        image_url: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=400&auto=format&fit=crop&q=60"
      }
    ]
  },
  {
    id: "zh_214",
    title: "Chữ Hán 214 Bộ Thủ",
    category: "Bối cảnh",
    language: "Chinese",
    sub_count: "8 bộ từ",
    difficulty: 2,
    description: "Lý giải cấu tạo chữ hình thái thông qua giải nghĩa các bộ thủ cốt lõi.",
    words: [
      {
        word: "三点水",
        meaning: "Bộ Thủy (nước) - Ký hiệu (氵)",
        pinyin: "sāndiǎnshuǐ",
        word_type: "Bộ thủ",
        level: "Cơ sở",
        example: "像江、河、湖、海这些字都有氵旁。",
        example_meaning: "Các chữ như Giang, Hà, Hồ, Hải đều chứa bộ Thủy bên cạnh.",
        image_url: "https://images.unsplash.com/photo-1437419764061-2473afe69fc2?w=400&auto=format&fit=crop&q=60"
      }
    ]
  }
];
