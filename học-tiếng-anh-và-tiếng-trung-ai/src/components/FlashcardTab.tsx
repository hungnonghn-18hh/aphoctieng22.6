import React, { useState, useEffect } from "react";
import { VocabularyWord, updateWordStatus, fetchDecks, CustomDeck } from "../supabaseClient";
import { Volume2, Image as ImageIcon, HelpCircle } from "lucide-react";

interface FlashcardTabProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  savedWords: VocabularyWord[];
  onAddExp: (amount: number) => void;
  onRefreshWords: () => void;
}

// Default high-quality fallback seed words with full scientific keywords and images
const defaultWordsEN: VocabularyWord[] = [
  {
    id: "default-en-1",
    word: "persistent",
    meaning: "kiên trì, bền bỉ, dai dẳng không ngừng",
    pinyin: "/pɚˈsɪs.tənt/",
    word_type: "Tính từ",
    level: "C1",
    example: "She was persistent in pursuing her academic dreams.",
    example_meaning: "Cô ấy đã rất kiên trì trong việc theo đuổi ước mơ học thuật của mình.",
    status: "forgot",
    language: "English",
    image_url: "https://images.unsplash.com/featured/400x300/?determination,climbing,mountain",
  },
  {
    id: "default-en-2",
    word: "vulnerable",
    meaning: "dễ bị tổn thương, dễ gặp nguy hiểm",
    pinyin: "/ˈvʌl.nɚ.ə.bəl/",
    word_type: "Tính từ",
    level: "B2",
    example: "Be careful with your credentials, they are highly vulnerable.",
    example_meaning: "Hãy cẩn trọng với các thông tin đăng nhập của bạn, chúng rất dễ bị tổn thương/leak.",
    status: "forgot",
    language: "English",
    image_url: "https://images.unsplash.com/featured/400x300/?vulnerable,shield,broken",
  },
  {
    id: "default-en-3",
    word: "collaborate",
    meaning: "hợp tác, cộng tác tác chiến",
    pinyin: "/kəˈlæb.ə.reɪt/",
    word_type: "Động từ",
    level: "B1",
    example: "Teams from both spaces collaborated to create an incredible platform.",
    example_meaning: "Các nhóm làm việc từ cả hai không gian đã cộng tác để tạo một nền tảng tuyệt vời.",
    status: "forgot",
    language: "English",
    image_url: "https://images.unsplash.com/featured/400x300/?cooperation,teamwork,huddle",
  },
];

const defaultWordsZH: VocabularyWord[] = [
  {
    id: "default-zh-1",
    word: "坚持",
    meaning: "kiên trì, giữ vững lập trường",
    pinyin: "jiānchí",
    word_type: "Động từ",
    level: "HSK 4",
    example: "学习汉语最重要的是坚持不懈。",
    example_meaning: "Học chữ Hán quan trọng nhất là phải kiên trì bền bỉ không ngừng nghỉ.",
    status: "forgot",
    language: "Chinese",
    image_url: "https://images.unsplash.com/featured/400x300/?keep-going,running,determined",
  },
  {
    id: "default-zh-2",
    word: "努力",
    meaning: "nỗ lực, cố gắng hết sức mình",
    pinyin: "nǔlì",
    word_type: "Tính từ / Động từ",
    level: "HSK 2",
    example: "只要 you 努力工作，就一定会取得丰硕的成果。",
    example_meaning: "Chỉ cần bạn làm việc nỗ lực, chắc chắn sẽ giành được kết quả phong phú.",
    status: "forgot",
    language: "Chinese",
    image_url: "https://images.unsplash.com/featured/400x300/?working-hard,studying,success",
  },
  {
    id: "default-zh-3",
    word: "祝贺",
    meaning: "chúc mừng, chúc tụng thành công",
    pinyin: "zhùhè",
    word_type: "Động từ",
    level: "HSK 3",
    example: "由衷地祝贺你通过了HSK考试！",
    example_meaning: "Thành thật chúc mừng bạn đã thi đỗ kỳ thi HSK nhé!",
    status: "forgot",
    language: "Chinese",
    image_url: "https://images.unsplash.com/featured/400x300/?congratulations,celebrate,party",
  },
];

export default function FlashcardTab({
  userId,
  targetLang,
  savedWords,
  onAddExp,
  onRefreshWords,
}: FlashcardTabProps) {
  const [activeWords, setActiveWords] = useState<VocabularyWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Decks filtering state
  const [decks, setDecks] = useState<CustomDeck[]>([]);
  const [activeDeckId, setActiveDeckId] = useState<string>("all");

  const speakWord = (word: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = targetLang === "Chinese" ? "zh-CN" : "en-US";
    window.speechSynthesis.speak(utterance);
  };

  // Load physical folders
  useEffect(() => {
    const loadDecks = async () => {
      try {
        const folderList = await fetchDecks(userId);
        setDecks(folderList);
      } catch (err) {
        console.error("Error fetching decks:", err);
      }
    };
    loadDecks();
  }, [userId, savedWords]);

  // Load and filter vocabulary words based on language space & active deck selection
  useEffect(() => {
    let spaceWords = savedWords.filter((w) => w.language === targetLang);

    if (activeDeckId !== "all") {
      spaceWords = spaceWords.filter(
        (w) => w.deck_id === activeDeckId || (activeDeckId === "default" && !w.deck_id)
      );
    }

    if (spaceWords.length > 0) {
      setActiveWords(spaceWords);
    } else {
      // Load seed fallbacks if empty (only for "all" option or if no custom user cards present)
      if (activeDeckId === "all") {
        setActiveWords(targetLang === "English" ? defaultWordsEN : defaultWordsZH);
      } else {
        setActiveWords([]);
      }
    }
    // Always start at card index 0 and reset face position on switch
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [savedWords, targetLang, activeDeckId]);

  const activeCard = activeWords[currentIndex];

  const handleUpdateStatus = async (status: "forgot" | "hard" | "easy") => {
    if (!activeCard) return;

    try {
      // Only call DB if it's not a generic seed card identifier
      if (typeof activeCard.id === "string" && !activeCard.id.startsWith("default-")) {
        await updateWordStatus(userId, activeCard.id, status);
      } else {
        // Mock update for default seed words inside internal local list
        setActiveWords((prev) =>
          prev.map((w, idx) => (idx === currentIndex ? { ...w, status } : w))
        );
      }

      // Add points based on learning progress (+10 for review, +20 for mastered Easy)
      const earnedXP = status === "easy" ? 20 : 10;
      onAddExp(earnedXP);

      // Trigger user feedback trigger
      const alertBubble = document.createElement("div");
      alertBubble.className =
        "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-slate-700 animate-bounce transition-all";
      alertBubble.innerText = `✏️ Ghi nhận: +${earnedXP} XP 💎`;
      document.body.appendChild(alertBubble);
      setTimeout(() => alertBubble.remove(), 1200);

      // Go to next card
      setIsFlipped(false);
      setTimeout(() => {
        if (currentIndex < activeWords.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          // Wrap around to start
          setCurrentIndex(0);
        }
        onRefreshWords();
      }, 300); // short delay to let card visually unflip first
    } catch (err) {
      console.error(err);
    }
  };

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
      if (currentIndex < activeWords.length - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        setCurrentIndex(0);
      }
    }, 200);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => {
      if (currentIndex > 0) {
        setCurrentIndex((prev) => prev - 1);
      } else {
        setActiveWords((prev) => {
          setCurrentIndex(prev.length - 1);
          return prev;
        });
      }
    }, 200);
  };

  // Status statistics indicators
  const easyCount = activeWords.filter((w) => w.status === "easy").length;
  const hardCount = activeWords.filter((w) => w.status === "hard").length;
  const forgotCount = activeWords.filter((w) => w.status === "forgot").length;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Deck Swapper Panel */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <span className="font-bold text-slate-500 whitespace-nowrap">📚 Ôn tập theo Bộ thẻ:</span>
        <select
          value={activeDeckId}
          onChange={(e) => {
            setActiveDeckId(e.target.value);
            setCurrentIndex(0);
            setIsFlipped(false);
          }}
          className="flex-1 max-w-full sm:max-w-[280px] bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl outline-none text-slate-700 font-extrabold focus:bg-white cursor-pointer"
        >
          <option value="all">📚 Hiển thị tất cả ({savedWords.filter((w) => w.language === targetLang).length || 3} từ)</option>
          <option value="default">📂 [Mặc Định] Sổ lưu hệ thống ({savedWords.filter((w) => w.language === targetLang && !w.deck_id).length} từ)</option>
          {decks.map((deck) => (
            <option key={deck.id} value={deck.id}>
              📂 {deck.name} ({savedWords.filter((w) => w.language === targetLang && w.deck_id === deck.id.toString()).length} từ)
            </option>
          ))}
        </select>
      </div>

      {/* Tab Header Statistics Indicator */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm shadow-slate-100/50 flex items-center justify-between text-[11px] font-black text-slate-500 font-display">
        <div className="flex items-center gap-1.5 bg-rose-50/70 px-3 py-1.5 rounded-xl border border-rose-100 text-rose-650">
          🔴 Chưa học: <span className="font-mono text-slate-800 text-xs font-black">{forgotCount}</span>
        </div>
        <div className="flex items-center gap-1.5 bg-amber-50/70 px-3 py-1.5 rounded-xl border border-amber-100 text-amber-655">
          🟡 Ôn tập: <span className="font-mono text-slate-800 text-xs font-black">{hardCount}</span>
        </div>
        <div className="flex items-center gap-1.5 bg-emerald-50/70 px-3 py-1.5 rounded-xl border border-emerald-100 text-emerald-650">
          🟢 Đã thuộc: <span className="font-mono text-slate-800 text-xs font-black">{easyCount}</span>
        </div>
      </div>

      {activeCard ? (
        <div className="space-y-6">
          {/* Card Body - 3D Interactive Lật */}
          <div
            id="flashcard_3d_wrapper"
            onClick={() => setIsFlipped(!isFlipped)}
            className="w-full h-[410px] perspective-1000 cursor-pointer focus:outline-none select-none group"
          >
            <div
              className={`relative w-full h-full transition-transform duration-501 transform-style-3d bg-white rounded-3xl border border-slate-200 shadow-xl ${
                isFlipped ? "rotate-y-180" : ""
              }`}
            >
              {/* FACE FRONT (Chữ nước ngoài cần học + Thông số Dual-Coding) */}
              <div className="absolute inset-0 w-full h-full backface-hidden p-6 flex flex-col justify-between rounded-3xl bg-white border border-slate-100">
                <div className="flex justify-between items-center text-slate-400 text-[10px] font-bold uppercase tracking-widest border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-1">
                    <span className="p-1 bg-sky-50 text-sky-700 font-mono text-[9px] rounded font-bold">
                      {activeCard.level || "Học thuật"}
                    </span>
                    <span className="p-1 bg-indigo-50 text-indigo-700 font-mono text-[9px] rounded font-bold">
                      {activeCard.word_type || "Từ vựng"}
                    </span>
                  </div>
                  <span>Mặt trước song mã</span>
                </div>

                {/* Substantive Dual Coding Visual Container */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center flex-1 my-3">
                  <div className="text-center md:text-left space-y-3.5 pr-2">
                    <h1 className="text-3xl font-black text-slate-900 font-display tracking-tight leading-none group-hover:scale-[1.02] transition-transform">
                      {activeCard.word}
                    </h1>
                    <p className="text-sm font-black text-indigo-600 font-mono tracking-wide">
                      {activeCard.pinyin}
                    </p>
                    
                    {/* Sentence Context (Crucial pedagogical request on Front) */}
                    <div className="bg-slate-50 border border-slate-150 p-3 rounded-2xl text-[11px] leading-relaxed text-slate-600 font-semibold italic">
                      💡 Ví dụ: "{activeCard.example}"
                    </div>
                  </div>

                  {/* Dual Coding Photo on front */}
                  <div className="h-full max-h-[170px] md:max-h-none rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-100 relative group-hover:shadow transition flex items-center justify-center">
                    {activeCard.image_url ? (
                      <img
                        src={activeCard.image_url}
                        referrerPolicy="no-referrer"
                        alt="Pedagogical dual-coding visual"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4 text-slate-400">
                        <ImageIcon className="w-6 h-6 mx-auto opacity-40 stroke-1" />
                        <span className="text-[10px] mt-1.5 block font-semibold text-slate-400">Thiếu ảnh song mã</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-center text-slate-400 text-[10px] uppercase font-bold tracking-wider pt-2 border-t border-slate-100 flex items-center justify-center gap-1">
                  <span>🖱️ Nhấp để lật mặt sau xem nghĩa & nghe phát âm</span>
                </div>
              </div>

              {/* FACE BACK (Nghĩa Tiếng Việt + Ví dụ song ngữ dịch) */}
              <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 p-6 flex flex-col justify-between rounded-3xl bg-slate-900 text-white border border-slate-950">
                <div className="flex justify-between items-center text-slate-400 text-[10px] font-bold uppercase tracking-widest border-b border-white/10 pb-2.5">
                  <span>Mặt sau (Thu hoạch)</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      speakWord(activeCard.word);
                    }}
                    className="p-1 px-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-xl text-[10px] font-extrabold flex items-center gap-1 transition"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>🔊 Nghe phát âm</span>
                  </button>
                </div>

                <div className="text-center space-y-5.5 py-4 flex-1 flex flex-col justify-center">
                  <div className="space-y-1">
                    <p className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest">Định nghĩa tiếng Việt</p>
                    <h2 className="text-xl font-extrabold text-white leading-relaxed px-2">
                      {activeCard.meaning}
                    </h2>
                  </div>

                  {activeCard.example && (
                    <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-xs text-left max-w-full space-y-1 mx-auto w-full">
                      <p className="text-[11px] text-slate-300 italic leading-relaxed">
                        "{activeCard.example}"
                      </p>
                      <p className="text-[10px] text-indigo-200 font-extrabold leading-relaxed">
                        👉 {activeCard.example_meaning}
                      </p>
                    </div>
                  )}
                </div>

                <div className="text-center text-indigo-300/80 text-[10px] uppercase font-bold tracking-wider pt-2 border-t border-white/10">
                  🖱️ Nhấp để lật trở lại mặt trước
                </div>
              </div>
            </div>
          </div>

          {/* Flashcard Action Buttons (Only display after flipping for spaced repetition metrics) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1 font-display">
              <span className="font-extrabold">Từ {currentIndex + 1} / {activeWords.length} thẻ</span>
              <div>
                <button
                  id="prev_card_btn"
                  onClick={handlePrev}
                  className="px-3.5 py-2 hover:text-slate-800 transition font-black cursor-pointer bg-slate-100 hover:bg-slate-200/60 rounded-xl mr-2 text-[11px]"
                >
                  ◀ Trước
                </button>
                <button
                  id="next_card_btn"
                  onClick={handleNext}
                  className="px-3.5 py-2 hover:text-slate-800 transition font-black cursor-pointer bg-slate-100 hover:bg-slate-200/60 rounded-xl text-[11px]"
                >
                  Sau ▶
                </button>
              </div>
            </div>

            {isFlipped ? (
              <div className="grid grid-cols-3 gap-3 animate-fade-in">
                <button
                  id="rate_forgot_btn"
                  onClick={() => handleUpdateStatus("forgot")}
                  className="py-3 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-2xl text-[11px] font-bold border border-rose-200 active:scale-95 transition text-center cursor-pointer flex flex-col justify-center items-center gap-1 shadow-sm"
                >
                  <span className="text-xs">🔴</span>
                  <span>Quên/Chưa thuộc</span>
                </button>

                <button
                  id="rate_hard_btn"
                  onClick={() => handleUpdateStatus("hard")}
                  className="py-3 px-4 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-2xl text-[11px] font-bold border border-amber-200 active:scale-95 transition text-center cursor-pointer flex flex-col justify-center items-center gap-1 shadow-sm"
                >
                  <span className="text-xs">🟡</span>
                  <span>Khó/Cần ôn</span>
                </button>

                <button
                  id="rate_easy_btn"
                  onClick={() => handleUpdateStatus("easy")}
                  className="py-3 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-2xl text-[11px] font-bold border border-emerald-200 active:scale-95 transition text-center cursor-pointer flex flex-col justify-center items-center gap-1 shadow-sm font-display tracking-wide"
                >
                  <span className="text-xs">🟢</span>
                  <span>Dễ/Đã thuộc</span>
                </button>
              </div>
            ) : (
              <div className="text-center py-3.5 bg-slate-50 border border-slate-200/50 rounded-2xl text-[11px] text-slate-500 font-semibold italic">
                💡 Hãy suy nghĩ ý nghĩa từ và nhấp vào thẻ ở trên để lật xem đáp án, sau đó xếp hạng để tính điểm ghi nhớ!
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-white border border-slate-200 rounded-3xl space-y-2">
          <span className="text-4xl block">📭</span>
          <p className="text-slate-500 font-extrabold text-sm block">Không tìm thấy từ vựng học thuật nào cho bộ thẻ này.</p>
          <p className="text-slate-400 text-xs max-w-xs mx-auto font-medium">
            Tuyệt vời! Hãy chuyển sang phân mục "Tra cứu & Thêm Từ" để ghi nạp thêm từ mới song mã chất lượng cao cho tủ học tập cá nhân nhé!
          </p>
        </div>
      )}
    </div>
  );
}
