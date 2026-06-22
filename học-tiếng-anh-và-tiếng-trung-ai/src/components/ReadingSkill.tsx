import React, { useState, useEffect, useRef } from "react";
import { Language } from "../types";
import { Brain, Play, Pause, RotateCcw, Sliders, CheckCircle2, Award, BookOpen, Layers } from "lucide-react";

interface ReadingSkillProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  onAddExp: (amount: number) => void;
  onBack: () => void;
}

interface ReadingStory {
  id: string;
  title: string;
  level: string;
  text: string; // The text to read
  wordsArray: string[]; // For RSVP split
  glossary: Record<string, { definition: string; pinyin?: string }>;
  quiz: {
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  };
}

const STORIES_EN: ReadingStory[] = [
  {
    id: "r1",
    title: "The Resilience of the Great Sequoia Trees",
    level: "Intermediate",
    text: "The Giant Sequoia trees are among the largest and oldest living organisms on Earth. Located on the high slopes of the Sierra Nevada, they survive harsh winter snows and scorching summer heat. What makes them truly unique is their relationship with forest fires. Instead of being destroyed, their thick, fibrous bark protects them, and the heat from fires actually triggers their pinecones to open, releasing seeds onto the rich, cleared soil. This ecological adaptation demonstrates nature's profound resilience.",
    wordsArray: ["The", "Giant", "Sequoia", "trees", "are", "among", "the", "largest", "and", "oldest", "living", "organisms", "on", "Earth.", "Located", "on", "the", "high", "slopes", "of", "the", "Sierra", "Nevada,", "they", "survive", "harsh", "winter", "snows", "and", "scorching", "summer", "heat.", "What", "makes", "them", "truly", "unique", "is", "their", "relationship", "with", "forest", "fires.", "Instead", "of", "being", "destroyed,", "their", "thick,", "fibrous", "bark", "protects", "them,", "and", "the", "heat", "from", "fires", "actually", "triggers", "their", "pinecones", "to", "open,", "releasing", "seeds", "onto", "the", "rich,", "cleared", "soil.", "This", "ecological", "adaptation", "demonstrates", "nature's", "profound", "resilience."],
    glossary: {
      "Sequoia": { definition: "Một loại cây tùng bách khổng lồ ở California" },
      "organisms": { definition: "Sinh vật, cá thể sống" },
      "scorching": { definition: "Thiêu đốt, cực kỳ nóng nực" },
      "fibrous": { definition: "Nhiều xơ, cấu trúc sợi dai" },
      "bark": { definition: "Vỏ cây chắn bảo vệ" },
      "pinecones": { definition: "Quả thông rụng giữ hạt" },
      "resilience": { definition: "Khả năng hồi phục/kháng chịu phi thường" }
    },
    quiz: {
      question: "How do Giant Sequoias benefit from forest fires?",
      options: [
        "Fires make their wood softer for animal nesting.",
        "Fires clear soil and trigger pinecones to open and release seeds.",
        "Fires increase rainfall inside the Sierra Nevada slope.",
        "Fires destroy competitors so they can grow taller without competition."
      ],
      correctAnswer: "Fires clear soil and trigger pinecones to open and release seeds.",
      explanation: "Lửa rừng giúp kích thích quả thông của cây Sequoia nứt ra, giải phóng hạt giống và dọn sạch lớp đất nền màu mỡ cho hạt nảy mầm."
    }
  },
  {
    id: "r2",
    title: "AI and Intellectual Property Law",
    level: "Advanced",
    text: "As generative artificial intelligence systems replicate writing, painting, and symphonies with dazzling accuracy, intellectual property laws around the world are facing unprecedented strain. Legal systems traditionally assume that 'authorship' is a uniquely human quality. When an autonomous machine generates a masterpiece based on thousands of copyrighted training samples, who holds the ultimate copyright? Is it the software engineer, the user providing prompts, or does the output belong entirely in the public domain?",
    wordsArray: ["As", "generative", "artificial", "intelligence", "systems", "replicate", "writing,", "painting,", "and", "symphonies", "with", "dazzling", "accuracy,", "intellectual", "property", "laws", "around", "the", "world", "are", "facing", "unprecedented", "strain.", "Legal", "systems", "traditionally", "assume", "that", "'authorship'", "is", "a", "uniquely", "human", "quality.", "When", "an", "autonomous", "machine", "generates", "a", "masterpiece", "based", "on", "thousands", "of", "copyrighted", "training", "samples,", "who", "holds", "the", "ultimate", "copyright?", "Is", "it", "the", "software", "engineer,", "the", "user", "providing", "prompts,", "or", "does", "the", "output", "belong", "entirely", "in", "the", "public", "domain?"],
    glossary: {
      "generative": { definition: "Trí tuệ nhân tạo tạo sinh" },
      "replicate": { definition: "Tái tạo, sao chép y hệt" },
      "unprecedented": { definition: "Chưa từng có tiền lệ lịch sử" },
      "authorship": { definition: "Tư cách tác giả sáng tác" },
      "autonomous": { definition: "Tự chủ, độc lập không cần người điều khiển" },
      "public domain": { definition: "Tài sản công cộng, không ai sở hữu bản quyền" }
    },
    quiz: {
      question: "What is the primary legal dilemma posed by generative AI listed in the passage?",
      options: [
        "The high electric cost of running AI servers overseas.",
        "Defining authorship when masterpieces are generated by autonomous machines.",
        "The decrease of human painters and classical musicians.",
        "Translating complex legal terms across different international systems."
      ],
      correctAnswer: "Defining authorship when masterpieces are generated by autonomous machines.",
      explanation: "Dilemma pháp lý lớn nhất là xác định quyền tác giả khi sản phẩm nghệ thuật được tạo ra hoàn toàn độc lập bởi máy móc tự chủ."
    }
  }
];

const STORIES_ZH: ReadingStory[] = [
  {
    id: "r_z1",
    title: "长城与中国的历史 (The Great Wall & History)",
    level: "Intermediate",
    text: "万里长城是中国古代最伟大的军事防御工程。它始建于两千多年前的秦朝，横跨中国北方的崇山峻岭。建设长城的主要目的是为了抵御北方游牧民族的入侵，保护农耕社会的和平与发展。今天，长城已经失去了军事防御的功能，但它作为中华民族不屈不挠、坚韧不拔精神的象征，吸引着全世界成千上万的游客前来参观。",
    wordsArray: ["万里长城", "是", "中国古代", "最伟大的", "军事防御工程。", "它始建于", "两千多年前的", "秦朝，", "横跨", "中国北方", "的", "崇山峻岭。", "建设长城", "的", "主要目的", "是为了", "抵御", "北方游牧民族", "的入侵，", "保护", "农耕社会", "的和平", "与发展。", "今天，", "长城已经", "失去了", "军事防御", "的功能，", "但它作为", "中华民族", "不屈不挠、", "坚韧不拔", "精神的象征，", "吸引着", "全世界", "成千上万的", "游客", "前来参观。"],
    glossary: {
      "万里长城": { definition: "Vạn Lý Trường Thành", pinyin: "Wànlǐ Chángchéng" },
      "军事防御": { definition: "Phòng thủ quân sự", pinyin: "jūnshì fángyù" },
      "秦朝": { definition: "Nhà Tần trong lịch sử Trung Quốc", pinyin: "Qín cháo" },
      "横跨": { definition: "Trải dài băn qua, cắt ngang", pinyin: "héngkuà" },
      "抵御": { definition: "Kháng cự, chống đỡ, chống lại", pinyin: "dǐyù" },
      "游牧民族": { definition: "Dân tộc du mục chăn thả gia súc", pinyin: "yóumù mínzú" },
      "不屈不挠": { definition: "Bất khuất không nản lòng", pinyin: "bùqūbùnáo" }
    },
    quiz: {
      question: "古代中国建设万里长城的主要目的是什么？",
      options: [
        "作为旅游景点收费，增加朝廷收入。",
        "为了抵御北方游牧民族的入侵，保护农耕社会。",
        "为了方便交通，连接中国南北方的商贸。",
        "作为皇帝避暑和狩猎的皇家园林。"
      ],
      correctAnswer: "为了抵御北方游牧民族的入侵，保护农耕社会。",
      explanation: "Mục đích quân sự hàng đầu của Trường Thành là ngăn ngừa sự xâm chiếm của các dân tộc du mục phương Bắc nhằm đảm bảo an bình dẹp vững xã hội nông nghiệp miền Nam."
    }
  }
];

export default function ReadingSkill({ userId, targetLang, onAddExp, onBack }: ReadingSkillProps) {
  const stories = targetLang === "English" ? STORIES_EN : STORIES_ZH;
  const [selectedStoryIdx, setSelectedStoryIdx] = useState(0);
  const story = stories[selectedStoryIdx] || stories[0];

  // Modes State: "rsvp" (Speed Reading) vs "intensive" (Comprehension parsing)
  const [readingMode, setReadingMode] = useState<"intensive" | "rsvp">("intensive");

  // RSVP Speed reading engine states
  const [rsvpActive, setRsvpActive] = useState(false);
  const [currentWordIdx, setCurrentWordIdx] = useState(0);
  const [wpm, setWpm] = useState(250); // Words Per Minute
  const rsvpTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Intensive Mode Glossary details
  const [selectedGlossaryTerm, setSelectedGlossaryTerm] = useState<{ term: string; definition: string; pinyin?: string } | null>(null);

  // Quiz States
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);
  const [streakPointsGained, setStreakPointsGained] = useState(0);

  // Lang specific values
  const isEn = targetLang === "English";
  const fontStyleClass = isEn ? "font-sans text-sm sm:text-base leading-relaxed text-slate-800" : "font-hanzi text-lg leading-loose text-[#322f29]";
  const isChinese = targetLang === "Chinese";

  const cardBorder = isEn ? "border-sky-200 bg-sky-50/30" : "border-[#ebdcb4] bg-[#fafaf6]";
  const primaryTextColor = isEn ? "text-indigo-800" : "text-[#7c5b2a]";
  const btnColor = isEn ? "bg-indigo-650 hover:bg-indigo-700 text-white" : "bg-[#82601c] hover:bg-[#684c16] text-white";

  // Reset RSVP on state toggle
  useEffect(() => {
    stopRSVP();
    setCurrentWordIdx(0);
  }, [readingMode, selectedStoryIdx]);

  const startRSVP = () => {
    if (wordsCount === 0) return;
    setRsvpActive(true);
    const delay = (60 / wpm) * 1000;

    if (rsvpTimerRef.current) clearInterval(rsvpTimerRef.current);
    
    rsvpTimerRef.current = setInterval(() => {
      setCurrentWordIdx((prev) => {
        if (prev >= wordsCount - 1) {
          stopRSVP();
          return prev;
        }
        return prev + 1;
      });
    }, delay);
  };

  const stopRSVP = () => {
    setRsvpActive(false);
    if (rsvpTimerRef.current) {
      clearInterval(rsvpTimerRef.current);
      rsvpTimerRef.current = null;
    }
  };

  const resetRSVP = () => {
    stopRSVP();
    setCurrentWordIdx(0);
  };

  const handleWPMChange = (val: number) => {
    setWpm(val);
    if (rsvpActive) {
      // Restart with new speed
      stopRSVP();
      setTimeout(startRSVP, 50);
    }
  };

  const wordsCount = story.wordsArray?.length || 0;

  const handleCheckQuiz = () => {
    if (quizChecked || !selectedAnswer) return;

    setQuizChecked(true);
    const isCorrect = selectedAnswer === story.quiz.correctAnswer;
    const gained = isCorrect ? 25 : 10;
    setStreakPointsGained(gained);
    onAddExp(gained);

    const toast = document.createElement("div");
    toast.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-slate-700 animate-bounce";
    toast.innerText = isCorrect 
      ? `🎉 Hoàn hảo! Đáp án chính xác. Bạn đã nhận +25 EXP!` 
      : `💡 Rút kinh nghiệm học kỹ! Bạn được cộng +10 EXP hoàn thành.`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  };

  const handleNextStory = () => {
    setSelectedStoryIdx((prev) => (prev + 1) % stories.length);
    setSelectedAnswer(null);
    setQuizChecked(false);
    setSelectedGlossaryTerm(null);
  };

  return (
    <div className={`space-y-6 ${fontStyleClass} animate-fade-in`}>
      {/* Header Controls */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="px-4 py-2 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
        >
          <span>← Quay lại Trang Chủ</span>
        </button>
        <span className="text-[10px] bg-slate-100 px-3 py-1 rounded-full text-slate-500 font-extrabold uppercase tracking-widest">
          Săn Điểm Đọc (Reading Clinic)
        </span>
      </div>

      {/* Scientific Explanation Banner */}
      <div className={`p-6 rounded-3xl border ${cardBorder} shadow-sm space-y-3`}>
        <div className="flex items-center gap-2">
          <Brain className={`w-5 h-5 ${primaryTextColor}`} />
          <h2 className={`text-sm font-black uppercase tracking-tight ${primaryTextColor}`}>
            Phương Pháp Học: RSVP (Nhanh chu kỳ nhãn quang) & Đọc Hiểu Sâu Sắc (Intensive Reading)
          </h2>
        </div>
        <p className="text-xs text-slate-650 leading-relaxed font-semibold">
          Để xóa bỏ thói quen đọc thầm từng từ trong cổ họng (vocalization) làm giới hạn tốc độ xử lý thông tin dưới 150 từ/phút:
          <br />
          1) <strong>RSVP Mode (Speed-reading)</strong> ép mắt bắt ảnh chữ cực nhanh, gia tăng độ rộng vùng tập trung của đồng tử, giải quyết tắc nghẽn thông tin.
          <br />
          2) <strong>Intensive Đọc sâu</strong> tích hợp từ điển nổi khi rê chuột giúp não bộ bóc tách ngữ nghĩa từ cổ tới hiện đại một cách có hệ thống, không làm đứt gãy luồng cảm nhận ngữ văn.
        </p>
      </div>

      {/* Main Sandbox Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Play Space Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-5">
            <div className="flex justify-between items-center border-b pb-3.5">
              {/* Story selector choice */}
              <div className="space-y-1">
                <span className="text-[9px] uppercase font-extrabold text-slate-400 block tracking-wider">Chọn tài liệu đọc:</span>
                <select
                  value={selectedStoryIdx}
                  onChange={(e) => {
                    setSelectedStoryIdx(parseInt(e.target.value, 10));
                    setSelectedAnswer(null);
                    setQuizChecked(false);
                    setSelectedGlossaryTerm(null);
                  }}
                  className="bg-slate-50 outline-none border border-slate-200 px-2.5 py-1 text-xs font-black rounded-lg text-slate-700 cursor-pointer"
                >
                  {stories.map((s, idx) => (
                    <option key={s.id} value={idx}>{s.title}</option>
                  ))}
                </select>
              </div>

              {/* Mode togglers selection */}
              <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200">
                <button
                  type="button"
                  onClick={() => setReadingMode("intensive")}
                  className={`px-3 py-1 text-[10px] font-black rounded-lg transition-all cursor-pointer ${readingMode === "intensive" ? "bg-white text-slate-800 shadow-xs" : "text-slate-400 hover:text-slate-700"}`}
                >
                  🧐 Đọc Hiểu Sâu
                </button>
                <button
                  type="button"
                  onClick={() => setReadingMode("rsvp")}
                  className={`px-3 py-1 text-[10px] font-black rounded-lg transition-all cursor-pointer ${readingMode === "rsvp" ? "bg-white text-slate-800 shadow-xs" : "text-slate-400 hover:text-slate-700"}`}
                >
                  ⚡ RSVP Đọc Nhanh
                </button>
              </div>
            </div>

            {/* Mode A: Intensive reading board with hover tooltip */}
            {readingMode === "intensive" && (
              <div className="space-y-4">
                <h3 className="text-sm font-black text-slate-850 bg-slate-50 p-2.5 rounded-xl border border-slate-150 inline-block">📖 Tác phẩm: {story.title}</h3>
                <div className="p-5 border border-slate-150 bg-slate-50/15 rounded-2xl min-h-[160px] relative">
                  
                  {/* Words rendering with helper highlight for words with dictionary meanings */}
                  <div className={`leading-relaxed space-x-1 select-none font-semibold ${isChinese ? "text-xl leading-10 font-hanzi text-slate-850" : "text-sm sm:text-base text-slate-850"}`}>
                    {story.text.split(" ").map((word, idx) => {
                      // Strip punctuation to look up in glossary
                      const cleanWord = word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()""'']/g, "").trim();
                      const glossaryData = story.glossary[cleanWord];

                      if (glossaryData) {
                        return (
                          <span
                            key={idx}
                            onClick={() => setSelectedGlossaryTerm({ term: cleanWord, ...glossaryData })}
                            className="underline decoration-indigo-400 decoration-2 underline-offset-4 font-black text-indigo-700 bg-indigo-50/60 px-1 cursor-pointer transition hover:bg-indigo-100 rounded"
                            title="Xô từ điển nổi!"
                          >
                            {word}
                          </span>
                        );
                      }
                      return <span key={idx}>{word}</span>;
                    })}
                  </div>

                  <p className="text-[10px] text-slate-400 font-extrabold italic mt-4 flex items-center gap-1">
                    <span>💡 Gợi ý học thuật: Những từ có </span>
                    <span className="underline decoration-indigo-400 decoration-2 font-black text-indigo-700">gạch chân màu tím</span>
                    <span> là thuật ngữ khó. Hãy nhấn thẳng vào đó để xem từ điển song ngữ nổi ngay lập tức.</span>
                  </p>
                </div>
              </div>
            )}

            {/* Mode B: RSVP Speed Reader engine */}
            {readingMode === "rsvp" && (
              <div className="space-y-5 animate-fade-in text-center p-3">
                <div className="border border-slate-150 bg-slate-900 rounded-3xl p-10 flex flex-col justify-center items-center min-h-[220px] relative overflow-hidden">
                  <div className="absolute top-3 left-4 text-[9px] text-slate-500 font-black uppercase tracking-widest">RSVP MIND APPREHENSION FOCUS</div>
                  
                  <div className="text-4xl px-4 md:text-5xl font-black text-white tracking-wide font-display py-4">
                    {story.wordsArray[currentWordIdx]}
                  </div>

                  {/* Progress lines */}
                  <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-800">
                    <div 
                      className="bg-emerald-500 h-full transition-all duration-100"
                      style={{ width: `${((currentWordIdx + 1) / wordsCount) * 100}%` }}
                    />
                  </div>

                  <div className="absolute bottom-3 right-4 text-[9px] text-slate-400 font-bold font-mono">
                    Tiến bộ: {currentWordIdx + 1}/{wordsCount} phân đoạn
                  </div>
                </div>

                {/* Engine controls panel */}
                <div className="flex flex-wrap justify-between items-center gap-3.5 bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                  {/* Play Pause buttons */}
                  <div className="flex items-center gap-2">
                    {rsvpActive ? (
                      <button
                        onClick={stopRSVP}
                        className="p-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm transition"
                        title="Tạm dừng đọc"
                      >
                        <Pause className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={startRSVP}
                        className="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition flex items-center gap-1.5 px-4 font-black text-xs"
                        title="Bắt đầu đọc nạp thông tin"
                      >
                        <Play className="w-4 h-4 text-emerald-100 fill-emerald-100" />
                        <span>KÍCH HOẠT</span>
                      </button>
                    )}

                    <button
                      onClick={resetRSVP}
                      className="p-2.5 border border-slate-300 hover:bg-slate-100 rounded-xl transition"
                      title="Quay lại đầu"
                    >
                      <RotateCcw className="w-4 h-4 text-slate-500" />
                    </button>
                  </div>

                  {/* Speed sliders control */}
                  <div className="flex items-center gap-3 flex-1 max-w-sm justify-end">
                    <Sliders className="w-4.5 h-4.5 text-slate-400" />
                    <span className="text-xs text-slate-500 font-bold tracking-tight shrink-0">Tốc độ WPM: <strong>{wpm}</strong> từ/phút</span>
                    <input
                      type="range"
                      min="150"
                      max="600"
                      step="25"
                      value={wpm}
                      onChange={(e) => handleWPMChange(parseInt(e.target.value, 10))}
                      className="accent-indigo-600 w-28 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Reading Comprehension Quiz */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
            <h4 className={`text-xs font-black uppercase tracking-widest ${primaryTextColor} border-b pb-2 flex items-center gap-1.5`}>
              <Layers className="w-4.5 h-4.5" />
              <span>Bài tập Đọc hiểu Chuyên đề (Spaced Comprehension)</span>
            </h4>

            <div className="space-y-4">
              <p className="text-xs sm:text-sm font-black text-slate-850 leading-relaxed">🎯 {story.quiz.question}</p>

              <div className="space-y-2">
                {story.quiz.options.map((opt, oIdx) => (
                  <label
                    key={oIdx}
                    onClick={() => {
                      if (!quizChecked) setSelectedAnswer(opt);
                    }}
                    className={`block p-3.5 border rounded-2xl cursor-pointer text-xs transition-all font-semibold hover:bg-slate-50 flex items-center gap-2.5 ${
                      selectedAnswer === opt 
                        ? quizChecked 
                          ? opt === story.quiz.correctAnswer
                            ? "border-emerald-500 bg-emerald-50/50 text-emerald-950"
                            : "border-rose-400 bg-rose-50/40 text-rose-950"
                          : "border-indigo-500 bg-indigo-50/30 font-bold"
                        : "border-slate-200/80"
                    }`}
                  >
                    <input
                      type="radio"
                      name="reading_quiz"
                      value={opt}
                      checked={selectedAnswer === opt}
                      disabled={quizChecked}
                      onChange={() => {}}
                      className="accent-indigo-600"
                    />
                    <span className={isChinese ? "text-base font-hanzi" : ""}>{opt}</span>
                  </label>
                ))}
              </div>

              {/* Action row */}
              <div className="flex justify-between items-center pt-2.5">
                <button
                  type="button"
                  onClick={handleNextStory}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold transition hover:bg-slate-50"
                >
                  Chuyển tài liệu khác
                </button>

                {!quizChecked ? (
                  <button
                    onClick={handleCheckQuiz}
                    disabled={!selectedAnswer}
                    className={`px-5 py-2 ${btnColor} rounded-xl text-xs font-black shadow-md transition active:scale-95 disabled:opacity-50 cursor-pointer`}
                  >
                    Xem kết quả
                  </button>
                ) : (
                  <span className="text-xs font-bold text-slate-450 uppercase tracking-widest">Đã hoàn thành!</span>
                )}
              </div>

              {quizChecked && (
                <div className="p-4 bg-slate-900 text-white rounded-2xl animate-fade-in text-xs space-y-1 font-semibold leading-relaxed">
                  <p className="font-bold uppercase text-emerald-400 text-[10px]">💡 KIẾN THỨC BỔ SUNG</p>
                  <p>Đáp án chuẩn: <strong className="text-emerald-300">{story.quiz.correctAnswer}</strong></p>
                  <p className="text-slate-350">{story.quiz.explanation}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dictionary Info Panel - Right side bar */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2.5">
              Từ điển nổi song ngữ
            </h3>

            {selectedGlossaryTerm ? (
              <div className="space-y-3 animate-fade-in text-xs">
                <div>
                  <span className="text-[8.5px] bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded-md font-black text-indigo-700 uppercase">THUẬT NGỮ CHUYÊN SÂU</span>
                  <h4 className={`text-base font-black text-slate-800 tracking-tight mt-1 ${isChinese && "text-2xl font-hanzi text-amber-900 bg-amber-50 rounded p-1.5"}`}>{selectedGlossaryTerm.term}</h4>
                  {selectedGlossaryTerm.pinyin && (
                    <p className="text-[10.5px] text-indigo-500 font-extrabold font-mono mt-0.5">[{selectedGlossaryTerm.pinyin}]</p>
                  )}
                </div>

                <div className="p-3.5 bg-slate-50/70 border border-slate-150 rounded-2xl space-y-1">
                  <p className="text-slate-450 font-bold uppercase text-[8px]">Ngữ nghĩa chính văn cảnh</p>
                  <p className="text-slate-800 font-extrabold text-xs leading-relaxed">{selectedGlossaryTerm.definition}</p>
                </div>
                
                <p className="text-[10px] text-slate-400 leading-relaxed font-medium">Bấm vào các từ in đậm gạch bóng khác ngoài bài để kích nổ tra cứu.</p>
              </div>
            ) : (
              <div className="text-center py-10 text-slate-400 text-xs font-semibold leading-relaxed">
                Khi đọc ở chế độ "🧐 Đọc Hiểu Sâu", nhấp chuột vào các từ bôi đậm màu tím để xem giải nghĩa tức thời.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
