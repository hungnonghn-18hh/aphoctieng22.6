import React, { useState, useEffect } from "react";
import { Language } from "../types";
import { VocabularyWord, updateWordStatus, fetchWords, saveWord, CustomDeck, supabase } from "../supabaseClient";
import {
  Brain,
  Sparkles,
  BookMarked,
  Layers,
  Search,
  Plus,
  Trash2,
  Check,
  CheckCircle,
  HelpCircle,
  Volume2,
  Calendar,
  Flame,
  Layout,
  Upload,
  FileText,
  CheckCircle2,
  ArrowLeft,
  GraduationCap,
  Play,
  RotateCcw,
  Star,
  Users,
  Trophy,
  X,
  FileImage,
  Sparkle
} from "lucide-react";
import FlashcardTab from "./FlashcardTab";

interface VocabularySkillProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  savedWords: VocabularyWord[];
  onAddExp: (amount: number) => void;
  onRefreshWords: () => void;
  onBack: () => void;
}

// Pathway Presets for easy ingestion
const pathwaysEN = [
  {
    id: "pw-en-thpt",
    category: "THPT",
    title: "500 Từ cốt lõi bám sát Đề thi THPT Quốc Gia 2026",
    description: "Tổng hợp từ vựng học thuật, chuyên đề thường gặp nhất, được cô đọng bám sát xu hướng ra đề năm 2026.",
    wordsCount: 5,
    difficulty: "2/5",
    tag: "Nổi bật",
    color: "from-sky-500 to-blue-600",
    words: [
      { word: "procrastinate", meaning: "trì hoãn, khất lần khất lượt", pinyin: "/proʊˈkræs.tə.neɪt/", word_type: "Động từ", level: "B2", example: "Don't procrastinate when preparing for your graduation exams.", example_meaning: "Đừng trì hoãn khi đang chuẩn bị cho kỳ thi tốt nghiệp của bạn.", visual_keywords: "clock, sleeping, desk" },
      { word: "comprehensive", meaning: "toàn diện, bao quát mọi khía cạnh", pinyin: "/ˌkɑːm.prɪˈhen.sɪv/", word_type: "Tính từ", level: "B2", example: "Students need a comprehensive understanding of grammar rules.", example_meaning: "Học sinh cần sự am hiểu toàn diện về các cấu trúc ngữ pháp.", visual_keywords: "library, books, globe" },
      { word: "accumulate", meaning: "tích lũy, gom góp dần nhiều lên", pinyin: "/əˈkjuː.mjə.leɪt/", word_type: "Động từ", level: "B1", example: "Regular revision helps you accumulate vast knowledge.", example_meaning: "Ôn tập thường xuyên giúp bạn tích lũy lượng kiến thức khổng lồ.", visual_keywords: "coins, treasure, library" },
      { word: "adolescence", meaning: "thời niên thiếu, giai đoạn chuyển giao dậy thì", pinyin: "/ˌæd.əˈles.əns/", word_type: "Danh từ", level: "B2", example: "Adolescence is a crucial stage of cognitive development.", example_meaning: "Tuổi vị thành niên là giai đoạn cốt lõi của sự phát triển nhận thức.", visual_keywords: "school, teenager, friends" },
      { word: "evaluate", meaning: "đánh giá giá trị, kiểm định trình độ", pinyin: "/ɪˈvæl.ju.eɪt/", word_type: "Động từ", level: "B1", example: "We need correct metrics to evaluate learner performance.", example_meaning: "Chúng ta cần các chỉ số chính xác để đánh giá hiệu suất của học viên.", visual_keywords: "exam, report, checklist" }
    ]
  },
  {
    id: "pw-en-colloc",
    category: "Sách & Collocations",
    title: "Từ vựng bứt tốc 9+ (Mai Phương Cô khuyên dùng)",
    description: "Bộ Collocations, Idioms bẫy điểm 9+ tuyển chọn cẩn thận bộc phát điểm số cao trong bài thi chính thức.",
    wordsCount: 4,
    difficulty: "4/5",
    tag: "Chuyên sâu VIP",
    color: "from-indigo-500 to-purple-600",
    words: [
      { word: "burn the midnight oil", meaning: "thức khuya học bài/làm việc chăm chỉ", pinyin: "/bɜːrn ðə ˈmɪdnaɪt ɔɪl/", word_type: "Cụm thành ngữ", level: "C1", example: "She burns the midnight oil to conquer the IELTS writing tasks.", example_meaning: "Cô ấy thức khuya cày bài để chinh phục các tác vụ viết IELTS.", visual_keywords: "midnight, study, lamp" },
      { word: "at the drop of a hat", meaning: "ngay lập tức không do dự", pinyin: "/æt ðə drɑːp əv ə hæt/", word_type: "Cụm thành ngữ", level: "B2", example: "He is always ready to translate papers at the drop of a hat.", example_meaning: "Anh ấy luôn sẵn sàng dịch thuật các tài liệu ngay lập tức không do dự.", visual_keywords: "fast, runner, clock" },
      { word: "face the music", meaning: "chấp nhận đối mặt với hậu quả/hình phạt thực tế", pinyin: "/feɪs ðə ˈmjuːzɪk/", word_type: "Cụm thành ngữ", level: "B2", example: "Losing exp points means you have to face the music and study.", example_meaning: "Bị trừ điểm kinh nghiệm nghĩa là bạn phải đối mặt thực tại và học bài.", visual_keywords: "judge, court, sad" },
      { word: "take standard steps", meaning: "áp dụng các bước chuẩn hóa khoa học", pinyin: "/teɪk ˈstændərd steps/", word_type: "Cụm từ", level: "B1", example: "The app takes standard steps to stimulate dual-coding memory.", example_meaning: "Ứng dụng áp dụng các bước chuẩn hóa để kích thích ghi nhớ song mã.", visual_keywords: "steps, mountain, flag" }
    ]
  },
  {
    id: "pw-en-ielts",
    category: "IELTS",
    title: "Academic Writing Task 2 - Band 8.0+",
    description: "Lượng từ vựng đắt giá giúp nâng cao tối đa điểm số Lexical Resource trong bài luận viết học thuật.",
    wordsCount: 4,
    difficulty: "5/5",
    tag: "Đắt giá 8.0+",
    color: "from-rose-500 to-orange-600",
    words: [
      { word: "ubiquitous", meaning: "xuất hiện ở khắp mọi nơi, phổ biến rộng khắp", pinyin: "/juːˈbɪk.wə.təs/", word_type: "Tính từ", level: "C1", example: "Social network systems are now completely ubiquitous in daily life.", example_meaning: "Hệ thống mạng xã hội nay đã hoàn toàn phổ biến khắp nơi trong đời sống thường nhật.", visual_keywords: "smartphone, city, sky" },
      { word: "mitigate", meaning: "làm giảm bớt, nhẹ đi tác động tiêu cực", pinyin: "/ˈmɪt̬.ə.ɡeɪt/", word_type: "Động từ", level: "C1", example: "Sustainable policies can mitigate serious urban pollution problems.", example_meaning: "Chính sách bền vững giúp giảm thiểu vấn đề ô nhiễm đô thị nghiêm trọng.", visual_keywords: "shield, medic, green" },
      { word: "counterproductive", meaning: "phản tác dụng, đem lại phiền hà phá hoại", pinyin: "/ˌkaʊn.t̬ɚ.prəˈdʌk.tɪv/", word_type: "Tính từ", level: "C2", example: "Penalizing students harshly often turns out to be counterproductive.", example_meaning: "Phạt học sinh một cách hà khắc thường có chiều hướng ngược lại là phản tác dụng.", visual_keywords: "fever, head, broken" },
      { word: "discrepancy", meaning: "sự mâu thuẫn, lệch pha bất đồng dữ liệu", pinyin: "/dɪˈskrep.ən.si/", word_type: "Danh từ", level: "C1", example: "There is a minor discrepancy between two translation outputs.", example_meaning: "Có một sự mâu thuẫn/khác biệt nhỏ giữa hai bản dịch đầu ra.", visual_keywords: "split, puzzle, scales" }
    ]
  }
];

const pathwaysZH = [
  {
    id: "pw-zh-hsk45",
    category: "HSK",
    title: "Chinh phục HSK 4 & 5 - Săn học bổng CSC",
    description: "Bộ từ vựng trọng tâm nhất xuất hiện thường trực trong các bài thi đọc, viết và nghe hiểu khóa gần đây.",
    wordsCount: 4,
    difficulty: "3/5",
    tag: "Chuyên sâu HSK",
    color: "from-amber-600 to-red-600",
    words: [
      { word: "克服", meaning: "khắc phục, vượt qua (khó khăn, chướng ngại)", pinyin: "kèfú", word_type: "Động từ", level: "HSK 4", example: "我们必须努力克服学习中的重重困难。", example_meaning: "Chúng ta cần nỗ lực khắc phục khó khăn trùng trùng trong học tập.", visual_keywords: "mountain, climbing, victory" },
      { word: "犹豫", meaning: "do dự, ngập ngừng lưỡng lự chưa quyết", pinyin: "yóuyù", word_type: "Tính từ / Động từ", level: "HSK 5", example: "面对难得的出国机会，他毫不犹豫地答应了。", example_meaning: "Đối mặt cơ hội đi nước ngoài hiếm có, anh ấy đồng ý không chút do dự.", visual_keywords: "choose, direction, split" },
      { word: "积累", meaning: "tích lũy, tích tụ (kinh nghiệm, kiến thức, tiền của)", pinyin: "jīlěi", word_type: "Động từ / Danh từ", level: "HSK 4", example: "语言学习是一个不断积累的过程。", example_meaning: "Học ngôn ngữ là một quá trình tích lũy không ngừng nghỉ.", visual_keywords: "coins, treasure, reading" },
      { word: "推荐", meaning: "tiến cử, giới thiệu (ai đó hoặc giải pháp)", pinyin: "tuījiàn", word_type: "Động từ", level: "HSK 5", example: "老师向我推荐了这本科学记忆的词汇书。", example_meaning: "Thầy giáo đã giới thiệu cho tôi cuốn sách từ vựng khoa học ghi nhớ này.", visual_keywords: "book, ribbon, star" }
    ]
  },
  {
    id: "pw-zh-office",
    category: "Người đi làm & Giao tiếp",
    title: "Tiếng Trung Thương mại & Công Sở chuyên nghiệp",
    description: "Từ vựng đàm phán thương vụ, làm việc tập đoàn Trung Quốc, Đài Loan nâng cao thu nhập x2.",
    wordsCount: 3,
    difficulty: "4/5",
    tag: "Thực chiến Office",
    color: "from-emerald-600 to-teal-700",
    words: [
      { word: "合作", meaning: "hợp tác, phối hợp đôi bên cùng có lợi", pinyin: "hézuò", word_type: "Động từ / Danh từ", level: "HSK 4", example: "建立长期合作关系对双方都有利。", example_meaning: "Thiết lập quan hệ hợp tác lâu dài có lợi cho cả hai bên.", visual_keywords: "handshake, business, agreement" },
      { word: "谈判", meaning: "đàm phán thương lượng, thương nghị điều khoản", pinyin: "tánpàn", word_type: "Động từ / Danh từ", level: "HSK 5", example: "双方代表正在会议室进行商业谈判。", example_meaning: "Đại biểu hai bên đang tiến hành đàm phán thương mại ở phòng họp.", visual_keywords: "boardroom, suit, deal" },
      { word: "效益", meaning: "hiệu quả và lợi ích thiết thực, năng suất kinh tế", pinyin: "xiàoyì", word_type: "Danh từ", level: "HSK 5", example: "这种科学学习法能提高学习效益。", example_meaning: "Phương pháp học khoa học này có khả năng gia tăng hiệu quả học tập.", visual_keywords: "graph, rocket, success" }
    ]
  }
];

export default function VocabularySkill({
  userId,
  targetLang,
  savedWords,
  onAddExp,
  onRefreshWords,
  onBack
}: VocabularySkillProps) {
  // Navigation: "dashboard" | "add_words" | "practice" | "rankings"
  const [viewState, setViewState] = useState<"dashboard" | "add_words" | "practice" | "rankings">("dashboard");

  // Filter inside word lists
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "forgot" | "hard" | "easy">("all");

  // Selection state for Pathway Import Decks
  const [activePathwayCategory, setActivePathwayCategory] = useState("Tất cả");

  // SINGLE ADD WORD STATE
  const [singleWordInput, setSingleWordInput] = useState("");
  const [isSingleLoading, setIsSingleLoading] = useState(false);
  const [singleResult, setSingleResult] = useState<any | null>(null);

  // FILE PARSING STATE
  const [isParsingFiles, setIsParsingFiles] = useState(false);
  const [parsedDrafts, setParsedDrafts] = useState<any[]>([]);
  const [selectedDraftIndices, setSelectedDraftIndices] = useState<number[]>([]);
  const [uploadError, setUploadError] = useState("");

  // DYNAMIC COMPACT POPUPS DESIGNED ACCORDING TO SCREENSHOT
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [aiTab, setAiTab] = useState<"topic" | "image" | "lookup">("topic");
  const [topicInput, setTopicInput] = useState("");
  const [isTopicLoading, setIsTopicLoading] = useState(false);

  // Manual input variables
  const [manualWord, setManualWord] = useState("");
  const [manualMeaning, setManualMeaning] = useState("");
  const [manualPinyin, setManualPinyin] = useState("");
  const [manualWordType, setManualWordType] = useState("Danh từ");
  const [manualExample, setManualExample] = useState("");
  const [manualExampleMeaning, setManualExampleMeaning] = useState("");
  const [manualLevel, setManualLevel] = useState("");

  // ACTIVE GAME STATE inside "practice"
  const [activeGame, setActiveGame] = useState<"select" | "flashcard" | "mcq" | "matching" | "spelling">("select");
  const [gameLevel, setGameLevel] = useState("all");
  
  // MCQ Game State
  const [mcqList, setMcqList] = useState<any[]>([]);
  const [mcqIndex, setMcqIndex] = useState(0);
  const [mcqScore, setMcqScore] = useState(0);
  const [mcqSelectedOpt, setMcqSelectedOpt] = useState<number | null>(null);
  const [mcqAnswered, setMcqAnswered] = useState(false);

  // Matching Game State
  const [matchLeft, setMatchLeft] = useState<any[]>([]); // Words
  const [matchRight, setMatchRight] = useState<any[]>([]); // Definitions
  const [selectedWordId, setSelectedWordId] = useState<string | number | null>(null);
  const [selectedDefId, setSelectedDefId] = useState<string | number | null>(null);
  const [matchedIds, setMatchedIds] = useState<any[]>([]); // Paired word ids
  const [matchSuccessCount, setMatchSuccessCount] = useState(0);

  // Spelling Quiz State
  const [spellingList, setSpellingList] = useState<any[]>([]);
  const [spellingIndex, setSpellingIndex] = useState(0);
  const [spellingInput, setSpellingInput] = useState("");
  const [spellingSubmitted, setSpellingSubmitted] = useState(false);
  const [spellingCorrect, setSpellingCorrect] = useState(false);
  const [spellingScore, setSpellingScore] = useState(0);

  const isEn = targetLang === "English";
  const primaryColorClass = isEn ? "text-indigo-650" : "text-[#7c5b2a]";
  const bgPrimaryClass = isEn ? "bg-indigo-600 hover:bg-indigo-700" : "bg-[#a67c42] hover:bg-[#8e6531]";
  const borderTheme = isEn ? "border-indigo-100 bg-sky-50/10" : "border-[#ebdcb4] bg-[#fafaf6]";
  const selectedThemeBtn = isEn ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "bg-[#a67c42] text-white shadow-md shadow-amber-200";

  // Calculated numbers
  const spaceWords = savedWords.filter((w) => w.language === targetLang);
  const totalCount = spaceWords.length;
  const masteredCount = spaceWords.filter((w) => w.status === "easy").length;
  const forgotCount = spaceWords.filter((w) => w.status === "forgot" || !w.status).length;
  const hardCount = spaceWords.filter((w) => w.status === "hard").length;
  const masteryProgress = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;

  // Active pathways based on selected target language
  const currentPathways = isEn ? pathwaysEN : pathwaysZH;
  const pathwayCategories = ["Tất cả", ...new Set(currentPathways.map(p => p.category))];

  // Filtered pathways
  const filteredPathways = activePathwayCategory === "Tất cả" 
    ? currentPathways 
    : currentPathways.filter(p => p.category === activePathwayCategory);

  // Table items filtered
  const filteredWords = spaceWords.filter((w) => {
    const matchesSearch = w.word.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          w.meaning.toLowerCase().includes(searchQuery.toLowerCase());
    if (statusFilter === "all") return matchesSearch;
    if (statusFilter === "easy") return matchesSearch && w.status === "easy";
    if (statusFilter === "hard") return matchesSearch && w.status === "hard";
    if (statusFilter === "forgot") return matchesSearch && (w.status === "forgot" || !w.status);
    return matchesSearch;
  });

  // SPEAK Word wrapper
  const speakWord = (word: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = isEn ? "en-US" : "zh-CN";
    window.speechSynthesis.speak(utterance);
  };

  // TRIGGER POPUP ALERTS
  const showBubbleAlert = (message: string, isXp = true) => {
    const bubble = document.createElement("div");
    bubble.className = "fixed bottom-12 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-extrabold text-[11px] px-5 py-3 rounded-full shadow-xl flex items-center gap-2 border border-slate-700 animate-bounce cursor-pointer";
    bubble.innerHTML = isXp ? `🔥 ${message} 💎` : message;
    document.body.appendChild(bubble);
    setTimeout(() => bubble.remove(), 1600);
  };

  // -----------------------------------------------------
  // IMPORT PRESET PATHWAY METHOD
  // -----------------------------------------------------
  const handleImportPathway = async (pathway: any) => {
    try {
      let newlyAdded = 0;
      for (const item of pathway.words) {
        // Check if word already exists in saved list
        const exists = spaceWords.some(w => w.word.toLowerCase() === item.word.toLowerCase());
        if (!exists) {
          await saveWord(userId, {
            word: item.word,
            language: targetLang,
            meaning: item.meaning,
            pinyin: item.pinyin,
            word_type: item.word_type,
            level: item.level,
            example: item.example,
            example_meaning: item.example_meaning,
            status: "forgot",
            visual_keywords: item.visual_keywords,
            image_url: `https://images.unsplash.com/featured/400x300/?${encodeURIComponent(item.visual_keywords || item.word)}`
          });
          newlyAdded++;
        }
      }

      onRefreshWords();
      onAddExp(newlyAdded * 15);
      showBubbleAlert(`Đã nhập khẩu bộ từ "${pathway.title}"! Đã thêm ${newlyAdded} từ mới. Nhận liền +${newlyAdded * 15} XP!`);
    } catch (err: any) {
      console.error(err);
      alert("Lỗi nhập khẩu bộ từ: " + err.message);
    }
  };

  // -----------------------------------------------------
  // ADD WORD WITH SINGLE AI LOOKUP
  // -----------------------------------------------------
  const handleLookupSingleWord = async () => {
    if (!singleWordInput.trim()) return;
    setIsSingleLoading(true);
    setSingleResult(null);
    try {
      const response = await fetch("/api/gemini/lookup-word", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: singleWordInput, language: targetLang }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Lỗi tra cứu từ vựng.");
      }

      const parsed = await response.json();
      setSingleResult(parsed);
    } catch (err: any) {
      console.error(err);
      alert("Không thể tra cứu từ vựng: " + err.message);
    } finally {
      setIsSingleLoading(false);
    }
  };

  const handleSaveSingleWord = async () => {
    if (!singleResult) return;
    try {
      await saveWord(userId, {
        word: singleWordInput,
        language: targetLang,
        meaning: singleResult.meaning || "Chưa có nghĩa dịch",
        pinyin: singleResult.pinyin || "",
        word_type: singleResult.word_type || "Từ vựng",
        level: singleResult.level || "Học thuật",
        example: singleResult.example || "",
        example_meaning: singleResult.exampleMeaning || "",
        status: "forgot",
        visual_keywords: singleResult.visualKeywords || singleWordInput,
        image_url: singleResult.imageUrl
      });

      onRefreshWords();
      onAddExp(15);
      showBubbleAlert(`Đã lưu "${singleWordInput}" thành công! Nhận +15 XP`);
      setSingleWordInput("");
      setSingleResult(null);
    } catch (err: any) {
      console.error(err);
      alert("Lỗi khi lưu từ: " + err.message);
    }
  };

  // -----------------------------------------------------
  // MULTIMODAL FILE & IMAGE DRAG/UPLOAD HANDLING
  // -----------------------------------------------------
  const handleFileDropOrSelect = async (e: any) => {
    e.preventDefault();
    const files = e.target.files || e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setIsParsingFiles(true);
    setUploadError("");
    setParsedDrafts([]);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const rawResult = reader.result as string;
        const commaIdx = rawResult.indexOf(",");
        const base64Data = commaIdx !== -1 ? rawResult.substring(commaIdx + 1) : rawResult;

        const response = await fetch("/api/gemini/parse-file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            base64: base64Data,
            mimeType: file.type || "image/jpeg",
            language: targetLang
          })
        });

        if (!response.ok) {
          const errTxt = await response.text();
          throw new Error(errTxt || "Không thể phân tích cú pháp tệp dữ liệu.");
        }

        const list = await response.json();
        if (Array.isArray(list) && list.length > 0) {
          setParsedDrafts(list);
          // Auto select all by default
          setSelectedDraftIndices(list.map((_, i) => i));
          showBubbleAlert(`Đã quét được ${list.length} từ vựng mới từ tệp đính kèm của bạn!`, false);
        } else {
          setUploadError("Gemini không phát hiện từ vựng học thuật nào trong tài liệu này. Hãy chọn một tài liệu khác.");
        }
        setIsParsingFiles(false);
      };

      reader.onerror = () => {
        setUploadError("Không thể đọc tệp dữ liệu.");
        setIsParsingFiles(false);
      };

      reader.readAsDataURL(file);
    } catch (err: any) {
      console.error(err);
      setUploadError("Lỗi hệ thống phân tách: " + err.message);
      setIsParsingFiles(false);
    }
  };

  const handleBulkImportDrafts = async () => {
    if (parsedDrafts.length === 0 || selectedDraftIndices.length === 0) return;
    try {
      let count = 0;
      for (const idx of selectedDraftIndices) {
        const item = parsedDrafts[idx];
        await saveWord(userId, {
          word: item.word,
          language: targetLang,
          meaning: item.meaning,
          pinyin: item.pinyin,
          word_type: item.word_type,
          level: item.level,
          example: item.example,
          example_meaning: item.exampleMeaning,
          status: "forgot",
          visual_keywords: item.visualKeywords || item.word,
          image_url: item.imageUrl
        });
        count++;
      }

      onRefreshWords();
      onAddExp(count * 15);
      showBubbleAlert(`Nhập khẩu thành công ${count} từ vựng từ tệp tin! Nhận ngay +${count * 15} XP! 💎`);
      setParsedDrafts([]);
      setSelectedDraftIndices([]);
    } catch (err: any) {
      console.error(err);
      alert("Lỗi khi nhập khẩu hàng loạt: " + err.message);
    }
  };

  const handleGenerateFromTopic = async () => {
    if (!topicInput.trim()) return;
    setIsTopicLoading(true);
    setUploadError("");
    setParsedDrafts([]);
    try {
      const response = await fetch("/api/gemini/generate-topic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: topicInput,
          language: targetLang
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Lỗi tạo từ vựng từ chủ đề.");
      }

      const list = await response.json();
      if (Array.isArray(list) && list.length > 0) {
        setParsedDrafts(list);
        setSelectedDraftIndices(list.map((_, i) => i));
        showBubbleAlert(`Đã tạo thành công ${list.length} từ vựng từ chủ đề của bạn!`, false);
      } else {
        setUploadError("Không tạo được từ vựng nào. Hãy thử chủ đề khác.");
      }
    } catch (err: any) {
      console.error(err);
      setUploadError("Lỗi hệ thống tạo từ: " + err.message);
    } finally {
      setIsTopicLoading(false);
    }
  };

  const handleManualSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualWord.trim() || !manualMeaning.trim()) {
      alert("Vui lòng điền đầy đủ từ vựng và định nghĩa!");
      return;
    }
    try {
      await saveWord(userId, {
        word: manualWord,
        language: targetLang,
        meaning: manualMeaning,
        pinyin: manualPinyin,
        word_type: manualWordType,
        level: manualLevel || (isEn ? "B1" : "HSK3"),
        example: manualExample,
        example_meaning: manualExampleMeaning,
        status: "forgot",
        visual_keywords: manualWord,
        image_url: `https://images.unsplash.com/featured/400x300/?${encodeURIComponent(manualWord)}`
      });

      onRefreshWords();
      onAddExp(15);
      showBubbleAlert(`Đã lưu "${manualWord}" thành công! Nhận +15 XP`);
      setManualWord("");
      setManualMeaning("");
      setManualPinyin("");
      setManualExample("");
      setManualExampleMeaning("");
      setManualLevel("");
      setIsBulkModalOpen(false);
    } catch (err: any) {
      console.error(err);
      alert("Lỗi khi lưu từ thủ công: " + err.message);
    }
  };

  // -----------------------------------------------------
  // INTERACTIVE STUDY GAMES ENGINE
  // -----------------------------------------------------

  // MCQ Game: Generate Questions
  const initMcqGame = () => {
    if (spaceWords.length < 3) {
      alert("Vui lòng tích lũy thêm tối thiểu 3 từ vựng để mở khóa Trắc nghiệm Học thuật!");
      return;
    }
    const shuffled = [...spaceWords].sort(() => 0.5 - Math.random());
    const sliceCount = Math.min(5, spaceWords.length);
    const gamePool = shuffled.slice(0, sliceCount);

    const questionsList = gamePool.map((wordObj) => {
      // Correct meaning
      const correctMeaning = wordObj.meaning;
      // Get wrong meanings
      const wrongPool = spaceWords
        .filter((w) => w.id !== wordObj.id)
        .map((w) => w.meaning)
        .filter((val, i, arr) => arr.indexOf(val) === i); // unique

      // If we don't have enough wrong meanings, put fallbacks
      while (wrongPool.length < 3) {
        wrongPool.push("Nghĩa dự phòng học thuật " + (wrongPool.length + 1));
      }

      // Shuffle wrong answers and select 3
      const shuffledWrongs = wrongPool.sort(() => 0.5 - Math.random()).slice(0, 3);
      const options = [correctMeaning, ...shuffledWrongs].sort(() => 0.5 - Math.random());
      const correctIndex = options.indexOf(correctMeaning);

      return {
        word: wordObj.word,
        pinyin: wordObj.pinyin,
        example: wordObj.example,
        imageUrl: wordObj.image_url,
        options,
        correctIndex,
        originalWord: wordObj
      };
    });

    setMcqList(questionsList);
    setMcqIndex(0);
    setMcqScore(0);
    setMcqSelectedOpt(null);
    setMcqAnswered(false);
    setActiveGame("mcq");
  };

  const handleSelectMcqOption = (optIdx: number) => {
    if (mcqAnswered) return;
    setMcqSelectedOpt(optIdx);
    setMcqAnswered(true);

    const isCorrect = optIdx === mcqList[mcqIndex].correctIndex;
    if (isCorrect) {
      setMcqScore(prev => prev + 1);
      onAddExp(15);
      showBubbleAlert("Chính xác! Đã nhận +15 XP");
      // Update memorized level in DB optionally if correct
      if (mcqList[mcqIndex].originalWord.id && !String(mcqList[mcqIndex].originalWord.id).startsWith("default-")) {
        updateWordStatus(userId, mcqList[mcqIndex].originalWord.id, "easy");
      }
    } else {
      showBubbleAlert("Ơ kìa! Câu trả lời chưa đúng rồi 🥺", false);
      if (mcqList[mcqIndex].originalWord.id && !String(mcqList[mcqIndex].originalWord.id).startsWith("default-")) {
        updateWordStatus(userId, mcqList[mcqIndex].originalWord.id, "forgot");
      }
    }
  };

  const handleNextMcq = () => {
    if (mcqIndex < mcqList.length - 1) {
      setMcqIndex(prev => prev + 1);
      setMcqSelectedOpt(null);
      setMcqAnswered(false);
    } else {
      // Completed Game summary
      onRefreshWords();
    }
  };


  // Matching Pairs Game: Generate Pairs
  const initMatchingGame = () => {
    if (spaceWords.length < 3) {
      alert("Vui lòng tích lũy thêm tối thiểu 3 từ vựng để chơi nối từ vựng ghép đôi!");
      return;
    }
    const sampleSize = Math.min(5, spaceWords.length);
    const shuffled = [...spaceWords].sort(() => 0.5 - Math.random()).slice(0, sampleSize);

    // Left column: Words
    const leftColumn = shuffled.map(w => ({ id: w.id, text: w.word })).sort(() => 0.5 - Math.random());
    // Right column: Translations
    const rightColumn = shuffled.map(w => ({ id: w.id, text: w.meaning })).sort(() => 0.5 - Math.random());

    setMatchLeft(leftColumn);
    setMatchRight(rightColumn);
    setSelectedWordId(null);
    setSelectedDefId(null);
    setMatchedIds([]);
    setMatchSuccessCount(0);
    setActiveGame("matching");
  };

  const handleSelectLeftWord = (id: string | number) => {
    if (matchedIds.includes(id)) return;
    setSelectedWordId(id);

    // If already selected description, check matchup
    if (selectedDefId !== null) {
      checkMatchResult(id, selectedDefId);
    }
  };

  const handleSelectRightDef = (id: string | number) => {
    if (matchedIds.includes(id)) return;
    setSelectedDefId(id);

    // If already selected vocabulary term, check matchup
    if (selectedWordId !== null) {
      checkMatchResult(selectedWordId, id);
    }
  };

  const checkMatchResult = (wordId: string | number, defId: string | number) => {
    if (wordId === defId) {
      // Sparkly match!
      setMatchedIds(prev => [...prev, wordId]);
      setMatchSuccessCount(prev => prev + 1);
      onAddExp(10);
      showBubbleAlert("Hợp nhất song mã! +10 XP");
    } else {
      showBubbleAlert("Chưa trùng khớp rồi, hãy thử lại! ❤️", false);
    }
    // reset selection variables
    setSelectedWordId(null);
    setSelectedDefId(null);
  };


  // Writing Spelling Quiz: Generate Games
  const initSpellingGame = () => {
    if (spaceWords.length < 2) {
      alert("Vui lòng thêm tối thiểu 2 từ để kích hoạt chế độ Luyện gõ nâng cao!");
      return;
    }
    const sliceCount = Math.min(5, spaceWords.length);
    const shuffled = [...spaceWords].sort(() => 0.5 - Math.random()).slice(0, sliceCount);

    setSpellingList(shuffled);
    setSpellingIndex(0);
    setSpellingInput("");
    setSpellingSubmitted(false);
    setSpellingCorrect(false);
    setSpellingScore(0);
    setActiveGame("spelling");
  };

  const handleSubmitSpelling = () => {
    if (spellingSubmitted) return;
    const correctWord = spellingList[spellingIndex].word.trim().toLowerCase();
    const isCorrect = spellingInput.trim().toLowerCase() === correctWord;

    setSpellingSubmitted(true);
    setSpellingCorrect(isCorrect);

    if (isCorrect) {
      setSpellingScore(prev => prev + 1);
      onAddExp(20);
      showBubbleAlert("Quyết đoán! Gõ đúng rồi. +20 XP");
      if (spellingList[spellingIndex].id && !String(spellingList[spellingIndex].id).startsWith("default-")) {
        updateWordStatus(userId, spellingList[spellingIndex].id, "easy");
      }
    } else {
      showBubbleAlert("Gõ sai chính tả mất rồi! 💥", false);
      if (spellingList[spellingIndex].id && !String(spellingList[spellingIndex].id).startsWith("default-")) {
        updateWordStatus(userId, spellingList[spellingIndex].id, "forgot");
      }
    }
  };

  const handleNextSpelling = () => {
    if (spellingIndex < spellingList.length - 1) {
      setSpellingIndex(prev => prev + 1);
      setSpellingInput("");
      setSpellingSubmitted(false);
    } else {
      onRefreshWords();
    }
  };


  const handleDeleteWordItem = async (wordId: string | number) => {
    if (!confirm("Bạn muốn xóa từ vựng này khỏi sổ tay?")) return;
    try {
      // Delete using direct endpoint or client-side mock logic for simplicity
      const { error } = await supabase.from("vocabulary").delete().eq("id", wordId);
      if (error) {
        // Fallback delete local storage
        if (!userId) {
          const local = localStorage.getItem("lingua_words_guest");
          if (local) {
            const arr = JSON.parse(local).filter((w: any) => w.id !== wordId);
            localStorage.setItem("lingua_words_guest", JSON.stringify(arr));
          }
        } else {
          const localKey = `lingua_words_${userId}`;
          const local = localStorage.getItem(localKey);
          if (local) {
            const arr = JSON.parse(local).filter((w: any) => w.id !== wordId);
            localStorage.setItem(localKey, JSON.stringify(arr));
          }
        }
      }
      onRefreshWords();
      showBubbleAlert("Đã xóa từ vựng.", false);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleToggleStateWordFlag = async (item: VocabularyWord) => {
    if (!item.id) return;
    const nextStatus = item.status === "easy" ? "forgot" : "easy";
    await updateWordStatus(userId, item.id, nextStatus);
    onRefreshWords();
    showBubbleAlert(nextStatus === "easy" ? "Đã đánh dấu thuộc từ! ⭐" : "Đã đưa về Chưa thuộc 🔴", false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* SECTION 1: HEADER & BACK CONTROLS */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <button
          onClick={onBack}
          className="px-4 py-2 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Trang Chủ</span>
        </button>

        {/* Dynamic switcher tabs */}
        <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center border border-slate-200/60 w-full sm:w-auto overflow-x-auto">
          <button
            onClick={() => { setViewState("dashboard"); setActiveGame("select"); }}
            className={`px-4 py-1.5 text-xs font-extrabold rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${viewState === "dashboard" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
          >
            <Layout className="w-3.5 h-3.5 text-slate-500" />
            Lộ trình học tập
          </button>
          
          <button
            onClick={() => { setViewState("add_words"); }}
            className={`px-4 py-1.5 text-xs font-extrabold rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${viewState === "add_words" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
          >
            <BookMarked className="w-3.5 h-3.5 text-slate-500" />
            Sổ Từ Vựng ({spaceWords.length})
          </button>

          <button
            onClick={() => { setViewState("practice"); setActiveGame("select"); }}
            className={`px-4 py-1.5 text-xs font-extrabold rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${viewState === "practice" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
          >
            <Flame className="w-3.5 h-3.5 text-orange-500 animate-pulse" />
            Luyện tập chuyên nghiệp
          </button>
        </div>
      </div>

      {/* Allan Paivio Dual Coding pedagogical Banner (Always Present to maintain academic scientific value) */}
      <div className={`p-5 rounded-3xl border ${borderTheme} shadow-xs space-y-2`}>
        <div className="flex items-center gap-2">
          <Brain className={`w-4.5 h-4.5 ${primaryColorClass}`} />
          <h2 className={`text-xs font-black uppercase tracking-tight ${primaryColorClass} font-mono`}>
            Thuyết Mã hóa kép của Allan Paivio (Allan Paivio's Dual Coding Theory)
          </h2>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">
          Trí nhớ từ vựng đạt hiệu năng lưu trữ gia tăng 300% khi kênh ngôn từ (phonological channel) và kênh hình ảnh định vị ngữ cảnh (visual channel) đồng thời kết tụ nạp vào cùng một cụm liên kết nơ-ron. Khi rèn luyện, ứng dụng kích động công nghệ Unsplash HTTPS để găm ảnh gợi nhớ sâu, giúp nhớ vĩnh viễn cấu trúc bài học.
        </p>
      </div>

      {/* ========================================================================= */}
      {/* VIEW A: DASHBOARD SCREEN                                                  */}
      {/* ========================================================================= */}
      {viewState === "dashboard" && (
        <div className="space-y-6 animate-scale-up">
          
          {/* STATS & STREAK GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Study illustration Cover Banner */}
            <div className="lg:col-span-5 bg-gradient-to-br from-indigo-900 to-slate-900 p-6 rounded-3xl text-white relative overflow-hidden flex flex-col justify-between min-h-[180px] shadow-lg border border-indigo-950">
              <div className="absolute right-[-10px] bottom-[-20px] opacity-25 w-40 h-40">
                <Brain className="w-full h-full text-indigo-400 stroke-1" />
              </div>
              <div className="space-y-1 z-10">
                <span className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold text-indigo-300 uppercase tracking-widest border border-white/5">
                  Quản trị viên LinguaLogic
                </span>
                <h3 className="text-lg font-black tracking-tight pt-1">Học phần Luyện Từ</h3>
                <p className="text-xs text-indigo-200/80 leading-relaxed font-semibold max-w-xs">
                  Chào mừng bạn khởi động ngày mới đầy kỷ luật. Hãy bồi đắp vốn từ với phương pháp song mã ngay hôm nay!
                </p>
              </div>
              <div className="z-10 pt-2">
                <button 
                  onClick={() => setViewState("add_words")} 
                  className={`px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black hover:bg-indigo-500 transition cursor-pointer flex items-center gap-1 border border-indigo-500`}
                >
                  <span>Mở Sổ Từ Vựng của tôi</span>
                  <span>➜</span>
                </button>
              </div>
            </div>

            {/* Substantive Statistics counters blocks (Total, Mastered, Unmastered, Percentage) */}
            <div className="lg:col-span-4 grid grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-col justify-between shadow-2xs hover:shadow-xs transition">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 font-mono">TỔNG TỪ VỰNG</span>
                <h2 className="text-3xl font-black text-slate-800 font-mono mt-2">{totalCount}</h2>
                <span className="text-[9px] text-slate-400 font-semibold mt-1">Từ đã nạp thế hệ AI</span>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-col justify-between shadow-2xs hover:shadow-xs transition">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-500 font-mono">ĐÃ THUỘC (EASY)</span>
                <h2 className="text-3xl font-black text-emerald-600 font-mono mt-2">{masteredCount}</h2>
                <span className="text-[9px] text-slate-400 font-semibold mt-1">Tỉ lệ: {masteryProgress}%</span>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-col justify-between shadow-2xs hover:shadow-xs transition">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-500 font-mono">CẦN ÔN TẬP</span>
                <h2 className="text-3xl font-black text-amber-600 font-mono mt-2">{hardCount}</h2>
                <span className="text-[9px] text-slate-400 font-semibold mt-1">Ghi nhớ mức Trung bình</span>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-col justify-between shadow-2xs hover:shadow-xs transition">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-rose-500 font-mono">CHƯA HỌC (FORGOT)</span>
                <h2 className="text-3xl font-black text-rose-600 font-mono mt-2">{forgotCount}</h2>
                <span className="text-[9px] text-slate-400 font-semibold mt-1">Cần tăng tốc cày game</span>
              </div>
            </div>

            {/* Active Study Streak calendars badge tracker (Right) */}
            <div className="lg:col-span-3 bg-gradient-to-b from-amber-50 to-orange-50/50 border border-orange-100 p-5 rounded-3xl flex flex-col justify-between shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-5 h-5 text-orange-500 fill-orange-500 animate-pulse" />
                  <span className="text-xs font-black text-orange-950 uppercase tracking-tight">CHUỖI NGÀY HỌC</span>
                </div>
                <span className="text-[10px] font-black bg-orange-200/50 text-orange-800 px-2 py-0.5 rounded-full">{totalCount > 0 ? "Kích hoạt" : "Chưa bộc phát"}</span>
              </div>

              <div className="my-3.5 text-center sm:text-left">
                <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-baseline justify-center sm:justify-start gap-1">
                  <span>1</span>
                  <span className="text-xs font-bold text-slate-500">ngày liên tiếp</span>
                </h1>
                <p className="text-[10px] text-slate-650 font-semibold mt-0.5">Duy trì học mỗi ngày bùng nổ 200% trí lực!</p>
              </div>

              {/* Day dots Monday through Sunday */}
              <div className="flex items-center justify-between gap-1 border-t border-orange-100/80 pt-2.5">
                {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day, idx) => (
                  <div key={day} className="flex flex-col items-center gap-1">
                    <span className="text-[9px] font-black text-slate-400 font-mono">{day}</span>
                    <div className={`w-6.5 h-6.5 rounded-full flex items-center justify-center text-xs font-bold border transition ${idx === 0 ? "bg-orange-500 text-white border-orange-600 shadow-xs" : "bg-white text-slate-300 border-slate-200"}`}>
                      {idx === 0 ? "🔥" : "✓"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* QUICK ACTIONS ROW ("Truy cập nhanh") */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase text-slate-400 tracking-widest font-mono">Truy cập nhanh học liệu</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              
              <div 
                onClick={() => setViewState("add_words")} 
                className="bg-white border border-slate-200 hover:border-indigo-200 p-4 rounded-3xl shadow-3xs hover:shadow-xs transition cursor-pointer text-center md:text-left group"
              >
                <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-150 flex items-center justify-center mx-auto md:mx-0 group-hover:scale-110 transition">
                  <Plus className="w-5 h-5 text-indigo-650" />
                </div>
                <h5 className="text-xs font-black text-slate-800 mt-2.5">Thêm Từ Mới</h5>
                <p className="text-[10px] text-slate-450 font-semibold mt-0.5">AI tự động soạn câu, kéo ảnh</p>
              </div>

              <div 
                onClick={() => { setViewState("practice"); setActiveGame("select"); }} 
                className="bg-white border border-slate-200 hover:border-orange-200 p-4 rounded-3xl shadow-3xs hover:shadow-xs transition cursor-pointer text-center md:text-left group"
              >
                <div className="w-9 h-9 rounded-full bg-orange-50 border border-orange-150 flex items-center justify-center mx-auto md:mx-0 group-hover:scale-110 transition">
                  <Flame className="w-5 h-5 text-orange-500 fill-orange-50" />
                </div>
                <h5 className="text-xs font-black text-slate-800 mt-2.5">Đấu Luyện Tập Game</h5>
                <p className="text-[10px] text-slate-450 font-semibold mt-0.5">4 chế độ trắc nghiệm, ghép nối</p>
              </div>

              <div 
                onClick={() => setViewState("rankings")} 
                className="bg-white border border-slate-200 hover:border-lime-200 p-4 rounded-3xl shadow-3xs hover:shadow-xs transition cursor-pointer text-center md:text-left group"
              >
                <div className="w-9 h-9 rounded-full bg-lime-50 border border-lime-150 flex items-center justify-center mx-auto md:mx-0 group-hover:scale-110 transition">
                  <Trophy className="w-5 h-5 text-lime-650" />
                </div>
                <h5 className="text-xs font-black text-slate-800 mt-2.5">Xếp Hạng Học Viên</h5>
                <p className="text-[10px] text-slate-450 font-semibold mt-0.5">Cạnh tranh bảng vàng bứt tốc</p>
              </div>

              <a 
                href="https://zalo.me" 
                target="_blank" 
                rel="noreferrer"
                className="bg-white border border-slate-200 hover:border-sky-200 p-4 rounded-3xl shadow-3xs hover:shadow-xs transition text-center md:text-left group block"
              >
                <div className="w-9 h-9 rounded-full bg-sky-50 border border-sky-150 flex items-center justify-center mx-auto md:mx-0 group-hover:scale-110 transition">
                  <Users className="w-5 h-5 text-sky-600" />
                </div>
                <h5 className="text-xs font-black text-slate-800 mt-2.5">Cộng Đồng Zalo & FB</h5>
                <p className="text-[10px] text-slate-450 font-semibold mt-0.5">Trao đổi kinh nghiệm học thuật</p>
              </a>

            </div>
          </div>

          {/* LỘ TRÌNH ĐƯỜNG KHOA HỌC (Pathway Curriculum import decks) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-1.5 font-mono">
                  <GraduationCap className="w-4 h-4 text-slate-500" />
                  LỘ TRÌNH ĐƯỜNG BỒI DƯỠNG (CURRICULUM SYSTEM)
                </h3>
                <p className="text-[10px] text-slate-450 font-semibold mt-0.5">Chọn và nhập khẩu ngay các bộ từ học thuật do tiến sĩ danh dự bám sát đề cương biên soạn.</p>
              </div>

              {/* Badges categories swapper */}
              <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                {pathwayCategories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActivePathwayCategory(cat)}
                    className={`px-3 py-1 rounded-lg text-[10px] font-black cursor-pointer transition ${activePathwayCategory === cat ? "bg-white text-slate-900 shadow-sm" : "text-slate-450 hover:text-slate-700"}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid display curve pathways cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPathways.map((pw) => (
                <div key={pw.id} className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs flex flex-col justify-between space-y-4.5 hover:shadow-md transition duration-300 relative overflow-hidden group">
                  <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${pw.color} opacity-[0.03] rounded-bl-full`} />
                  
                  {/* Icon & Title headers */}
                  <div className="space-y-2 relative z-10">
                    <div className="flex justify-between items-center text-[10px] font-black">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md font-mono">{pw.category}</span>
                      <span className="text-orange-600 font-extrabold uppercase tracking-wide">🔥 {pw.tag}</span>
                    </div>

                    <h4 className="text-xs font-black text-slate-900 leading-snug group-hover:text-indigo-650 transition">
                      {pw.title}
                    </h4>

                    <p className="text-[11px] text-slate-500 font-semibold leading-relaxed">
                      {pw.description}
                    </p>
                  </div>

                  {/* Words list of sample words */}
                  <div className="space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-150 relative z-10">
                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 block font-mono">Từ tiêu biểu trong bộ:</span>
                    <div className="flex flex-wrap gap-1">
                      {pw.words.map(w => (
                        <span key={w.word} className="px-1.5 py-0.5 bg-white border border-slate-200 text-slate-700 font-bold font-mono text-[9px] rounded hover:bg-slate-100 transition whitespace-nowrap cursor-help" title={`${w.word_type}: ${w.meaning}`}>
                          {w.word}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom counters specs & Action Import Button */}
                  <div className="flex items-center justify-between text-[11px] pt-1 relative z-10">
                    <div className="flex items-center gap-2 font-mono text-[10px] text-slate-450 font-bold">
                      <span>📄 {pw.wordsCount} thuật ngữ</span>
                      <span>•</span>
                      <span>Độ khó: <span className="text-cyan-600">{pw.difficulty}</span></span>
                    </div>

                    <button
                      onClick={() => handleImportPathway(pw)}
                      className={`px-3 py-1.5 ${bgPrimaryClass} text-white font-black rounded-xl text-[10px] transition cursor-pointer hover:shadow`}
                    >
                      Nhập bộ từ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW B: SỔ TỪ VỰNG DETAILS TABLE SCREEN (& FILE OCR EXTRACTOR)             */}
      {/* ========================================================================= */}
      {viewState === "add_words" && (
        <div className="space-y-6 animate-scale-up">
          {/* HEADER SECTION WITH TITLE */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900 font-display flex items-center gap-2">
                <BookMarked className="w-5 h-5 text-indigo-600" />
                <span>Sổ từ vựng thông minh ({targetLang})</span>
              </h2>
              <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                Quản lý, kiến tạo từ vựng thông thái với trợ lý AI hoặc nạp thủ công nhanh gọn.
              </p>
            </div>
          </div>

          {/* 1. METRICS GRID - FOUR STYLISH BENTO PILLS (Image 3/6) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Metric 1: Tổng số từ */}
            <div className="bg-white border-2 border-sky-400 rounded-2xl p-4 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-black tracking-wider text-slate-450 uppercase block">Tổng vốn từ</span>
                <span className="text-xl font-extrabold text-slate-950 font-mono">{totalCount} từ</span>
              </div>
              <span className="p-2 bg-sky-50 text-sky-600 rounded-xl font-bold text-xs">📊 Toàn bộ</span>
            </div>

            {/* Metric 2: Đã thuộc */}
            <div className="bg-white border-2 border-emerald-400 rounded-2xl p-4 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-black tracking-wider text-slate-450 uppercase block">Đã ghi nhớ</span>
                <span className="text-xl font-extrabold text-[#16a34a] font-mono">{masteredCount} từ</span>
              </div>
              <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl font-bold text-xs">⭐ Đã thuộc</span>
            </div>

            {/* Metric 3: Chưa thuộc */}
            <div className="bg-white border-2 border-amber-400 rounded-2xl p-4 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-black tracking-wider text-slate-450 uppercase block">Chưa nắm vững</span>
                <span className="text-xl font-extrabold text-amber-600 font-mono">{forgotCount + hardCount} từ</span>
              </div>
              <span className="p-2 bg-amber-50 text-amber-600 rounded-xl font-bold text-xs">🔴 Cần học</span>
            </div>

            {/* Metric 4: Tỷ lệ nhớ */}
            <div className="bg-white border-2 border-purple-400 rounded-2xl p-4 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-black tracking-wider text-slate-450 uppercase block">Tỷ lệ thuộc</span>
                <span className="text-xl font-extrabold text-purple-700 font-mono">{masteryProgress}%</span>
              </div>
              <span className="p-2 bg-purple-50 text-purple-700 rounded-xl font-bold text-xs font-mono">🏆 Mastery</span>
            </div>
          </div>

          {/* 2. SUB-BAR ACTIONS & FILTERS (Image 3) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-3xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Filter Search Inputs on Left */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
              {/* Search word text */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-semibold text-slate-800"
                  placeholder="Tìm từ vựng hoặc nghĩa dịch..."
                />
              </div>

              {/* Status Selector Dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">Lọc từ:</span>
                <select
                  value={statusFilter}
                  onChange={(e: any) => setStatusFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-slate-700 text-xs px-3 py-2 rounded-xl font-semibold focus:outline-none focus:bg-white cursor-pointer"
                >
                  <option value="all">📚 Tất cả ({totalCount})</option>
                  <option value="forgot">🔴 Chưa thuộc ({forgotCount})</option>
                  <option value="hard">🟡 Ôn tập ({hardCount})</option>
                  <option value="easy">🟢 Đã thuộc ({masteredCount})</option>
                </select>
              </div>
            </div>

            {/* Quick action buttons on Right (Matches Image 3) */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setParsedDrafts([]);
                  setSelectedDraftIndices([]);
                  setSingleResult(null);
                  setTopicInput("");
                  setUploadError("");
                  setIsAiModalOpen(true);
                }}
                className={`px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-sm`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>⚡ Tạo từ vựng với AI</span>
              </button>

              <button
                onClick={() => {
                  setManualWord("");
                  setManualMeaning("");
                  setManualPinyin("");
                  setManualExample("");
                  setManualExampleMeaning("");
                  setManualLevel("");
                  setIsBulkModalOpen(true);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Thêm nhiều từ</span>
              </button>
            </div>
          </div>

          {/* 3. VOCABULARY LIST TABLE GRID WITH SOLID COMIC BORDER (Image 6) */}
          <div className="bg-white border-2 border-slate-900 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white font-black text-[11px] uppercase tracking-wider font-mono">
                    <th className="py-3 px-4 text-center w-12">STT</th>
                    <th className="py-3 px-4">Từ vựng</th>
                    <th className="py-3 px-4">Nghĩa tiếng Việt</th>
                    <th className="py-3 px-4">Từ loại / Phiên âm</th>
                    <th className="py-3 px-4">Ví dụ ngữ cảnh (Ví dụ & Tiếng Việt)</th>
                    <th className="py-3 px-4 text-center w-24">Thuộc</th>
                    <th className="py-3 px-4 text-center w-12">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 font-semibold text-slate-700">
                  {filteredWords.length > 0 ? (
                    filteredWords.map((item, index) => {
                      const isLearned = item.status === "easy";
                      return (
                        <tr key={item.id || index} className="hover:bg-slate-50/50 transition">
                          {/* INDEX COLUMN */}
                          <td className="py-3.5 px-4 text-center text-slate-400 font-bold font-mono">
                            {index + 1}
                          </td>

                          {/* SPELLING WORD + AUDIO UTTERANCE TRIGGER */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span
                                onClick={() => speakWord(item.word)}
                                className="font-extrabold text-slate-900 tracking-wide font-mono text-[13px] hover:text-indigo-600 cursor-pointer flex items-center gap-1 underline decoration-dotted decoration-indigo-350"
                                title="Bấm để nghe phát âm"
                              >
                                {item.word}
                                <Volume2 className="w-3 h-3 text-indigo-500 inline-block" />
                              </span>
                            </div>
                          </td>

                          {/* MEANING TRANSLATION */}
                          <td className="py-3.5 px-4 max-w-[200px] leading-relaxed text-[12px] text-slate-800 font-display">
                            {item.meaning}
                          </td>

                          {/* CLASSIFICATION & IPA PHONETICAL TRANSCRIPTION */}
                          <td className="py-3.5 px-4 space-y-1">
                            <div className="text-[11px] text-slate-500 font-mono font-bold tracking-wide">
                              {item.pinyin || "—"}
                            </div>
                            <div className="flex gap-1">
                              <span className="text-[9px] font-bold px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded-md text-slate-500 font-mono uppercase">
                                {item.word_type || "Từ loại"}
                              </span>
                              {item.level && (
                                <span className="text-[9px] font-black px-1.5 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-md font-mono">
                                  {item.level}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* ENGLISH EXAMPLE SENTENCE & MEANING ACCREDITED */}
                          <td className="py-3.5 px-4 text-[11px] max-w-[260px] leading-relaxed">
                            <div className="text-slate-600 italic">"{item.example}"</div>
                            {item.example_meaning && (
                              <div className="text-emerald-700 font-semibold mt-1">➔ {item.example_meaning}</div>
                            )}
                          </td>

                          {/* STAR ICON MEMORIZED TOGGLER BUTTON */}
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleToggleStateWordFlag(item)}
                              className={`mx-auto px-2.5 py-1.5 rounded-xl border flex items-center gap-1 transition cursor-pointer text-[10px] font-extrabold ${
                                isLearned
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-600 shadow-3xs"
                                  : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600"
                              }`}
                            >
                              <Star className={`w-3.5 h-3.5 ${isLearned ? "fill-emerald-600 text-emerald-600" : ""}`} />
                              <span>{isLearned ? "Đã thuộc" : "Chưa thuộc"}</span>
                            </button>
                          </td>

                          {/* TRASH DISCARD ACTION */}
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleDeleteWordItem(item.id!)}
                              className="p-1.5 text-slate-350 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Xóa từ"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-16 text-center space-y-2 text-slate-450 font-medium">
                        <div className="text-4xl">📚</div>
                        <p className="text-slate-800 font-extrabold text-sm">Sổ từ vựng đang trống hoặc bộ lọc không khớp</p>
                        <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                          Hãy nhấp nút <strong className="text-indigo-600">⚡ Tạo từ vựng với AI</strong> phía trên hoặc sử dụng các lộ trình có sẵn để mở đầu hành trình học ngôn ngữ đỉnh cao!
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* MODAL Popup A: "TẠO TỪ VỰNG VỚI AI" (Image 4 & 5) */}
          {/* ========================================================================= */}
          {isAiModalOpen && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
              <div className="bg-white border-2 border-slate-900 text-left rounded-3xl w-full max-w-2xl shadow-2xl relative flex flex-col max-h-[90vh] animate-scale-up">
                
                {/* 1. MODEL HEADER */}
                <div className="p-6 border-b border-slate-100 flex justify-between items-start">
                  <div className="space-y-1.5">
                    <h3 className="text-md font-black text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
                      <span>⚡ Tạo từ vựng với AI</span>
                    </h3>
                    
                    {/* Badges Row (Matches Image 4/5) */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[9px] font-black px-2 py-0.5 bg-slate-100 border border-slate-200 rounded-full text-slate-500 uppercase">
                        Thường
                      </span>
                      <span className="text-[9px] font-black px-2 py-0.5 bg-emerald-50 border border-emerald-100 rounded-full text-emerald-700">
                        ⚡ CÒN 10/10 LƯỢT HÔM NAY
                      </span>
                      <span className="text-[9px] font-black px-2 py-0.5 bg-sky-50 border border-sky-100 rounded-full text-sky-700">
                        ĐÃ DÙNG 0
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setIsAiModalOpen(false);
                      setParsedDrafts([]);
                      setSelectedDraftIndices([]);
                    }}
                    className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Ex
                  </button>
                </div>

                {/* 2. INNER NAVIGATION TABS (Image 4/5) */}
                <div className="px-6 bg-slate-50 border-b border-slate-100 flex items-center gap-2 overflow-x-auto py-2">
                  <button
                    onClick={() => {
                      setAiTab("topic");
                      setParsedDrafts([]);
                      setUploadError("");
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition flex items-center gap-1.5 ${
                      aiTab === "topic" ? "bg-white text-indigo-600 shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span>⌨</span> Nhập chủ đề / Văn bản
                  </button>

                  <button
                    onClick={() => {
                      setAiTab("image");
                      setParsedDrafts([]);
                      setUploadError("");
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition flex items-center gap-1.5 ${
                      aiTab === "image" ? "bg-white text-indigo-600 shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span>📷</span> Trích xuất từ Ảnh
                    <span className="bg-amber-400 text-slate-900 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase ml-1 animate-pulse">
                      Beta
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setAiTab("lookup");
                      setParsedDrafts([]);
                      setUploadError("");
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition flex items-center gap-1.5 ${
                      aiTab === "lookup" ? "bg-white text-indigo-600 shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span>🔍</span> Tra cứu từ điển
                  </button>
                </div>

                {/* 3. TABS CONTAINER CORE CONTENT BODY */}
                <div className="p-6 flex-1 overflow-y-auto space-y-4">
                  {/* TAB 1: NHẬP CHỦ ĐỀ HOẶC ĐOẠN VĂN (Image 4) */}
                  {aiTab === "topic" && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <textarea
                          value={topicInput}
                          onChange={(e) => setTopicInput(e.target.value.slice(0, 1000))}
                          className="w-full min-h-[140px] px-4 py-3 text-xs border border-slate-200 focus:outline-none focus:border-indigo-500 bg-white leading-relaxed font-semibold text-slate-850 rounded-2xl"
                          placeholder="Nhập tên chủ đề (VD: animals, technology, IELTS level C1) hoặc dán một đoạn văn tiếng Anh để AI tự động phát hiện, trích lọc những từ khóa đắt giá..."
                        />
                        <div className="flex justify-between items-center text-[10px] text-slate-400 font-extrabold select-none">
                          <span>💡 Thêm không quá 50 từ một lần để AI trả lời chính xác nhất.</span>
                          <span>{topicInput.length}/1000</span>
                        </div>
                      </div>

                      <button
                        onClick={handleGenerateFromTopic}
                        disabled={isTopicLoading || !topicInput.trim()}
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer"
                      >
                        {isTopicLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>AI đang phân tách ngữ nghĩa học & biên soạn...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-amber-200 fill-amber-200" />
                            <span>⚡ Tạo từ vựng với AI ngay</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* TAB 2: TRÍCH XUẤT TỪ FILE ĐA PHƯƠNG THỨC / ẢNH CHỤP SÁCH */}
                  {aiTab === "image" && (
                    <div className="space-y-4">
                      <p className="text-[11px] text-slate-500 font-semibold leading-relaxed">
                        Hỗ trợ tải lên ảnh chụp bài học trong sách, ghi chú, hoặc tài liệu PDF học tập. Trợ lý Gemini OCR sẽ quét đa phương thức và lập danh biểu từ vựng song mã.
                      </p>

                      <div className="border-2 border-dashed border-slate-250 hover:border-indigo-400 bg-slate-50/20 p-8 rounded-2xl text-center space-y-3 transition cursor-pointer relative">
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={handleFileDropOrSelect}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="w-12 h-12 bg-sky-50 text-indigo-600 border border-sky-100 rounded-full flex items-center justify-center mx-auto text-xl">
                          ☁
                        </div>
                        <div className="text-xs font-black text-slate-700">Kéo thả ảnh hoặc Nhấp để chọn file từ máy điện thoại/PC</div>
                        <div className="text-[10px] text-slate-400 font-bold">PNG, JPEG, WEBP hoặc PDF (tối đa 10MB)</div>
                      </div>

                      {isParsingFiles && (
                        <div className="text-center py-4 bg-indigo-50/25 border border-indigo-100/50 rounded-2xl animate-pulse space-y-2">
                          <div className="inline-block w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                          <p className="text-[10px] text-indigo-700 font-black">
                            Đang kết hợp OCR & phân tích từ vựng tài liệu... Hành trình thần tốc đang triển khai!
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: TRA CỨU ĐIỆN TỬ CỔ ĐIỂN */}
                  {aiTab === "lookup" && (
                    <div className="space-y-4">
                      <p className="text-[11px] text-slate-500 font-semibold">
                        Gõ một từ vựng độc lập bạn muốn lưu, AI sẽ tra cứu từ điển và liên kết hình ảnh minh họa.
                      </p>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={singleWordInput}
                          onChange={(e) => setSingleWordInput(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleLookupSingleWord(); }}
                          className="flex-1 px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-bold"
                          placeholder="Ví dụ: sustainable, resilience, 创造..."
                        />
                        <button
                          onClick={handleLookupSingleWord}
                          disabled={isSingleLoading || !singleWordInput.trim()}
                          className={`px-4 py-2 ${bgPrimaryClass} text-white font-black text-xs rounded-xl disabled:bg-slate-300 transition cursor-pointer flex items-center gap-1`}
                        >
                          {isSingleLoading ? "..." : "Tra từ"}
                        </button>
                      </div>

                      {singleResult && (
                        <div className="bg-slate-50 border-2 border-indigo-100 p-4 rounded-2xl space-y-3 animate-scale-up">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-sm font-black text-slate-900 font-mono">{singleWordInput}</h4>
                              <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold font-mono mt-0.5 inline-block">
                                {singleResult.pinyin} • {singleResult.word_type} • {singleResult.level}
                              </span>
                            </div>
                            <span className="text-[10px] bg-indigo-100 text-indigo-800 font-black px-2 py-0.5 rounded-full">Dự thảo AI</span>
                          </div>

                          <div className="space-y-1.5 text-xs text-slate-850 font-semibold">
                            <p className="font-extrabold text-slate-950">💡 Định nghĩa: {singleResult.meaning}</p>
                            <div className="p-3 bg-white border border-slate-150 rounded-xl text-[11px] leading-relaxed italic text-slate-650">
                              "{singleResult.example}"
                              <span className="text-emerald-700 not-italic block mt-0.5 font-semibold">➔ {singleResult.exampleMeaning}</span>
                            </div>
                          </div>

                          {singleResult.imageUrl && (
                            <div className="h-32 rounded-xl overflow-hidden border border-slate-200 relative bg-slate-200">
                              <img
                                src={singleResult.imageUrl}
                                referrerPolicy="no-referrer"
                                alt="Visual Preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <button
                            onClick={handleSaveSingleWord}
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition cursor-pointer"
                          >
                            ✓ Đồng ý & Lưu lập tức (+15 XP)
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* DISPLAY GENERAL PARSED DRAFT RESULT TABLE (For Tab 1 & Tab 2) */}
                  {parsedDrafts.length > 0 && (
                    <div className="pt-4 border-t border-slate-150 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-black text-slate-900 uppercase">
                          📋 Danh sách từ khóa quét được ({parsedDrafts.length} từ)
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedDraftIndices(
                                selectedDraftIndices.length === parsedDrafts.length ? [] : parsedDrafts.map((_, i) => i)
                              );
                            }}
                            className="text-[10px] text-indigo-600 font-extrabold hover:underline"
                          >
                            Chọn tất cả
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            onClick={() => setParsedDrafts([])}
                            className="text-[10px] text-rose-600 font-extrabold hover:underline"
                          >
                            Xóa kết quả
                          </button>
                        </div>
                      </div>

                      <div className="max-h-52 overflow-y-auto space-y-2 pr-1.5 border border-slate-150 p-3 rounded-2xl bg-slate-50/50">
                        {parsedDrafts.map((item, idx) => {
                          const isChecked = selectedDraftIndices.includes(idx);
                          return (
                            <div key={idx} className="flex gap-2 items-start bg-white p-3 rounded-xl border border-slate-150 shadow-3xs">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  if (isChecked) {
                                    setSelectedDraftIndices(prev => prev.filter(i => i !== idx));
                                  } else {
                                    setSelectedDraftIndices(prev => [...prev, idx]);
                                  }
                                }}
                                className="mt-1 cursor-pointer accent-indigo-600"
                              />
                              <div className="flex-1 text-xs">
                                <span className="font-extrabold text-slate-950 font-mono text-[12px]">{item.word}</span>
                                <span className="text-[10px] text-slate-400 font-mono ml-2">({item.pinyin} • {item.word_type})</span>
                                <p className="text-[11px] text-slate-700 font-medium mt-0.5">👉 {item.meaning}</p>
                                <div className="text-[9px] text-slate-400 italic mt-0.5">
                                  Ví dụ: {item.example}
                                  <span className="text-emerald-700 block not-italic mt-0.5 font-bold">➔ {item.exampleMeaning}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        onClick={() => {
                          handleBulkImportDrafts();
                          setIsAiModalOpen(false);
                        }}
                        disabled={selectedDraftIndices.length === 0}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white font-extrabold rounded-xl text-xs transition shadow-sm cursor-pointer"
                      >
                        ✓ Đồng ý nhập {selectedDraftIndices.length} từ đã chọn (+{selectedDraftIndices.length * 15} XP)
                      </button>
                    </div>
                  )}

                  {uploadError && (
                    <p className="text-[11px] text-rose-600 font-bold bg-rose-50 border border-rose-150 p-2.5 rounded-xl">
                      ⚠️ {uploadError}
                    </p>
                  )}
                </div>

                {/* 4. MODAL FOOTER */}
                <div className="p-4 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => {
                      setIsAiModalOpen(false);
                      setParsedDrafts([]);
                      setSelectedDraftIndices([]);
                    }}
                    className="px-4 py-2 hover:bg-slate-100 text-slate-500 rounded-xl text-xs font-black transition cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* MODAL Popup B: "THÊM NHIỀU TỪ" (MANUAL FORM INPUT / QUICK PLACEMENTS) */}
          {/* ========================================================================= */}
          {isBulkModalOpen && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
              <div className="bg-white border-2 border-slate-900 text-left rounded-3xl w-full max-w-xl shadow-2xl relative flex flex-col max-h-[90vh] animate-scale-up">
                
                {/* HEADER */}
                <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="text-md font-black text-slate-900 flex items-center gap-1.5">
                    <Plus className="w-5 h-5 text-emerald-600 font-bold" />
                    <span>Thêm từ vựng thủ công</span>
                  </h3>
                  <button
                    onClick={() => setIsBulkModalOpen(false)}
                    className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Ex
                  </button>
                </div>

                {/* MAIN FORM */}
                <form onSubmit={handleManualSave} className="p-6 flex-1 overflow-y-auto space-y-4 text-xs font-semibold">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Word field */}
                    <div className="space-y-1">
                      <label className="text-slate-650 font-black">Từ vựng gốc *</label>
                      <input
                        type="text"
                        required
                        value={manualWord}
                        onChange={(e) => setManualWord(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-bold"
                        placeholder="Ví dụ: innovation, 创设..."
                      />
                    </div>

                    {/* Viet definition */}
                    <div className="space-y-1">
                      <label className="text-slate-650 font-black">Định nghĩa tiếng Việt *</label>
                      <input
                        type="text"
                        required
                        value={manualMeaning}
                        onChange={(e) => setManualMeaning(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-bold"
                        placeholder="Nghĩa vắn tắt..."
                      />
                    </div>

                    {/* Phonetic */}
                    <div className="space-y-1">
                      <label className="text-slate-650 font-black">Phiên âm / Pinyin (Không bắt buộc)</label>
                      <input
                        type="text"
                        value={manualPinyin}
                        onChange={(e) => setManualPinyin(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-mono text-[11px]"
                        placeholder="Pinyin hoặc IPA..."
                      />
                    </div>

                    {/* Word type dropdown */}
                    <div className="space-y-1">
                      <label className="text-slate-650 font-black">Từ loại</label>
                      <select
                        value={manualWordType}
                        onChange={(e) => setManualWordType(e.target.value)}
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:bg-white bg-slate-50/20 cursor-pointer"
                      >
                        <option value="Danh từ">Noun (Danh từ)</option>
                        <option value="Động từ">Verb (Động từ)</option>
                        <option value="Tính từ">Adjective (Tính từ)</option>
                        <option value="Trạng từ">Adverb (Trạng từ)</option>
                        <option value="Cụm từ">Phrase (Cụm từ)</option>
                        <option value="Giới từ">Preposition (Giới từ)</option>
                      </select>
                    </div>

                    {/* Level difficulty */}
                    <div className="space-y-1">
                      <label className="text-slate-650 font-black">Cấp độ (CEFR / HSK / Cấp học)</label>
                      <input
                        type="text"
                        value={manualLevel}
                        onChange={(e) => setManualLevel(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-bold"
                        placeholder="Ví dụ: B2, C1, HSK4..."
                      />
                    </div>
                  </div>

                  {/* Context sentence */}
                  <div className="space-y-1.5 pt-2">
                    <div className="space-y-1">
                      <label className="text-slate-650 font-black">Ví dụ minh họa mẫu bằng tiếng nước ngoài</label>
                      <input
                        type="text"
                        value={manualExample}
                        onChange={(e) => setManualExample(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 leading-relaxed font-semibold"
                        placeholder="Viết ví dụ ngữ cảnh có chứa từ..."
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-650 font-black">Nghĩa dịch tiếng Việt câu ví dụ</label>
                      <input
                        type="text"
                        value={manualExampleMeaning}
                        onChange={(e) => setManualExampleMeaning(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 leading-relaxed font-semibold"
                        placeholder="Dịch nghĩa Việt của câu ví dụ trên..."
                      />
                    </div>
                  </div>

                  {/* Submit Button Row */}
                  <div className="pt-4 border-t border-slate-100 flex justify-end gap-2 items-center">
                    <button
                      type="button"
                      onClick={() => setIsBulkModalOpen(false)}
                      className="px-4 py-2 hover:bg-slate-100 text-slate-500 rounded-xl text-xs font-black transition cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs shadow-sm transition cursor-pointer"
                    >
                      ✓ Xác nhận lưu từ (+15 XP)
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW C: PROFESSIONAL PRACTICE GAME SECTIONS                               */}
      {/* ========================================================================= */}
      {viewState === "practice" && (
        <div className="space-y-6">
          
          {/* MENU SELECTOR FOR GAMES MODE */}
          {activeGame === "select" && (
            <div className="space-y-6 animate-scale-up">
              <div>
                <h3 className="text-sm font-black text-slate-850 tracking-tight flex items-center gap-1 font-mono">
                  <Flame className="w-5 h-5 text-orange-500 fill-orange-100" />
                  CHỌN KHÔNG GIAN ĐẤU LUYỆN TẬP TỪ VỰNG CHUYÊN NGHIỆP
                </h3>
                <p className="text-[10px] text-slate-450 font-semibold">Tích lũy thuật ngữ và kích nổ trí nhớ song mã qua các đấu trường mini-game tự chuẩn hóa.</p>
              </div>

              {/* Grid of study modes game cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                
                {/* GAME MODE 1: FLASHCARDS (Allan spec) */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs flex flex-col justify-between hover:shadow hover:border-indigo-400 transition">
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-150 flex items-center justify-center text-xs font-black">🎴</div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight">Flashcard Học thuật</h4>
                    <p className="text-[11px] text-slate-550 leading-relaxed font-semibold">Lật lướt thẻ từ vựng 3D, kích nổ visualKeywords và phân bổ biểu chấm dễ/khó.</p>
                  </div>
                  <div className="pt-4.5">
                    <button
                      onClick={() => setActiveGame("flashcard")}
                      className={`w-full py-1.5 ${bgPrimaryClass} text-white font-black text-xs rounded-xl transition cursor-pointer hover:shadow flex items-center justify-center gap-1`}
                    >
                      <Play className="w-3 h-3 fill-white" /> Luyện ngay (+5 XP)
                    </button>
                  </div>
                </div>

                {/* GAME MODE 2: MCQ QUIZ TRANSLATE */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs flex flex-col justify-between hover:shadow hover:border-orange-400 transition">
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-full bg-orange-50 border border-orange-150 flex items-center justify-center text-xs font-black">🎯</div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight">Trắc Nghiệm Nghĩa</h4>
                    <p className="text-[11px] text-slate-550 leading-relaxed font-semibold">Đánh giá nhanh khả năng đối chiếu Anh - Việt dưới dạng câu hỏi trắc nghiệm khách quan.</p>
                  </div>
                  <div className="pt-4.5">
                    <button
                      onClick={initMcqGame}
                      className="w-full py-1.5 bg-orange-500 hover:bg-orange-600 text-white font-black text-xs rounded-xl transition cursor-pointer hover:shadow flex items-center justify-center gap-1"
                    >
                      <Play className="w-3 h-3 fill-white" /> Đấu MCQ (+15 XP)
                    </button>
                  </div>
                </div>

                {/* GAME MODE 3: MATCH MATCH CARD GAME */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs flex flex-col justify-between hover:shadow hover:border-emerald-400 transition">
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-150 flex items-center justify-center text-xs font-black">🧩</div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight">Ghép Đôi Trí Tuệ</h4>
                    <p className="text-[11px] text-slate-550 leading-relaxed font-semibold">Nối nhanh thuật ngữ với định nghĩa tương thích. Thử sai với độ trễ tối thiểu dạng Quizlet.</p>
                  </div>
                  <div className="pt-4.5">
                    <button
                      onClick={initMatchingGame}
                      className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl transition cursor-pointer hover:shadow flex items-center justify-center gap-1"
                    >
                      <Play className="w-3 h-3 fill-white" /> Xếp cặp (+15 XP)
                    </button>
                  </div>
                </div>

                {/* GAME MODE 4: WRITING SPELLING SPELL */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs flex flex-col justify-between hover:shadow hover:border-rose-400 transition">
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-full bg-rose-50 border border-rose-150 flex items-center justify-center text-xs font-black">⌨️</div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight">Luyện Gõ Chính Tả</h4>
                    <p className="text-[11px] text-slate-550 leading-relaxed font-semibold">Nhìn nghĩa dịch và gõ lại thuật ngữ chính xác trong thời gian thực, rèn trí nhớ phát âm.</p>
                  </div>
                  <div className="pt-4.5">
                    <button
                      onClick={initSpellingGame}
                      className="w-full py-1.5 bg-rose-500 hover:bg-rose-600 text-white font-black text-xs rounded-xl transition cursor-pointer hover:shadow flex items-center justify-center gap-1"
                    >
                      <Play className="w-3 h-3 fill-white" /> Luyện gõ (+20 XP)
                    </button>
                  </div>
                </div>

              </div>

              {/* SRS Section Spaced Repetition explanation card */}
              <div className="p-5 rounded-3xl border border-sky-100 bg-sky-50/10 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-2xs">
                <div className="space-y-1.5 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-1 text-[11px] font-black text-indigo-700 uppercase font-mono">
                    <span>🔄 Hệ thống lặp lại khoảng cách (SRS Spaced-Repetition)</span>
                  </div>
                  <h4 className="text-xs font-black text-slate-800">Tự động hóa bốc xếp từ vựng sắp quên để ôn luyện bồi dưỡng!</h4>
                  <p className="text-[10px] text-slate-500 leading-relaxed font-semibold max-w-xl">Thuật toán phân tích biểu chấm trạng thái quên của bạn (đỏ, vàng, xanh) để tự ghép luồng đưa vào Flashcard để bạn bồi hồi củng cố liên tục.</p>
                </div>

                <button
                  onClick={() => setActiveGame("flashcard")}
                  className={`px-5 py-2.5 ${bgPrimaryClass} text-white font-black text-xs rounded-xl shadow cursor-pointer whitespace-nowrap`}
                >
                  Khởi chạy SRS
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* GAME SUB-VIEWS COMPONENT                                                   */}
          {/* ========================================================================= */}

          {/* GAME 1: FLASHCARD EMBEDDED TAB */}
          {activeGame === "flashcard" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setActiveGame("select")} 
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-250 rounded-xl text-[10px] font-extrabold text-slate-700 cursor-pointer"
                >
                  ◀ Chọn Game khác
                </button>
                <span className="text-xs font-black uppercase text-slate-400 tracking-wider">Học phần Flashcard song mã Spaced Repetition</span>
              </div>

              <div className="bg-white border border-slate-200/85 p-5 rounded-3xl shadow-sm">
                <FlashcardTab
                  userId={userId}
                  targetLang={targetLang}
                  savedWords={savedWords}
                  onAddExp={onAddExp}
                  onRefreshWords={onRefreshWords}
                />
              </div>
            </div>
          )}

          {/* GAME 2: ACADEMIC MCQ QUIZ */}
          {activeGame === "mcq" && (
            <div className="max-w-xl mx-auto space-y-5 animate-scale-up">
              <div className="flex justify-between items-center text-xs">
                <button 
                  onClick={() => setActiveGame("select")} 
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold border border-slate-250 cursor-pointer"
                >
                  ◀ Thoát
                </button>
                <span className="font-extrabold text-slate-500">Trắc nghiệm: Câu hỏi {mcqIndex + 1} / {mcqList.length}</span>
              </div>

              {mcqList.length > 0 && mcqIndex < mcqList.length ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
                  <div className="text-center space-y-2">
                    <span className="p-1 px-2.5 bg-indigo-50 text-indigo-700 text-[10px] rounded-lg font-black font-mono">
                      CHỌN NGHĨA DỊCH TIẾNG VIỆT CHUẨN XÁC
                    </span>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight font-display py-2 border-b border-slate-100">
                      {mcqList[mcqIndex].word}
                    </h1>
                    <p className="text-sm font-semibold text-indigo-600 font-mono tracking-wide">{mcqList[mcqIndex].pinyin}</p>
                    
                    {mcqList[mcqIndex].example && (
                      <div className="p-3 bg-slate-50/80 border border-slate-150 rounded-2xl text-[11px] leading-relaxed text-slate-500 italic max-w-sm mx-auto">
                        "{mcqList[mcqIndex].example}"
                      </div>
                    )}
                  </div>

                  {/* Multimodal visual illustration helper optionally on center */}
                  {mcqList[mcqIndex].imageUrl && (
                    <div className="h-40 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center max-w-sm mx-auto">
                      <img 
                        src={mcqList[mcqIndex].imageUrl} 
                        referrerPolicy="no-referrer"
                        alt="MCQ helper visual hints" 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                  )}

                  {/* 4 options buttons */}
                  <div className="grid grid-cols-1 gap-3 pt-3">
                    {mcqList[mcqIndex].options.map((opt: string, optIdx: number) => {
                      let btnStyle = "bg-white border-slate-200 text-slate-800 hover:bg-slate-50/50";
                      
                      if (mcqAnswered) {
                        if (optIdx === mcqList[mcqIndex].correctIndex) {
                          btnStyle = "bg-emerald-50 border-emerald-400 text-emerald-800 shadow-3xs";
                        } else if (optIdx === mcqSelectedOpt) {
                          btnStyle = "bg-rose-50 border-rose-400 text-rose-800";
                        } else {
                          btnStyle = "bg-white border-slate-100 text-slate-300 opacity-60";
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          disabled={mcqAnswered}
                          onClick={() => handleSelectMcqOption(optIdx)}
                          className={`w-full text-left p-3.5 rounded-2xl border text-xs font-bold transition flex items-center justify-between cursor-pointer ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {mcqAnswered && optIdx === mcqList[mcqIndex].correctIndex && (
                            <span className="text-emerald-600 font-extrabold text-sm font-mono">✓ Đúng</span>
                          )}
                          {mcqAnswered && optIdx === mcqSelectedOpt && optIdx !== mcqList[mcqIndex].correctIndex && (
                            <span className="text-rose-600 font-extrabold text-sm font-mono">✗ Sai</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {mcqAnswered && (
                    <div className="pt-3 border-t border-slate-100 flex justify-between items-center animate-fade-in">
                      <p className="text-[11px] text-slate-400 font-semibold font-mono">⚡ Nhấn Tiếp tục để sang từ vựng tiếp theo</p>
                      <button
                        onClick={handleNextMcq}
                        className={`px-4 py-2 ${bgPrimaryClass} text-white font-black text-xs rounded-xl cursor-pointer shadow-sm`}
                      >
                        {mcqIndex < mcqList.length - 1 ? "Tiếp tục ➜" : "Xem điểm & Hoàn thành 🏁"}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 bg-white rounded-3xl border border-slate-200">
                  <span className="text-3xl block">🏁</span>
                  <h4 className="text-sm font-extrabold text-slate-800 mt-2 block">Cung cấp hoàn hảo!</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto font-semibold">Bạn đã hoàn thành lượt trắc nghiệm học thuật. Điểm số: <strong className="text-indigo-650">{mcqScore} / {mcqList.length}</strong> chính xác!</p>
                  <button 
                    onClick={() => setActiveGame("select")} 
                    className={`mt-4 px-4 py-2 ${bgPrimaryClass} text-white font-black text-xs rounded-xl cursor-pointer`}
                  >
                    Về đấu trường ôn tập
                  </button>
                </div>
              )}
            </div>
          )}

          {/* GAME 3: MATCHING PAIRS TRÍ TUỆ */}
          {activeGame === "matching" && (
            <div className="max-w-2xl mx-auto space-y-5 animate-scale-up">
              <div className="flex justify-between items-center text-xs">
                <button 
                  onClick={() => setActiveGame("select")} 
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-205 rounded-xl font-bold border border-slate-250 cursor-pointer"
                >
                  ◀ Thoát
                </button>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-500">Khớp thành công: <strong className="text-indigo-650 font-mono">{matchSuccessCount} / {matchLeft.length} cặp</strong></span>
                </div>
              </div>

              {matchSuccessCount < matchLeft.length ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
                  <div className="text-center space-y-1">
                    <span className="p-1 px-2 bg-emerald-50 text-emerald-800 text-[10px] rounded-lg font-black font-mono">MATCHING CARDS WRAPPERS</span>
                    <h3 className="text-sm font-black text-slate-800 leading-snug">Ráp cặp nhanh Từ vựng và Nghĩa dịch Việt</h3>
                    <p className="text-[10px] text-slate-450 font-semibold leading-relaxed">Chọn một thẻ từ vựng ở cột trái và một thẻ định nghĩa ở cột phải tương khớp để hóa học song mã tan biến ăn điểm!</p>
                  </div>

                  <div className="grid grid-cols-2 gap-6 pt-3">
                    {/* Column Left: Words */}
                    <div className="space-y-3">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 block pb-1 border-b border-slate-100 font-mono text-center">Cột Từ Vựng</span>
                      {matchLeft.map((item) => {
                        const isMatched = matchedIds.includes(item.id);
                        const isSelected = selectedWordId === item.id;
                        
                        let cardStyle = "bg-white border-slate-200 text-slate-800 hover:bg-slate-50/50 cursor-pointer";
                        if (isMatched) cardStyle = "bg-slate-50 border-slate-100 text-slate-350 line-through cursor-not-allowed opacity-50";
                        else if (isSelected) cardStyle = "bg-indigo-50 border-indigo-500 text-indigo-900 shadow-sm";

                        return (
                          <button
                            key={item.text}
                            disabled={isMatched}
                            onClick={() => handleSelectLeftWord(item.id)}
                            className={`w-full p-3 rounded-2xl border text-center text-xs font-black transition ${cardStyle}`}
                          >
                            <span>{item.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Column Right: Meanings */}
                    <div className="space-y-3">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 block pb-1 border-b border-slate-100 font-mono text-center">Cột Nghĩa Dịch</span>
                      {matchRight.map((item) => {
                        const isMatched = matchedIds.includes(item.id);
                        const isSelected = selectedDefId === item.id;

                        let cardStyle = "bg-white border-slate-200 text-slate-800 hover:bg-slate-50/50 cursor-pointer";
                        if (isMatched) cardStyle = "bg-slate-50 border-slate-100 text-slate-350 line-through cursor-not-allowed opacity-50 text-ellipsis overflow-hidden";
                        else if (isSelected) cardStyle = "bg-amber-50 border-amber-500 text-amber-900 shadow-sm";

                        return (
                          <button
                            key={item.text}
                            disabled={isMatched}
                            onClick={() => handleSelectRightDef(item.id)}
                            className={`w-full p-3 rounded-2xl border text-center text-[11px] font-semibold leading-snug transition ${cardStyle}`}
                          >
                            <span>{item.text}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 bg-white rounded-3xl border border-slate-200 animate-scale-up space-y-2">
                  <span className="text-4xl block">🏆</span>
                  <h4 className="text-sm font-extrabold text-slate-800 mt-2 block">Tuyệt đỉnh giao hữu!</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto font-semibold">Tất cả {matchLeft.length} cặp từ vựng đã được bạn kết đôi chính xác không chút sai lệch!</p>
                  <button 
                    onClick={() => setActiveGame("select")} 
                    className={`mt-4 px-4 py-2 ${bgPrimaryClass} text-white font-black text-xs rounded-xl cursor-pointer`}
                  >
                    Trở về Đấu trường Game
                  </button>
                </div>
              )}
            </div>
          )}

          {/* GAME 4: WRITING SPELLING QUIZ */}
          {activeGame === "spelling" && (
            <div className="max-w-xl mx-auto space-y-5 animate-scale-up">
              <div className="flex justify-between items-center text-xs">
                <button 
                  onClick={() => setActiveGame("select")} 
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold border border-slate-250 cursor-pointer"
                >
                  ◀ Thoát
                </button>
                <span className="font-extrabold text-slate-500">Luyện Gõ: Từ {spellingIndex + 1} / {spellingList.length}</span>
              </div>

              {spellingList.length > 0 && spellingIndex < spellingList.length ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
                  <div className="text-center space-y-2">
                    <span className="p-1 px-2.5 bg-rose-50 text-rose-700 text-[10px] rounded-lg font-black font-mono">
                      NHÌN NGHĨA DỊCH VÀ KHAI THÔNG PHÁT ÂM ĐỂ GÕ TỪ
                    </span>

                    <div className="py-4 space-y-1.5">
                      <p className="text-[11px] text-slate-400 font-mono uppercase tracking-wider">Mô tả nghĩa định vị:</p>
                      <h2 className="text-lg font-extrabold text-slate-900 leading-relaxed px-4">
                        {spellingList[spellingIndex].meaning}
                      </h2>
                    </div>

                    <div className="p-3.5 bg-slate-50 border border-slate-150 rounded-2xl text-[11px] text-slate-500 text-left space-y-1 mt-2">
                      <div className="font-bold flex items-center justify-between">
                        <span>💡 Ví dụ gợi ý:</span>
                        <button 
                          onClick={() => speakWord(spellingList[spellingIndex].word)}
                          className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded flex items-center gap-1 font-mono text-[9px] hover:bg-slate-250"
                        >
                          <Volume2 className="w-2.5 h-2.5" /> Phát âm
                        </button>
                      </div>
                      <p className="italic font-semibold">"{spellingList[spellingIndex].example}"</p>
                      <p className="text-indigo-850 font-bold">➔ {spellingList[spellingIndex].example_meaning}</p>
                    </div>
                  </div>

                  {/* Input field spelling submission */}
                  <div className="space-y-3 pt-2">
                    <div className="flex gap-2.5">
                      <input
                        type="text"
                        disabled={spellingSubmitted}
                        value={spellingInput}
                        onChange={(e) => setSpellingInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") handleSubmitSpelling(); }}
                        className="flex-1 px-4 py-2.5 text-xs border border-slate-205 rounded-xl font-bold font-mono focus:outline-none focus:border-rose-500 bg-slate-50/20 text-slate-800"
                        placeholder="Gõ từ nước ngoài chuẩn xác tại đây..."
                        autoFocus
                      />
                      <button
                        onClick={handleSubmitSpelling}
                        disabled={spellingSubmitted || !spellingInput.trim()}
                        className="px-4 py-2.5 bg-rose-500 hover:bg-rose-600 disabled:bg-slate-300 text-white font-black text-xs rounded-xl cursor-pointer"
                      >
                        Kiểm tra
                      </button>
                    </div>

                    {spellingSubmitted && (
                      <div className={`p-4 rounded-2xl border flex flex-col justify-between items-stretch gap-2.5 ${spellingCorrect ? "bg-emerald-50 border-emerald-150 text-emerald-800" : "bg-rose-50 border-rose-150 text-rose-800"}`}>
                        <div className="flex items-center justify-between text-xs font-black">
                          <span>{spellingCorrect ? "🟢 Đúng rồi! Tuyệt vời!" : "🔴 Rất tiếc, chưa chuẩn chính tả!"}</span>
                          <span className="font-mono text-[10px]">Tỉ lệ đạt: +20 XP</span>
                        </div>
                        <p className="text-xs font-semibold">
                          Từ vựng gốc chuẩn là: <strong className="font-mono text-base text-indigo-900 border-b-2 border-indigo-200 font-extrabold tracking-wide">{spellingList[spellingIndex].word}</strong> 
                          <span className="block text-[10px] text-slate-450 mt-1 font-mono">Phiên âm: {spellingList[spellingIndex].pinyin}</span>
                        </p>

                        <div className="pt-2 border-t border-slate-100 flex justify-end">
                          <button
                            onClick={handleNextSpelling}
                            className={`px-4 py-1.5 ${bgPrimaryClass} text-white font-extrablack text-xs rounded-xl cursor-pointer`}
                          >
                            {spellingIndex < spellingList.length - 1 ? "Tiếp theo ➜" : "Xem tổng kết"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 bg-white rounded-3xl border border-slate-200 animate-scale-up space-y-1">
                  <span className="text-4xl block">⌨️</span>
                  <h4 className="text-sm font-extrabold text-slate-800 mt-2 block">Luyện gõ hoàn hảo!</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto font-semibold">Gõ chính xác là chiêu thức cao cấp làm bùng nổ phản xạ viết chính tả. Điểm số: <strong className="text-indigo-650">{spellingScore} / {spellingList.length}</strong> từ gõ đúng.</p>
                  <button 
                    onClick={() => setActiveGame("select")} 
                    className={`mt-4 px-4 py-2 ${bgPrimaryClass} text-white font-black text-xs rounded-xl cursor-pointer`}
                  >
                    Về phân mục ôn tập
                  </button>
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW D: RANKING SCREEN                                                    */}
      {/* ========================================================================= */}
      {viewState === "rankings" && (
        <div className="max-w-md mx-auto space-y-5 animate-scale-up bg-white border border-slate-205 p-6 rounded-3xl shadow-sm">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 bg-lime-50 rounded-full flex items-center justify-center mx-auto border border-lime-150">
              <Trophy className="w-6 h-6 text-lime-650" />
            </div>
            <h2 className="text-sm font-black uppercase text-slate-900 font-mono tracking-tight">Bảng xếp hạng Trí Tuệ Sư Phạm</h2>
            <p className="text-[11px] text-slate-500 font-semibold leading-relaxed">Cập nhật lúc 00:00 hàng ngày, bồi đắp học viên có điểm cống hiến học hỏi cao nhất.</p>
          </div>

          {/* List of user positions mock */}
          <div className="space-y-2.5 pt-2">
            {[
              { rank: 1, name: "Nguyễn Nhật Minh (THPT Chuyên Hà Nội-Amsterdam)", xp: "4,950 XP", badge: "🥇 Thủ Khoa" },
              { rank: 2, name: "Trần Mai Anh (IELTS 8.5 Master)", xp: "4,620 XP", badge: "🥈 Bảng nhãn" },
              { rank: 3, name: "Lê Quốc Khánh (HSK 6 Chiến binh)", xp: "3,890 XP", badge: "🥉 Thám hoa" },
              { rank: 4, name: "Bạn (Học viên kỷ luật)", xp: `${masteredCount * 20 + hardCount * 10 || 120} XP`, badge: "🎯 Hạng ưu" },
              { rank: 5, name: "Phạm Hoàng Sơn (Bứt tốc 9+ THPT)", xp: "310 XP", badge: "⭐ Thăng hạng" }
            ].map((usr, i) => (
              <div key={i} className={`flex items-center justify-between p-3 rounded-2xl border transition ${usr.rank === 4 ? "bg-amber-50 border-amber-300 shadow-3xs" : "bg-slate-50/50 border-slate-150"}`}>
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${usr.rank === 1 ? "bg-yellow-400 text-white" : usr.rank === 2 ? "bg-slate-300 text-slate-700" : usr.rank === 3 ? "bg-amber-600 text-white" : "bg-slate-200 text-slate-600"}`}>
                    {usr.rank}
                  </span>
                  <div>
                    <h5 className="text-[11px] font-extrabold text-slate-900 leading-snug">{usr.name}</h5>
                    <span className="text-[9px] text-slate-400 font-mono block">{usr.badge}</span>
                  </div>
                </div>
                <span className="text-xs font-black text-slate-700 font-mono">{usr.xp}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 text-center">
            <button
              onClick={() => setViewState("dashboard")}
              className={`px-4 py-2 ${bgPrimaryClass} text-white font-black text-xs rounded-xl cursor-pointer w-full`}
            >
              Quay lại Trang Chủ để học tiếp
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
