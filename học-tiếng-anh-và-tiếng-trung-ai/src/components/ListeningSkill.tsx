import React, { useState } from "react";
import { Language } from "../types";
import { Brain, Play, RotateCcw, CheckCircle2, Award, History, Volume2, HelpCircle } from "lucide-react";

interface ListeningSkillProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  onAddExp: (amount: number) => void;
  onBack: () => void;
}

interface ListeningExercise {
  id: string;
  topic: string;
  passage: string; // full sentence
  hiddenWords: string[]; // for cloze
  clozePassage: string; // with dots
  level: string;
}

const EXERCISES_EN: ListeningExercise[] = [
  { id: "l1", topic: "Digital Nomad Lifestyle", passage: "Working remotely allows people to travel while maintaining their professional careers successfully.", clozePassage: "Working _______ allows people to ______ while maintaining their professional careers successfully.", hiddenWords: ["remotely", "travel"], level: "Intermediate" },
  { id: "l2", topic: "Photosynthesis", passage: "Plants absorb sunlight carbon dioxide and water to synthesize glucose for cellular metabolism.", clozePassage: "Plants absorb ________ carbon dioxide and _____ to synthesize glucose for cellular metabolism.", hiddenWords: ["sunlight", "water"], level: "Advanced" },
  { id: "l3", topic: "Airport Check-In", passage: "Please show your passport and boarding pass at the counter before heading to departures.", clozePassage: "Please show your ________ and boarding pass at the _______ before heading to departures.", hiddenWords: ["passport", "counter"], level: "Beginner" },
];

const EXERCISES_ZH: ListeningExercise[] = [
  { id: "l_z1", topic: "购买中国高铁票", passage: "在火车站买高铁票必须出示有效身份证件或护照。", clozePassage: "在火车站买_______必须出示有效___________或护照。", hiddenWords: ["高铁票", "身份证件"], level: "Intermediate" },
  { id: "l_z2", topic: "中华传统佳节", passage: "中秋节最温暖的传统莫过于跟家人团聚一起品尝美味的月饼。", clozePassage: "中秋节最温暖的传统莫过于跟家____团聚一起_______美味的月饼。", hiddenWords: ["人", "品尝"], level: "Advanced" },
];

export default function ListeningSkill({ userId, targetLang, onAddExp, onBack }: ListeningSkillProps) {
  const list = targetLang === "English" ? EXERCISES_EN : EXERCISES_ZH;
  const [currentIdx, setCurrentIdx] = useState(0);
  const exercise = list[currentIdx] || list[0];

  // Modes: "dictation" (full sentence transcription) vs "cloze" (fill-in-the-blank isolation)
  const [listenMode, setListenMode] = useState<"dictation" | "cloze">("cloze");

  // Dictation mode state
  const [transcriptionInput, setTranscriptionInput] = useState("");
  const [dictationChecked, setDictationChecked] = useState(false);
  const [dictationScore, setDictationScore] = useState<number | null>(null);

  // Cloze mode states
  const [clozeInputs, setClozeInputs] = useState<Record<number, string>>({});
  const [clozeChecked, setClozeChecked] = useState(false);
  const [clozeCorrectCount, setClozeCorrectCount] = useState(0);

  const [history, setHistory] = useState<Array<{ topic: string, score: number, mode: string }>>([]);

  const isEn = targetLang === "English";
  const fontStyleClass = isEn ? "font-sans" : "font-hanzi";
  const isChinese = targetLang === "Chinese";

  const cardBorder = isEn ? "border-sky-150 bg-sky-50/20" : "border-[#ebdcb4] bg-[#fafaf6]";
  const primaryTextColor = isEn ? "text-indigo-805" : "text-[#7c5b2a]";
  const badgeColor = isEn ? "bg-indigo-50 text-indigo-700 border-indigo-150" : "bg-[#fcf8e8] text-[#86601c] border-[#ebdcb4]";
  const btnColor = isEn ? "bg-indigo-600 hover:bg-indigo-700 text-white" : "bg-[#82601c] hover:bg-[#684c16] text-white";

  // Play browser TTS
  const triggerAudioPlay = (speed: number = 0.8) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    // Speak full passage
    const u = new SpeechSynthesisUtterance(exercise.passage);
    u.lang = isEn ? "en-US" : "zh-CN";
    u.rate = speed;
    window.speechSynthesis.speak(u);
  };

  const handleNextExercise = () => {
    setCurrentIdx((prev) => (prev + 1) % list.length);
    setTranscriptionInput("");
    setDictationChecked(false);
    setDictationScore(null);
    setClozeInputs({});
    setClozeChecked(false);
    setClozeCorrectCount(0);
  };

  // Evaluate Dictation transcription accuracy
  const handleCheckDictation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transcriptionInput.trim() || dictationChecked) return;

    const target = exercise.passage.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()""'']/g, "").trim();
    const user = transcriptionInput.trim().toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()""'']/g, "").trim();

    const targetWords = target.split(/\s+/);
    const userWords = user.split(/\s+/);

    let matchCount = 0;
    targetWords.forEach(w => {
      if (userWords.includes(w)) matchCount++;
    });

    const score = Math.round((matchCount / Math.max(targetWords.length, 1)) * 100);
    setDictationScore(score);
    setDictationChecked(true);

    const xpEarned = Math.max(5, Math.round(score * 0.25)); // Max 25 XP
    onAddExp(xpEarned);

    setHistory(prev => [{ topic: exercise.topic, score, mode: "Chép chính tả" }, ...prev]);

    const toast = document.createElement("div");
    toast.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-slate-700 animate-bounce";
    toast.innerText = `🎧 Đã chấm nghe: Độ chính xác ${score}%. Nhận +${xpEarned} EXP!`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  };

  // Evaluate Cloze word blanks accuracy
  const handleCheckCloze = () => {
    if (clozeChecked) return;

    let correct = 0;
    exercise.hiddenWords.forEach((word, idx) => {
      const uVal = (clozeInputs[idx] || "").trim().toLowerCase();
      const tVal = word.toLowerCase();
      if (uVal === tVal) correct++;
    });

    setClozeCorrectCount(correct);
    setClozeChecked(true);

    const gainedXp = correct * 10 || 5; // 10 EXP per word
    onAddExp(gainedXp);

    const scorePct = Math.round((correct / exercise.hiddenWords.length) * 100);
    setHistory(prev => [{ topic: exercise.topic, score: scorePct, mode: "Lấp khoảng trống" }, ...prev]);

    const toast = document.createElement("div");
    toast.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-slate-700 animate-bounce";
    toast.innerText = `🎧 Đúng ${correct}/${exercise.hiddenWords.length} ô trống. Cộng +${gainedXp} EXP!`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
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
          Săn Điểm Nghe (Listening Box)
        </span>
      </div>

      {/* Scientific explanation banner */}
      <div className={`p-6 rounded-3xl border ${cardBorder} shadow-sm space-y-3`}>
        <div className="flex items-center gap-2">
          <Brain className={`w-5 h-5 ${primaryTextColor}`} />
          <h2 className={`text-sm font-black uppercase tracking-tight ${primaryTextColor}`}>
            Phương Pháp Học: Nghe Chép Chính Tả (Dictation) & Phân Tách Âm Vị Lấp Trống (Cognitive Cloze)
          </h2>
        </div>
        <p className="text-xs text-slate-650 leading-relaxed font-semibold">
          Nghiên cứu âm học ngôn ngữ thực chứng cho thấy nguyên nhân cốt lõi khiến người học "điếc âm" là do thói quen dịch khái niệm bằng mắt lướt quang học mà thiếu sự liên kết thính học.
          <br />
          1) <strong>Chép chính tả</strong> buộc bán cầu não trái tập trung hoàn cảnh gỡ rối các liên kết nuốt âm, nối âm thực tế của người bản xứ.
          <br />
          2) <strong>Lấp khoảng trống Cloze</strong> kích hoạt sự dự đoán ngữ cảnh có chọn lọc, gia tăng độ nhạy bén cô lập âm của người học.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Play Space Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="space-y-1">
                <span className={`px-2.5 py-1 ${badgeColor} border rounded-lg text-[9px] font-black uppercase`}>
                  Nhiệm vụ nghe #{currentIdx + 1} - Cấp bậc: {exercise.level}
                </span>
                <h4 className="text-sm font-black text-slate-800 tracking-tight mt-1.5">Chuyên đề: {exercise.topic}</h4>
              </div>

              {/* Mode Toggle Selector */}
              <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200">
                <button
                  type="button"
                  onClick={() => setListenMode("cloze")}
                  className={`px-3 py-1 text-[10px] font-black rounded-lg transition-all cursor-pointer ${listenMode === "cloze" ? "bg-white text-slate-800 shadow-xs" : "text-slate-400 hover:text-slate-700"}`}
                >
                  🧩 Cloze Lấp Trống
                </button>
                <button
                  type="button"
                  onClick={() => setListenMode("dictation")}
                  className={`px-3 py-1 text-[10px] font-black rounded-lg transition-all cursor-pointer ${listenMode === "dictation" ? "bg-white text-slate-800 shadow-xs" : "text-slate-400 hover:text-slate-700"}`}
                >
                  ✍️ Chép Chính Tả
                </button>
              </div>
            </div>

            {/* Audio player simulator bar */}
            <div className="p-5 bg-slate-900 text-white rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-28 h-28 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

              <div className="space-y-1">
                <span className="text-[8px] bg-emerald-500/30 text-emerald-300 border border-emerald-400/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Acoustic Audio Source</span>
                <p className="text-xs font-semibold text-slate-300">Nhấn nút phát âm để bắt đầu nghe giọng đọc Mỹ/Bắc Kinh chuẩn:</p>
              </div>

              {/* Speed Buttons play triggers */}
              <div className="flex items-center gap-2 relative shrink-0">
                <button
                  type="button"
                  onClick={() => triggerAudioPlay(0.6)}
                  className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Nghe tốc độ chậm"
                >
                  🐢 Chậm (0.6x)
                </button>
                <button
                  type="button"
                  onClick={() => triggerAudioPlay(0.85)}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 border border-emerald-400/40 text-emerald-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer animate-pulse"
                  title="Nghe tốc độ chuẩn"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                  <span>NGHE CHUẨN</span>
                </button>
              </div>
            </div>

            {/* Sub-mode A: Dictation screen */}
            {listenMode === "dictation" && (
              <form onSubmit={handleCheckDictation} className="space-y-4 pt-1">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Hãy gõ chính xác toàn bộ bản nghe của bạn:</label>
                  <textarea
                    rows={3}
                    value={transcriptionInput}
                    onChange={(e) => setTranscriptionInput(e.target.value)}
                    placeholder={isEn ? "Type the sentence as you hear it..." : "请在这里听写原句..."}
                    className="w-full p-4 border border-slate-200 bg-slate-50/15 focus:bg-white text-xs sm:text-sm font-bold rounded-2xl outline-none focus:border-indigo-500 transition-all resize-none leading-relaxed"
                    disabled={dictationChecked}
                    required
                  />
                </div>

                <div className="flex justify-between items-center pt-1.5">
                  <button
                    type="button"
                    onClick={handleNextExercise}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold transition hover:bg-slate-50"
                  >
                    Bỏ qua câu này
                  </button>

                  {!dictationChecked ? (
                    <button
                      type="submit"
                      disabled={!transcriptionInput.trim()}
                      className={`px-5 py-2.5 ${btnColor} rounded-xl text-xs font-black shadow-md flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50 cursor-pointer`}
                    >
                      Kiểm nghiệm chính dịch
                    </button>
                  ) : (
                    <span className="text-xs font-black text-slate-400 uppercase">Hoàn tất kiểm nghiệm!</span>
                  )}
                </div>

                {dictationChecked && dictationScore !== null && (
                  <div className="p-5 bg-slate-900 text-white rounded-3xl shadow-lg border border-slate-950 space-y-4 animate-fade-in">
                    <div className="flex justify-between items-center border-b border-white/10 pb-3">
                      <span className="text-xs text-indigo-300 font-bold uppercase tracking-wider">Bảng điểm chép của AI</span>
                      <strong className="text-emerald-400 text-xl font-display">{dictationScore}/100 % Khớp</strong>
                    </div>

                    <div className="space-y-3 font-semibold text-xs text-slate-205 leading-relaxed">
                      <div>
                        <span className="text-[9px] text-emerald-400 uppercase tracking-widest block font-bold">Bản nguyên chuẩn xác:</span>
                        <p className={`text-slate-100 font-bold ${isChinese && "text-xl leading-10 font-hanzi text-amber-50"}`}>
                          "{exercise.passage}"
                        </p>
                      </div>
                      <div className="pt-2.5 border-t border-white/5">
                        <span className="text-[9px] text-indigo-400 uppercase tracking-widest block font-bold">Bản chép của bạn:</span>
                        <p className="text-slate-300 font-mono italic">
                          "{transcriptionInput}"
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* Sub-mode B: Cloze filling blanks screen */}
            {listenMode === "cloze" && (
              <div className="space-y-5 pt-1">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Lấp trống các từ còn thiếu trong câu:</label>
                  
                  {/* Cloze text block showing gaps */}
                  <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl">
                    <p className={`text-sm tracking-wide leading-loose font-black text-slate-850 ${isChinese && "text-xl leading-10 font-hanzi"}`}>
                      "{exercise.clozePassage}"
                    </p>
                  </div>
                </div>

                {/* Input entries per empty spots */}
                <div className="space-y-3">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Điền các ô trống theo thứ tự thính học:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {exercise.hiddenWords.map((word, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 bg-slate-50 border border-slate-150 p-3 rounded-2xl">
                        <span className="text-xs font-black text-slate-400 italic">#{idx + 1}:</span>
                        <input
                          type="text"
                          value={clozeInputs[idx] || ""}
                          onChange={(e) => setClozeInputs(prev => ({ ...prev, [idx]: e.target.value }))}
                          placeholder={isEn ? "English hidden word" : "Gõ chữ Hán ẩn"}
                          className={`flex-1 bg-white border border-slate-200 outline-none focus:border-indigo-500 rounded-xl px-3 py-1.5 text-xs font-bold font-mono text-slate-800 ${
                            clozeChecked
                              ? (clozeInputs[idx] || "").trim().toLowerCase() === word.toLowerCase()
                                ? "border-emerald-400 bg-emerald-50 text-emerald-950 font-black"
                                : "border-rose-300 bg-rose-50 text-rose-950"
                              : ""
                          }`}
                          disabled={clozeChecked}
                          required
                        />

                        {clozeChecked && (
                          <div className={`text-[10px] font-black uppercase ${
                            (clozeInputs[idx] || "").trim().toLowerCase() === word.toLowerCase()
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}>
                            {(clozeInputs[idx] || "").trim().toLowerCase() === word.toLowerCase() ? "✓ Đúng" : `✗ Sửa: ${word}`}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between items-center border-t pt-3 border-slate-100">
                  <button
                    type="button"
                    onClick={handleNextExercise}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold transition hover:bg-slate-50"
                  >
                    Bỏ qua câu này
                  </button>

                  {!clozeChecked ? (
                    <button
                      onClick={handleCheckCloze}
                      disabled={Object.keys(clozeInputs).length < exercise.hiddenWords.length}
                      className={`px-5 py-2.5 ${btnColor} rounded-xl text-xs font-black shadow-md transition active:scale-95 disabled:opacity-50 cursor-pointer`}
                    >
                      Nộp bài khớp đáp án
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-slate-450 uppercase tracking-widest">Đã chữa bài tập hoàn tất!</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* History Column - Right side bar */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3.5">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1">
              <History className="w-3.5 h-3.5" />
              <span>Thành tựu thính học gần đây</span>
            </h3>

            {history.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs font-semibold">
                Lịch sử độ khớp âm vị nghe chép chính tả sẽ xuất hiện tại đây.
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {history.map((h, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-150 rounded-2xl text-xs space-y-1.5">
                    <div className="flex justify-between items-center text-[9px] font-bold">
                      <span className="text-slate-450 uppercase">{h.mode}</span>
                      <span className="text-indigo-600">{h.score}% Đạt</span>
                    </div>
                    <p className="text-slate-800 font-extrabold truncate">Chủ đề: {h.topic}</p>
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
