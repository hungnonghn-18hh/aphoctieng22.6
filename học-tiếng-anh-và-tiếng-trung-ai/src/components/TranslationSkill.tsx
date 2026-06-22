import React, { useState } from "react";
import { Language, Level } from "../types";
import { Sparkles, Brain, CheckCircle2, Loader2, ArrowRight, Volume2, Award, History, VolumeX } from "lucide-react";

interface TranslationSkillProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  onAddExp: (amount: number) => void;
  onBack: () => void;
}

interface TranslationPrompt {
  vietnamese: string;
  suggestedContext?: string;
  difficulty: string;
}

const SAMPLE_PROMPTS_EN: TranslationPrompt[] = [
  { vietnamese: "Tôi rất mong muốn được hợp tác với tổ chức của bạn trong tương lai.", suggestedContext: "Hợp tác kinh doanh, trang trọng", difficulty: "Intermediate" },
  { vietnamese: "Mặc dù trời mưa to, chúng tôi vẫn quyết định đi cắm trại ở thung lũng.", suggestedContext: "Giao tiếp hàng ngày, phức hợp", difficulty: "Intermediate" },
  { vietnamese: "Cuốn sách mới của vị giáo sư đã khơi dậy một cuộc tranh luận sôi nổi về biến đổi khí hậu.", suggestedContext: "Học thuật, báo chí", difficulty: "Advanced" },
  { vietnamese: "Bạn có thể hướng dẫn tôi cách thức vận hành của hệ thống lọc thông tin này không?", suggestedContext: "Công nghệ, công sở", difficulty: "Intermediate" },
  { vietnamese: "Sự kiên trì chính là chìa khóa then chốt dẫn tới mọi thành công bền vững trong sự nghiệp.", suggestedContext: "Lời khuyên, triết lý", difficulty: "Beginner" },
];

const SAMPLE_PROMPTS_ZH: TranslationPrompt[] = [
  { vietnamese: "Học tập chữ Hán điều quan trọng nhất là sự kiên trì liên tục mỗi ngày.", suggestedContext: "Lời khuyên học tập", difficulty: "Intermediate" },
  { vietnamese: "Mặc dù công việc rất bận rộn, anh ấy vẫn cố gắng dành thời gian tập thể dục.", suggestedContext: "Giao tiếp đời sống", difficulty: "Intermediate" },
  { vietnamese: "Xin hỏi làm thế nào để đi đến nhà ga xe lửa gần nhất ở đây?", suggestedContext: "Hỏi đường, du lịch", difficulty: "Beginner" },
  { vietnamese: "Tôi cảm thấy vô cùng vinh hạnh khi có cơ hội tham gia buổi tiệc tối nay cùng quý công ty.", suggestedContext: "Trang trọng, công sở", difficulty: "Advanced" },
  { vietnamese: "Chúc mừng bạn đã đạt thành tích xuất sắc và nhận được học bổng toàn phần!", suggestedContext: "Chúc mừng, học đường", difficulty: "Beginner" },
];

export default function TranslationSkill({ userId, targetLang, onAddExp, onBack }: TranslationSkillProps) {
  const prompts = targetLang === "English" ? SAMPLE_PROMPTS_EN : SAMPLE_PROMPTS_ZH;
  const [promptIndex, setPromptIndex] = useState(0);
  const [userSubmission, setUserSubmission] = useState("");
  const [loading, setLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<any>(null);
  const [history, setHistory] = useState<Array<{ Prompt: string, userText: string, score: number }>>([]);

  const currentPrompt = prompts[promptIndex];

  // Pedagogical specific look values
  const isEn = targetLang === "English";
  const cardBg = isEn ? "bg-gradient-to-br from-sky-50/50 to-teal-50/30" : "bg-amber-50/20";
  const cardBorder = isEn ? "border-sky-150/70 hover:border-sky-305" : "border-[#e8deb8] hover:border-[#cbba8c]";
  const fontClass = isEn ? "font-sans" : "font-hanzi";
  const primaryColor = isEn ? "text-indigo-700" : "text-[#7c5b2a]";
  const badgeColor = isEn ? "bg-indigo-50 text-indigo-700 border-indigo-150" : "bg-[#fcf8e8] text-[#86601c] border-[#ebdcb4]";
  const btnColor = isEn ? "bg-indigo-650 hover:bg-indigo-700 text-white" : "bg-[#82601c] hover:bg-[#684c16] text-white";

  const triggerTTS = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = isEn ? "en-US" : "zh-CN";
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userSubmission.trim()) return;

    setLoading(true);
    setEvaluation(null);

    try {
      const response = await fetch("/api/gemini/evaluate-translation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalVietnamese: currentPrompt.vietnamese,
          userTranslation: userSubmission.trim(),
          language: targetLang,
          level: currentPrompt.difficulty,
        }),
      });

      if (!response.ok) {
        throw new Error("Không thể liên hệ dịch vụ chấm điểm AI.");
      }

      const data = await response.json();
      setEvaluation(data);

      // Score-based rewards (+X XP)
      const earnedXP = (data.score || 5) * 2;
      onAddExp(earnedXP);

      setHistory((prev) => [
        { Prompt: currentPrompt.vietnamese, userText: userSubmission.trim(), score: data.score },
        ...prev,
      ]);

      // Feedback animation toast
      const toast = document.createElement("div");
      toast.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-slate-700 animate-bounce";
      toast.innerText = `🎯 AI đã chấm bài: ${data.score}/10 Điểm. Nhận +${earnedXP} XP!`;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 2500);

    } catch (err: any) {
      alert("Đã xảy ra lỗi: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNextPrompt = () => {
    setPromptIndex((prev) => (prev + 1) % prompts.length);
    setUserSubmission("");
    setEvaluation(null);
  };

  return (
    <div className={`space-y-6 ${fontClass} animate-fade-in`}>
      {/* Upper header back controls */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="px-4 py-2 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
        >
          <span>← Quay lại Trang Chủ</span>
        </button>
        <span className="text-[10px] bg-slate-100 px-3 py-1 rounded-full text-slate-500 font-extrabold uppercase tracking-widest">
          Bản dịch song tương (Luyện dịch)
        </span>
      </div>

      {/* Scientific explanation banner */}
      <div className={`p-6 rounded-3xl border ${cardBorder} ${cardBg} shadow-sm space-y-3`}>
        <div className="flex items-center gap-2">
          <Brain className={`w-5 h-5 ${primaryColor}`} />
          <h2 className={`text-base font-black uppercase tracking-tight ${primaryColor}`}>
            Phương Pháp Học: Phân Tích Đối Chiếu Ngôn Ngữ (Contrastive Analysis)
          </h2>
        </div>
        <p className="text-xs text-slate-650 leading-relaxed font-semibold">
          Nghiên cứu của GS. Robert Lado chứng minh rằng việc dịch đối ứng chủ động giúp vỏ não lập trình sự khác biệt sâu sắc giữa ngữ pháp tiếng mẹ đẻ (L1) và ngôn ngữ mục tiêu (L2). Ngăn chặn hành vi "Word-by-word" thô bạo, tăng cường sự trôi chảy, phản xạ chọn lọc từ vựng chính xác theo văn cảnh.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Play Space - Left Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <span className={`px-2.5 py-1 ${badgeColor} border rounded-lg text-[9px] font-black uppercase`}>
                Đề bài #{promptIndex + 1} - Trình độ: {currentPrompt.difficulty}
              </span>
              <span className="text-xs text-slate-400 font-bold">Chuyên đề: {currentPrompt.suggestedContext}</span>
            </div>

            {/* Target sentence to translate */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Hãy dịch câu tiếng Việt sau:</span>
              <div className="p-5 bg-slate-50 border border-slate-150 rounded-2xl">
                <p className="text-sm font-black text-slate-800 leading-relaxed">
                  "{currentPrompt.vietnamese}"
                </p>
              </div>
            </div>

            {/* Submission Form */}
            <form onSubmit={handleEvaluate} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Bản dịch của bạn ({targetLang === "English" ? "Nhập tiếng Anh" : "Nhập tiếng Trung + Pinyin nếu có"}):
                </label>
                <textarea
                  rows={3}
                  value={userSubmission}
                  onChange={(e) => setUserSubmission(e.target.value)}
                  placeholder={isEn ? "Ví dụ: I am looking forward to collaborating with..." : "Ví dụ: 学习汉语最重要的是..."}
                  className="w-full p-4 border border-slate-200 rounded-2xl text-xs sm:text-sm font-bold bg-slate-50/20 focus:bg-white focus:border-indigo-500 focus:outline-none transition-all resize-none leading-relaxed"
                  disabled={loading}
                  required
                />
              </div>

              <div className="flex justify-between items-center pt-1.5">
                <button
                  type="button"
                  onClick={handleNextPrompt}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition"
                >
                  Đổi câu khác
                </button>

                <button
                  type="submit"
                  disabled={loading || !userSubmission.trim()}
                  className={`px-6 py-2.5 ${btnColor} rounded-xl text-xs font-black transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer`}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gemini đang thẩm định...</span>
                    </>
                  ) : (
                    <>
                      <span>Thẩm định bài dịch AI</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* AI grading evaluation box if ready */}
          {evaluation && (
            <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-950 shadow-xl space-y-6 animate-fade-in">
              <div className="flex justify-between items-center border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🤖</span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">Kết quả đánh giá từ AI</h3>
                    <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wider mt-0.5">Dual Lado contrast system</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase">Điểm chuẩn</span>
                  <span className="text-3xl font-black font-display text-emerald-400">{evaluation.score}</span>
                  <span className="text-xs text-slate-400">/10</span>
                </div>
              </div>

              {/* Feedacks */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">Nhận xét chi tiết</span>
                  <p className="text-xs text-slate-200 leading-relaxed font-semibold">
                    {evaluation.feedback}
                  </p>
                </div>

                {/* alternatives corrections list */}
                {evaluation.alternatives && evaluation.alternatives.length > 0 && (
                  <div className="space-y-2.5">
                    <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">Phương án dịch siêu mẫu xuất sắc</span>
                    <div className="space-y-2">
                      {evaluation.alternatives.map((alt: any, idx: number) => (
                        <div key={idx} className="p-3.5 bg-white/5 rounded-2xl border border-white/10 space-y-1">
                          <div className="flex justify-between items-start gap-2">
                            <p className={`text-xs font-black text-emerald-400 ${!isEn && "text-xl leading-8 font-hanzi"}`}>
                              ✓ {alt.sentence}
                            </p>
                            <button
                              type="button"
                              onClick={() => triggerTTS(alt.sentence)}
                              className="p-1 px-1.5 bg-white/10 hover:bg-white/20 text-white rounded-md text-[10px] font-black flex items-center gap-1"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {alt.pinyin && (
                            <p className="text-[10px] text-indigo-300 font-semibold font-mono">{alt.pinyin}</p>
                          )}
                          <p className="text-[10.5px] text-slate-400 font-medium">{alt.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Focus keypoints */}
                {evaluation.focusPoints && evaluation.focusPoints.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[9px] font-bold text-rose-450 uppercase tracking-widest block">Lưu ý cấu trúc tích lũy</span>
                    <ul className="text-xs space-y-1.5 text-slate-300 pl-4 list-disc font-semibold">
                      {evaluation.focusPoints.map((pt: string, idx: number) => (
                        <li key={idx} className="leading-relaxed">{pt}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* History Column - Right Side */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3.5">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1">
              <History className="w-3.5 h-3.5" />
              <span>Nhật ký luyện dịch gần đây</span>
            </h3>

            {history.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-semibold">
                Bản dịch của bạn sau khi gửi AI đánh giá sẽ xuất hiện ở đây.
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {history.map((h, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-150 rounded-2xl text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[8.5px] uppercase font-black text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-150">Bản dực #{history.length - idx}</span>
                      <span className="font-bold text-slate-700">Điểm: <strong className="text-emerald-600">{h.score}/10</strong></span>
                    </div>
                    <p className="text-slate-400 font-semibold truncate">Gốc: "{h.Prompt}"</p>
                    <p className="text-slate-800 font-bold truncate">Dịch: "{h.userText}"</p>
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
