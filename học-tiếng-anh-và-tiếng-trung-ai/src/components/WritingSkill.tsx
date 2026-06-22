import React, { useState } from "react";
import { Language, Level } from "../types";
import { Brain, CheckCircle2, Loader2, ArrowRight, BookOpen, Volume2, Award, History, Edit3 } from "lucide-react";

interface WritingSkillProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  onAddExp: (amount: number) => void;
  onBack: () => void;
}

interface WritingPrompt {
  id: string;
  topic: string;
  description: string;
  wordCountTarget: string;
  suggestedLevel: string;
}

const WRITING_PROMPTS_EN: WritingPrompt[] = [
  { id: "e1", topic: "My Daily Routine", description: "Describe your typical daily activities, including your study schedules, working habits, and what you enjoy doing in your leisure time.", wordCountTarget: "60-100 words", suggestedLevel: "Beginner" },
  { id: "e2", topic: "Memorable Childhood Memory", description: "Write an essay about an unforgettable memory from your childhood. Where did it happen? Who was with you? Why does it still matter today?", wordCountTarget: "120-200 words", suggestedLevel: "Intermediate" },
  { id: "e3", topic: "The Impact of Remote Working", description: "Discuss the pros and cons of remote working in metropolitan areas. How does it alter urban lifestyles, and what challenges does it present to traditional corporations?", wordCountTarget: "200-300 words", suggestedLevel: "Advanced" },
  { id: "e4", topic: "Formal Email of Project Inquiry", description: "Write an email to a prospective foreign partner explaining your technological solution and asking for an exploration meeting on next Thursday.", wordCountTarget: "100-150 words", suggestedLevel: "Intermediate" },
];

const WRITING_PROMPTS_ZH: WritingPrompt[] = [
  { id: "z1", topic: "我的周末生活 (My Weekends)", description: "描述你的周末生活：你通常星期六和星期天做什么？和谁在一起？去过哪里？你的心情如何？", wordCountTarget: "50-80 Hán tự", suggestedLevel: "Beginner" },
  { id: "z2", topic: "向中国朋友介绍我的家乡", description: "写一封信给你的中国朋友，介绍家乡的特色气候、历史名胜以及著名的传统美食，真诚邀请他们来旅游。", wordCountTarget: "100-150 Hán tự", suggestedLevel: "Intermediate" },
  { id: "z3", topic: "谈谈手机对现代人的影响", description: "智能手机深刻改变了人类的生活方式。请详细阐述手机在带来高度便利的同时, 造成了哪些负面心理或社交问题。", wordCountTarget: "150-250 Hán tự", suggestedLevel: "Advanced" },
];

export default function WritingSkill({ userId, targetLang, onAddExp, onBack }: WritingSkillProps) {
  const prompts = targetLang === "English" ? WRITING_PROMPTS_EN : WRITING_PROMPTS_ZH;
  const [promptIdx, setPromptIdx] = useState(0);
  const [submission, setSubmission] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<any>(null);
  const [history, setHistory] = useState<Array<{ topic: string, score: number, length: number }>>([]);

  const currentPrompt = prompts[promptIdx];

  // Pedagogical variables mapping
  const isEn = targetLang === "English";
  const fontStyle = isEn ? "font-sans" : "font-hanzi";
  const isChinese = targetLang === "Chinese";
  
  const cardBg = isEn ? "bg-gradient-to-br from-emerald-50/50 to-emerald-50/20" : "bg-amber-50/20";
  const cardBorder = isEn ? "border-emerald-150" : "border-[#ebdcb4]";
  const primaryTextColor = isEn ? "text-emerald-800" : "text-[#7c5b2a]";
  const badgeColor = isEn ? "bg-emerald-50 text-emerald-800 border-emerald-100" : "bg-[#fcf8e8] text-[#86601c] border-[#ebdcb4]";
  const btnColor = isEn ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-[#82601c] hover:bg-[#684c16] text-white";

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
    if (!submission.trim()) return;

    setLoading(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/gemini/evaluate-writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptText: currentPrompt.description,
          userSubmission: submission.trim(),
          language: targetLang,
          level: currentPrompt.suggestedLevel,
        }),
      });

      if (!response.ok) {
        throw new Error("Lỗi chấm điểm từ máy chủ Gemini.");
      }

      const data = await response.json();
      setFeedback(data);

      const expEarned = Math.round((data.score || 5) * 3);
      onAddExp(expEarned);

      setHistory((prev) => [
        { topic: currentPrompt.topic, score: data.score, length: submission.trim().length },
        ...prev,
      ]);

      const toast = document.createElement("div");
      toast.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-slate-700 animate-bounce";
      toast.innerText = `✍️ Đã sửa bài! Điểm: ${data.score}/10. Cộng +${expEarned} XP!`;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 2550);

    } catch (err: any) {
      alert("Đã xảy ra lỗi: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`space-y-6 ${fontStyle} animate-fade-in`}>
      {/* Header back controls */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="px-4 py-2 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200 cursor-pointer"
        >
          <span>← Quay lại Trang Chủ</span>
        </button>
        <span className="text-[10px] bg-slate-100 px-3 py-1 rounded-full text-slate-500 font-extrabold uppercase tracking-widest">
          Săn Điểm Viết (Writing Coach)
        </span>
      </div>

      {/* Scientific explanation banner */}
      <div className={`p-6 rounded-3xl border ${cardBorder} ${cardBg} shadow-sm space-y-3`}>
        <div className="flex items-center gap-2">
          <Brain className={`w-5 h-5 ${primaryTextColor}`} />
          <h2 className={`text-base font-black uppercase tracking-tight ${primaryTextColor}`}>
            Phương Pháp Học: Giả Thuyết Đầu Ra Của Prof. Merrill Swain
          </h2>
        </div>
        <p className="text-xs text-slate-650 leading-relaxed font-semibold">
          Nghiên cứu giáo khoa chứng minh rằng nếu chỉ thu nạp kiến thức thụ động, tiếng nước ngoài sẽ bị trì trệ. Khi người học ép bản thân thực hiện hoạt động "Sản xuất ngôn ngữ" (Output Production) qua bài Viết sáng tạo, họ sẽ tự nhận thức rõ ràng thiếu sót cú pháp cá nhân. Việc nhận phản hồi nhận diện lỗi tự động từ AI ngay lập tức sẽ thúc đẩy não bộ chữa lỗi và ghi nhớ ngữ pháp lâu gấp 4 lần.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Play Space - Left Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <span className={`px-2.5 py-1 ${badgeColor} border rounded-lg text-[9px] font-black uppercase`}>
                Đề tài #{promptIdx + 1} - Cấp độ: {currentPrompt.suggestedLevel}
              </span>
              <span className="text-xs text-slate-400 font-extrabold">Yêu cầu dung lượng: {currentPrompt.wordCountTarget}</span>
            </div>

            {/* Prompt details */}
            <div className="space-y-2">
              <h3 className="text-base font-black text-slate-800 tracking-tight">Chủ đề: {currentPrompt.topic}</h3>
              <div className="p-4.5 bg-slate-50 border border-slate-150 rounded-2xl text-xs text-slate-600 font-semibold leading-relaxed">
                {currentPrompt.description}
              </div>
            </div>

            {/* Input submissions */}
            <form onSubmit={handleEvaluate} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Bản viết bài làm của bạn:</label>
                  <span className="text-[10px] text-slate-450 font-bold font-mono">Đo đạc: {submission.trim().length} Ký tự</span>
                </div>
                <textarea
                  rows={8}
                  value={submission}
                  onChange={(e) => setSubmission(e.target.value)}
                  placeholder={isEn ? "Hãy gõ bài luận của bạn bằng tiếng Anh..." : "请努力用汉字书写你的短文..."}
                  className="w-full p-4.5 border border-slate-200 rounded-2xl text-xs sm:text-sm font-bold bg-slate-50/15 focus:bg-white focus:border-emerald-500 focus:outline-none transition-all resize-none leading-relaxed"
                  disabled={loading}
                  required
                />
              </div>

              <div className="flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => {
                    setPromptIdx((prev) => (prev + 1) % prompts.length);
                    setSubmission("");
                    setFeedback(null);
                  }}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition"
                  disabled={loading}
                >
                  Đổi đề khác
                </button>

                <button
                  type="submit"
                  disabled={loading || !submission.trim()}
                  className={`px-6 py-2.5 ${btnColor} rounded-xl text-xs font-black shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer`}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Thầy giáo AI đang chấm bài thi...</span>
                    </>
                  ) : (
                    <>
                      <span>Nộp bài & AI Sửa Lỗi Ngay</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* AI Feedback Panel */}
          {feedback && (
            <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-950 shadow-xl space-y-6 animate-fade-in pb-8">
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div className="flex items-center gap-2.5">
                  <Edit3 className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">Báo Cáo Sửa Lỗi Của AI</h3>
                    <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest mt-0.5">Swain output parser</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[9px] text-slate-400 block uppercase">Thang điểm</span>
                  <span className="text-3xl font-black font-display text-emerald-400">{feedback.score}</span>
                  <span className="text-xs text-slate-400">/10</span>
                </div>
              </div>

              <div className="space-y-5">
                {/* General feedbacks */}
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">Thẩm định tổng quan</span>
                  <p className="text-xs text-slate-200 leading-relaxed font-semibold">
                    {feedback.generalFeedback}
                  </p>
                </div>

                {/* Great usages list to encourage students */}
                {feedback.greatPhrasesUsed && feedback.greatPhrasesUsed.length > 0 && (
                  <div className="space-y-1.5 p-4 bg-emerald-950/20 rounded-2xl border border-emerald-900/30">
                    <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest block">🌟 Điểm sáng xuất sắc của bạn</span>
                    <ul className="text-xs space-y-1 text-slate-300 pl-4 list-disc font-semibold">
                      {feedback.greatPhrasesUsed.map((phrase: string, idx: number) => (
                        <li key={idx}>{phrase}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Specific local corrections */}
                {feedback.corrections && feedback.corrections.length > 0 && (
                  <div className="space-y-3">
                    <span className="text-[9px] font-bold text-rose-450 uppercase tracking-widest block">🔍 Các lỗi cần chỉnh sửa chi tiết</span>
                    <div className="space-y-2.5">
                      {feedback.corrections.map((corr: any, idx: number) => (
                        <div key={idx} className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2 text-xs">
                          <div className="flex flex-col gap-1">
                            <span className="text-[9px] text-rose-400 font-extrabold uppercase">Lỗi gốc của bạn:</span>
                            <span className="text-slate-300 font-semibold line-through">"{corr.original}"</span>
                          </div>
                          <div className="flex flex-col gap-1 pt-1 border-t border-white/5">
                            <span className="text-[9px] text-emerald-400 font-extrabold uppercase">Phương án đề xuất đúng:</span>
                            <span className={`text-slate-100 font-bold ${isChinese && "text-lg font-hanzi"}`}>"{corr.corrected}"</span>
                          </div>
                          <p className="text-[10.5px] text-slate-400 font-medium pl-1 italic">
                            👉 {corr.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Improved whole version */}
                {feedback.improvedVersion && (
                  <div className="pt-2 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">✨ Tác phẩm nâng cấp tham chiếu</span>
                      <button
                        type="button"
                        onClick={() => triggerTTS(feedback.improvedVersion)}
                        className="p-1 px-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-black flex items-center gap-1.5 transition-all"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Nghe Toàn Bài</span>
                      </button>
                    </div>

                    <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <p className={`text-xs text-slate-100 leading-relaxed font-semibold ${isChinese && "text-base md:text-lg leading-loose font-hanzi text-amber-50"}`}>
                        {feedback.improvedVersion}
                      </p>
                      {feedback.improvedPinyin && (
                        <p className="text-xs text-slate-400 italic mt-3.5 font-mono leading-relaxed bg-white/5 p-3 rounded-xl">
                          {feedback.improvedPinyin}
                        </p>
                      )}
                    </div>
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
              <span>Nhật ký luyện viết gần đây</span>
            </h3>

            {history.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-semibold">
                Bài viết của bạn kèm theo kết quả chấm chi tiết sẽ xuất hiện ở đây.
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {history.map((h, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-150 rounded-2xl text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[8.5px] uppercase font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-150">Bài viết #{history.length - idx}</span>
                      <span className="font-bold text-slate-700">Điểm: <strong className="text-emerald-600">{h.score}/10</strong></span>
                    </div>
                    <p className="text-slate-800 font-extrabold truncate">Chủ đề: {h.topic}</p>
                    <p className="text-slate-400 font-medium font-mono text-[9px]">Kích thước: {h.length} Ký tự</p>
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
