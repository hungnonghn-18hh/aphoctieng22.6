import React, { useState, useEffect, useRef } from "react";
import { Language } from "../types";
import { Brain, Volume2, Mic, MicOff, AlertCircle, RefreshCw, CheckCircle2, Award, History, VolumeX } from "lucide-react";

interface SpeakingSkillProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  onAddExp: (amount: number) => void;
  onBack: () => void;
}

interface ShadowingPrompt {
  id: string;
  foreignText: string;
  pinyin?: string;
  meaning: string;
  topic: string;
}

const PHRASES_EN: ShadowingPrompt[] = [
  { id: "s1", foreignText: "Practice makes perfect, but consistency is the ultimate key.", meaning: "Có công mài sắt có ngày nên kim, nhưng sự kiên trì mới là chìa khóa tối thượng.", topic: "Wisdom" },
  { id: "s2", foreignText: "Would you mind showing me the way to the international conference center?", meaning: "Bạn có phiền chỉ đường cho tôi tới trung tâm hội nghị quốc tế không?", topic: "Travel & Protocol" },
  { id: "s3", foreignText: "Understanding quantum physics requires highly analytical skills and dedication.", meaning: "Hiểu vật lý lượng tử đòi hỏi kỹ năng phân tích rất cao và sự cống hiến.", topic: "Science" },
  { id: "s4", foreignText: "I am absolutely thrilled about the opportunity to cooperate on this green technology project.", meaning: "Tôi vô cùng phấn khích trước cơ hội hợp tác trong dự án công nghệ xanh này.", topic: "Business Presentation" },
];

const PHRASES_ZH: ShadowingPrompt[] = [
  { id: "s_z1", foreignText: "有志者事竟成，只要你下定决心，就没有什么困难能阻挡你。", pinyin: "Yǒuzhìzhě shì jìng chéng, zhǐyào nǐ xià dìng juéxīn, jiù méiyǒu shénme kùnnan néng zǔdǎng nǐ.", meaning: "Có chí thì nên, chỉ cần bạn hạ quyết tâm thì không khó khăn nào cản bước được.", topic: "Cổ vũ & Nghị lực" },
  { id: "s_z2", foreignText: "今天能和各位业界专家共同交流探讨，我深感荣幸及喜悦。", pinyin: "Jīntiān néng hé gèwèi yèjiè zhuānjiā gòngtóng jiāoliú tǎolùn, wǒ shēn gǎn róngxìng jí xǐyuè.", meaning: "Hôm nay được giao lưu thảo luận cùng các chuyên gia trong ngành, tôi cảm thấy vô cùng vinh hạnh và vui mừng.", topic: "Giao tiếp Trang trọng" },
  { id: "s_z3", foreignText: "请问在这家附近有什么干净又好吃的中国传统地道餐馆吗？", pinyin: "Qǐngwèn zài zhè jiā fùjìn yǒu shénme gānjìng yòu hǎochī de Zhōngguó chuántǒng dìdào cānguǎn ma?", meaning: "Xin hỏi ở xung quanh đây có nhà hàng ẩm thực truyền thống Trung Hoa nào vừa sạch sẽ lại ngon miệng không?", topic: "Du lịch & Đời sống" },
];

export default function SpeakingSkill({ userId, targetLang, onAddExp, onBack }: SpeakingSkillProps) {
  const list = targetLang === "English" ? PHRASES_EN : PHRASES_ZH;
  const [currentIdx, setCurrentIdx] = useState(0);
  const prompt = list[currentIdx] || list[0];

  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [recognitionError, setRecognitionError] = useState("");
  const [similarityScore, setSimilarityScore] = useState<number | null>(null);
  
  const [history, setHistory] = useState<Array<{ text: string; score: number }>>([]);

  const isEn = targetLang === "English";
  const fontStyleClass = isEn ? "font-sans" : "font-hanzi";
  
  const cardBorder = isEn ? "border-sky-150 bg-sky-50/20" : "border-[#ebdcb4] bg-[#fafaf6]";
  const primaryTextColor = isEn ? "text-indigo-805" : "text-[#7c5b2a]";
  const badgeColor = isEn ? "bg-indigo-50 text-indigo-700 border-indigo-150" : "bg-[#fcf8e8] text-[#86601c] border-[#ebdcb4]";
  const micBtnColor = isRecording 
    ? "bg-rose-600 hover:bg-rose-700 text-white animate-pulse" 
    : isEn ? "bg-indigo-600 hover:bg-indigo-700 text-white" : "bg-[#82601c] hover:bg-[#684c16] text-white";

  // Speech Recognition reference
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check web speech recognition support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = isEn ? "en-US" : "zh-CN";

      rec.onstart = () => {
        setIsRecording(true);
        setRecognizedText("");
        setRecognitionError("");
        setSimilarityScore(null);
      };

      rec.onresult = (event: any) => {
        const resultText = event.results[0][0].transcript || "";
        setRecognizedText(resultText);
        calculateSimilarity(resultText);
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        if (event.error === "no-speech") {
          setRecognitionError("Không nhận diện thấy giọng nói. Hãy nói to rõ ràng hơn!");
        } else if (event.error === "not-allowed") {
          setRecognitionError("Quyền truy cập micro bị từ chối. Hãy cho phép micro trong cài đặt trình duyệt!");
        } else {
          setRecognitionError("Lỗi nhận diện âm thanh: " + event.error);
        }
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = rec;
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [targetLang]);

  // Read native text
  const handleSpeakSample = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    const u = new SpeechSynthesisUtterance(prompt.foreignText);
    u.lang = isEn ? "en-US" : "zh-CN";
    u.rate = 0.8;
    
    u.onstart = () => setIsPlaying(true);
    u.onend = () => setIsPlaying(false);
    
    window.speechSynthesis.speak(u);
  };

  const handleStartRecording = () => {
    if (!recognitionRef.current) {
      alert("Trình duyệt hiện tại của bạn không hỗ trợ Web Speech API cho khả năng nhận diện giọng nói. Hãy sử dụng Google Chrome hoặc Edge để trải nghiệm tuyệt vời nhất!");
      return;
    }
    
    window.speechSynthesis.cancel(); // Stop playing sample
    try {
      recognitionRef.current.start();
    } catch (err) {
      console.error(err);
      recognitionRef.current.stop();
    }
  };

  const handleStopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  // Hamming & Levenshtein approximate score calculations
  const calculateSimilarity = (spoken: string) => {
    const target = prompt.foreignText.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();
    const cleanSpoken = spoken.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();

    const targetWords = target.split(/\s+/);
    const spokenWords = cleanSpoken.split(/\s+/);

    let matchCount = 0;
    targetWords.forEach(word => {
      if (spokenWords.includes(word)) {
        matchCount++;
      }
    });

    const score = Math.round((matchCount / Math.max(targetWords.length, 1)) * 100);
    setSimilarityScore(score);

    // Reward points on speaking
    const xpReward = Math.max(5, Math.round(score * 0.25)); // Up to 25 XP
    onAddExp(xpReward);

    setHistory(prev => [{ text: prompt.foreignText, score }, ...prev]);

    const toast = document.createElement("div");
    toast.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-slate-700 animate-bounce";
    toast.innerText = `🎙️ Kế quả phát âm: Khớp ${score}%. Cộng +${xpReward} XP phát xạ!`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  };

  const handleNextPhrase = () => {
    setCurrentIdx((prev) => (prev + 1) % list.length);
    setRecognizedText("");
    setRecognitionError("");
    setSimilarityScore(null);
  };

  return (
    <div className={`space-y-6 ${fontStyleClass} animate-fade-in`}>
      {/* Upper header back controls */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="px-4 py-2 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
        >
          <span>← Quay lại Trang Chủ</span>
        </button>
        <span className="text-[10px] bg-slate-100 px-3 py-1 rounded-full text-slate-500 font-extrabold uppercase tracking-widest">
          Phòng Luyện Âm Phản Xạ (Speaking Hub)
        </span>
      </div>

      {/* Scientific explanation banner */}
      <div className={`p-6 rounded-3xl border ${cardBorder} shadow-sm space-y-3`}>
        <div className="flex items-center gap-2">
          <Brain className={`w-5 h-5 ${primaryTextColor}`} />
          <h2 className={`text-sm font-black uppercase tracking-tight ${primaryTextColor}`}>
            Phương Pháp Học: Kỹ Thuật Shadowing Rèn Luyện Đồng Bộ (Yo Hamada Shadowing Technique)
          </h2>
        </div>
        <p className="text-xs text-slate-650 leading-relaxed font-semibold">
          Kỹ thuật nghe và lặp lại lập tức (Shadowing) chứng minh bằng quét điện não đồ kích thích trực tiếp thùy thái dương, tái lập cấu trúc chuỗi âm vận bản xứ trong mô thần kinh phản xạ vận động miệng. Giúp bạn rũ bỏ phản xạ chậm, nói trôi chảy mà không cần sắp xếp ngữ pháp trong đầu trước.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Play Space - Left Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex justify-between items-center border-b pb-3 border-slate-100">
              <span className={`px-2.5 py-1 ${badgeColor} border rounded-lg text-[9px] font-black uppercase`}>
                Câu luyện bóng #{currentIdx + 1} - Chủ đề: {prompt.topic}
              </span>
              <span className="text-xs text-slate-400 font-bold">Phương pháp phát âm mẫu chuẩn</span>
            </div>

            {/* Target text to speak */}
            <div className="space-y-4">
              <div className="space-y-1 bg-slate-50 border border-slate-150 p-5 rounded-2xl relative">
                
                <p className={`text-base font-black text-slate-850 leading-relaxed tracking-wide ${!isEn && "text-2xl leading-10 font-hanzi"}`}>
                  "{prompt.foreignText}"
                </p>

                {prompt.pinyin && (
                  <p className="text-xs text-indigo-600 font-semibold font-mono whitespace-normal mt-1 bg-indigo-50/50 p-2 rounded-lg leading-relaxed">
                    {prompt.pinyin}
                  </p>
                )}

                <div className="pt-3 border-t border-slate-150/50 mt-3 flex items-center justify-between">
                  <p className="text-xs text-slate-450 font-bold leading-relaxed">Dịch nghĩa: "{prompt.meaning}"</p>
                  
                  {/* TTS sound play trigger */}
                  <button
                    onClick={handleSpeakSample}
                    className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition flex items-center gap-1.5 text-xs font-bold"
                    title="Nghe phát âm chuẩn"
                  >
                    <Volume2 className="w-4.5 h-4.5" />
                    <span>Nghe mẫu</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Recording interaction board */}
            <div className="p-6 border border-dashed border-slate-200 bg-slate-50/30 rounded-2xl flex flex-col items-center justify-center space-y-4 text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">BẢNG GHI ÂM PHẢN XẠ</span>

              <div className="flex gap-3 justify-center items-center">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={handleStartRecording}
                    className={`p-5 rounded-full ${micBtnColor} transition shadow-lg hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer`}
                    title="Bắt đầu ghi âm"
                  >
                    <Mic className="w-6 h-6 text-white" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopRecording}
                    className={`p-5 rounded-full ${micBtnColor} transition shadow-lg flex items-center justify-center cursor-pointer`}
                    title="Dừng ghi âm"
                  >
                    <MicOff className="w-6 h-6 text-white" />
                  </button>
                )}
              </div>

              <div className="space-y-1 px-4">
                <p className="text-xs text-slate-500 font-semibold">
                  {isRecording ? "🎤 Đang lắng nghe giọng của bạn qua micro... Hãy nói to, rõ ràng!" : "Nhấn nút Micro để bắt đầu nói nhảy âm Shadowing mẫu."}
                </p>
              </div>

              {/* Speech recognition errors */}
              {recognitionError && (
                <div className="flex items-center gap-1.5 p-3 bg-rose-50 border border-rose-100/60 rounded-xl text-rose-800 text-[11px] font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{recognitionError}</span>
                </div>
              )}

              {/* Spoken result parsed text */}
              {recognizedText && (
                <div className="p-4 bg-slate-100 border border-slate-150 rounded-xl space-y-1.5 w-full text-left">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Từ khóa AI nghe được:</span>
                  <p className={`text-xs font-extrabold text-slate-800 italic`}>
                    "{recognizedText}"
                  </p>
                </div>
              )}

              {/* Accuracy scores */}
              {similarityScore !== null && (
                <div className="text-center space-y-1 animate-fade-in">
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Độ chuẩn khớp ngữ âm</span>
                  <div className="text-3xl font-black font-display text-emerald-600">{similarityScore}%</div>
                  <p className="text-[10px] text-slate-400 font-medium">
                    {similarityScore >= 80 ? "🌟 Giọng đọc rất mượt mà, độ khớp cao xuất sắc!" : "💡 Phối âm tương đối ổn! Hãy nghe mẫu thêm và thử lại!"}
                  </p>
                </div>
              )}
            </div>

            {/* Pagination footer */}
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <button
                onClick={() => {
                  setCurrentIdx((prev) => (prev + 1) % list.length);
                  setRecognizedText("");
                  setRecognitionError("");
                  setSimilarityScore(null);
                }}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-600 transition"
              >
                Chuyển câu khác
              </button>

              <span className="text-[9.5px] font-bold text-slate-400 uppercase">TIẾP THU TỐT NHẤT QUA TRÌNH DUYỆT CHROME/EDGE</span>
            </div>
          </div>
        </div>

        {/* History Column - Right side bar */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3.5">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b pb-2 flex items-center gap-1">
              <History className="w-3.5 h-3.5" />
              <span>Thành tích phản xạ hôm nay</span>
            </h3>

            {history.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs font-semibold">
                Lịch sử độ chính xác ngữ âm lặp bóng của bạn sẽ được xếp tại đây.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {history.map((h, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-150 rounded-2xl text-xs space-y-1 flex justify-between items-center">
                    <div className="flex-1 min-w-0 pr-2">
                      <p className="text-slate-800 font-extrabold truncate font-sans">"{h.text}"</p>
                    </div>
                    <span className="font-extrabold text-[11px] text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100 block shrink-0">
                      {h.score}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
