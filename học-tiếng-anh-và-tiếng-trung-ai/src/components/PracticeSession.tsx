/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Language, Level, Skill, Topic, ExerciseContent, MCQExercise, SentenceBuilderExercise, WritingCoachPrompt, ListeningExercise } from "../types";
import { 
  Sparkles, BookOpen, ChevronRight, CheckCircle2, AlertCircle, Play, 
  Volume2, Eye, EyeOff, Loader2, ArrowRight, HelpCircle, Award, RefreshCw 
} from "lucide-react";

interface PracticeSessionProps {
  initialLanguage: Language;
  initialLevel: Level;
  onAddPoints: (points: number, skill: Skill) => void;
  onNavigate: (tab: string) => void;
}

export default function PracticeSession({
  initialLanguage,
  initialLevel,
  onAddPoints,
  onNavigate,
}: PracticeSessionProps) {
  // Practice Configuration State
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [level, setLevel] = useState<Level>(initialLevel);
  const [skill, setSkill] = useState<Skill>(Skill.VOCABULARY);
  const [topic, setTopic] = useState<Topic>(Topic.DAILY);
  
  const [sessionActive, setSessionActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exercise, setExercise] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Keep language in sync with app settings if changed on dashboard
  useEffect(() => {
    setLanguage(initialLanguage);
  }, [initialLanguage]);

  useEffect(() => {
    setLevel(initialLevel);
  }, [initialLevel]);

  // Loading encouraging messages
  const [loadingTip, setLoadingTip] = useState("Vui lòng đợi Giáo viên AI soạn bài cho riêng bạn...");
  const quotes = [
    "AI đang nghiên cứu cấp độ hoàn chỉnh ngữ pháp để ra đề...",
    "Thiết lập các từ khóa kích thích trí nhớ không gian...",
    "Soạn văn bản đàm thoại tự nhiên của người bản xứ...",
    "Tạo các câu trắc nghiệm mang tính logic thực tế...",
  ];

  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      if (loading) {
        index = (index + 1) % quotes.length;
        setLoadingTip(quotes[index]);
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [loading]);

  // Start generation from Server API
  const handleStartExercise = async () => {
    setLoading(true);
    setErrorMsg("");
    setExercise(null);
    try {
      const response = await fetch("/api/gemini/exercise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, level, skill, topic }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Không thể tải cấu trúc bài tập");
      }

      const data = await response.json();
      setExercise(data);
      setSessionActive(true);
      resetActiveStates(data.type);
    } catch (e: any) {
      setErrorMsg(e.message || "Đã xảy ra sự cố khi kết nối máy chủ AI.");
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------
  // Active Interactive States for each type
  // -----------------------------------------------------
  const [mcqIndex, setMcqIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [mcqCorrectCount, setMcqCorrectCount] = useState(0);

  // Sentence Builder scramble states
  const [userWords, setUserWords] = useState<string[]>([]);
  const [availableWords, setAvailableWords] = useState<string[]>([]);
  const [builderExplanation, setBuilderExplanation] = useState(false);

  // Listening state
  const [listeningAnswers, setListeningAnswers] = useState<Record<number, string>>({});
  const [listeningChecked, setListeningChecked] = useState(false);
  const [hidePassage, setHidePassage] = useState(true);

  // Writing state
  const [writingInput, setWritingInput] = useState("");
  const [evaluatingWriting, setEvaluatingWriting] = useState(false);
  const [writingFeedback, setWritingFeedback] = useState<any>(null);

  // General session completion state
  const [isSessionFinished, setIsSessionFinished] = useState(false);
  const [sessionPointsEarned, setSessionPointsEarned] = useState(0);

  const resetActiveStates = (type: string) => {
    setIsSessionFinished(false);
    setSessionPointsEarned(0);
    setBuilderExplanation(false);
    setListeningChecked(false);
    setWritingFeedback(null);
    setWritingInput("");

    if (type === "MCQ") {
      setMcqIndex(0);
      setSelectedOption(null);
      setIsAnswerChecked(false);
      setMcqCorrectCount(0);
    } else if (type === "SentenceBuilder") {
      setUserWords([]);
      // Ensure we have words array. Sometime API lowercase/shuffles
      const builderContent = (exercise?.content as SentenceBuilderExercise);
      if (builderContent && builderContent.words) {
        setAvailableWords([...builderContent.words]);
      }
    } else if (type === "Listening") {
      setListeningAnswers({});
      setHidePassage(true);
    }
  };

  // Browser-native TTS speaker
  const speakText = (text: string) => {
    if (!window.speechSynthesis) {
      alert("Trình duyệt này không hỗ trợ Speech Synthesis (phát âm).");
      return;
    }
    window.speechSynthesis.cancel(); // Stop anything playing
    const u = new SpeechSynthesisUtterance(text);
    if (language === Language.CHINESE) {
      u.lang = "zh-CN";
      u.rate = 0.85; // slightly slower for learners
    } else {
      u.lang = "en-US";
      u.rate = 0.9;
    }
    window.speechSynthesis.speak(u);
  };

  // MCQ handler
  const handleOptionClick = (opt: string) => {
    if (isAnswerChecked) return;
    setSelectedOption(opt);
  };

  const handleMCQCheck = () => {
    if (!selectedOption || isAnswerChecked) return;
    const currentQ = exercise.content[mcqIndex] as MCQExercise;
    const isCorrect = selectedOption === currentQ.correctAnswer;
    if (isCorrect) {
      setMcqCorrectCount(prev => prev + 1);
    }
    setIsAnswerChecked(true);
  };

  const handleMCQNext = () => {
    if (mcqIndex < exercise.content.length - 1) {
      setMcqIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswerChecked(false);
    } else {
      // Complete MCQ Session
      const earned = mcqCorrectCount * 10; // 10 EXP per correct answer
      setSessionPointsEarned(earned);
      onAddPoints(earned, skill);
      setIsSessionFinished(true);
    }
  };

  // Word Scramble handlers
  const handlePillClick = (word: string, isFromUser: boolean) => {
    if (builderExplanation) return;
    
    if (isFromUser) {
      // Remove from user line, add back to available
      setUserWords(prev => prev.filter(w => w !== word));
      setAvailableWords(prev => [...prev, word]);
    } else {
      // Add to user line, remove from available
      setUserWords(prev => [...prev, word]);
      setAvailableWords(prev => prev.filter(w => w !== word));
    }
  };

  const handleScrambleCheck = () => {
    setBuilderExplanation(true);
    const correctStr = (exercise.content as SentenceBuilderExercise).correctSentence.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").trim().toLowerCase();
    const userStr = userWords.join(" ").replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").trim().toLowerCase();
    
    const isPerfect = correctStr === userStr;
    const points = isPerfect ? 25 : 10; // Partially correct gives 10, perfect gives 25
    setSessionPointsEarned(points);
    onAddPoints(points, skill);
  };

  // Listening quiz handlers
  const handleListeningAnswer = (qIdx: number, val: string) => {
    if (listeningChecked) return;
    setListeningAnswers(prev => ({ ...prev, [qIdx]: val }));
  };

  const handleListeningCheck = () => {
    const listContent = exercise.content as ListeningExercise;
    let score = 0;
    listContent.questions.forEach((q, idx) => {
      if (listeningAnswers[idx] === q.correctAnswer) {
        score += 15;
      }
    });
    const finalPoints = score > 0 ? score : 5; // at least 5 points for trying
    setSessionPointsEarned(finalPoints);
    onAddPoints(finalPoints, skill);
    setListeningChecked(true);
  };

  // Writing evaluation API
  const handleWritingSubmit = async () => {
    if (!writingInput.trim()) return;
    setEvaluatingWriting(true);
    try {
      const response = await fetch("/api/gemini/evaluate-writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptText: exercise.content.prompt,
          userSubmission: writingInput,
          language,
          level
        }),
      });

      if (!response.ok) {
        throw new Error("Không thể chấm điểm bài viết hiện tại.");
      }

      const resData = await response.json();
      setWritingFeedback(resData);
      
      // Calculate XP from graded score (e.g. score 8 * 3 = 24 points)
      const calculatedPoints = Math.round((resData.score || 5) * 3);
      setSessionPointsEarned(calculatedPoints);
      onAddPoints(calculatedPoints, skill);
      setIsSessionFinished(true);
    } catch (err: any) {
      alert("Lỗi khi kết nối chấm bài: " + err.message);
    } finally {
      setEvaluatingWriting(false);
    }
  };

  // Quick close
  const handleEndSession = () => {
    setSessionActive(false);
    setExercise(null);
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      {/* Configuration View */}
      {!sessionActive && !loading && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-150 shadow-sm space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-display font-semibold tracking-tight text-slate-900">
              Lựa Chọn & Soạn Bài Tập Cá Nhân Hóa
            </h2>
            <p className="text-xs text-slate-500">
              Hệ thống sẽ dựa vào Level hiện tại và Kỹ năng lựa chọn để tự động thiết kế lớp cấu trúc từ vựng, ngữ pháp logic chuẩn quốc tế.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {/* Target Language */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Ngôn ngữ mục tiêu</label>
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                <button
                  onClick={() => setLanguage(Language.ENGLISH)}
                  className={`text-xs py-2 px-3 rounded-lg font-medium transition-all ${language === Language.ENGLISH ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-100' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  🇺🇸 English
                </button>
                <button
                  onClick={() => setLanguage(Language.CHINESE)}
                  className={`text-xs py-2 px-3 rounded-lg font-medium transition-all ${language === Language.CHINESE ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-100' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  🇨🇳 中文 (Pinyin)
                </button>
              </div>
            </div>

            {/* Level selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Cấp bậc học tập</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as Level)}
                className="w-full bg-slate-50 text-slate-800 rounded-xl px-3 py-2 text-xs font-medium border border-slate-200 outline-none focus:border-indigo-400"
              >
                <option value={Level.BEGINNER}>{Level.BEGINNER}</option>
                <option value={Level.INTERMEDIATE}>{Level.INTERMEDIATE}</option>
                <option value={Level.ADVANCED}>{Level.ADVANCED}</option>
              </select>
            </div>

            {/* Skills selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Kỹ năng rèn luyện</label>
              <select
                value={skill}
                onChange={(e) => setSkill(e.target.value as Skill)}
                className="w-full bg-slate-50 text-slate-800 rounded-xl px-3 py-2 text-xs font-medium border border-slate-200 outline-none focus:border-indigo-400"
              >
                <option value={Skill.VOCABULARY}>📚 Từ Vựng (Vocabulary)</option>
                <option value={Skill.GRAMMAR}>✍️ Ngữ Pháp (Grammar)</option>
                <option value={Skill.READING}>🧩 Sắp Xếp Câu Logic (Reading/Syntax)</option>
                <option value={Skill.LISTENING}>🎧 Luyện Nghe Tương Tác (Listening)</option>
                <option value={Skill.WRITING}>🖊️ Viết Sáng Tạo & AI Chấm (Writing)</option>
              </select>
            </div>

            {/* Topics selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Chủ đề mong muốn</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as Topic)}
                className="w-full bg-slate-50 text-slate-800 rounded-xl px-3 py-2 text-xs font-medium border border-slate-200 outline-none focus:border-indigo-400"
              >
                <option value={Topic.DAILY}>{Topic.DAILY}</option>
                <option value={Topic.WORK}>{Topic.WORK}</option>
                <option value={Topic.TRAVEL}>{Topic.TRAVEL}</option>
                <option value={Topic.ACADEMIC}>{Topic.ACADEMIC}</option>
                <option value={Topic.TECH}>{Topic.TECH}</option>
              </select>
            </div>
          </div>

          {/* Quick Info Box */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex gap-3 text-xs text-slate-500">
            <HelpCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-slate-700">Lộ trình học tập khoa học</p>
              <p>Mỗi bài tập được thiết kế theo cấu trúc lặp lặp quãng, giúp tăng cường khả năng lưu giữ thông tin dài hạn. Nhận ngay phản hồi ngữ pháp từng câu, từ giảng viên AI.</p>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleStartExercise}
              className="px-6 py-3 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Bắt đầu khởi tạo giáo án</span>
            </button>
          </div>
        </div>
      )}

      {/* Error message */}
      {errorMsg && (
        <div className="p-4 bg-red-50 text-red-700 rounded-2xl border border-red-100 text-xs flex gap-2 items-center">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
          <button onClick={handleStartExercise} className="ml-auto underline font-medium">Thử lại</button>
        </div>
      )}

      {/* Full-screen Loading stage */}
      {loading && (
        <div className="bg-white rounded-3xl p-12 border border-slate-150 shadow-sm flex flex-col items-center justify-center space-y-4 min-h-[350px]">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          <h3 className="text-sm font-semibold font-display text-slate-900">Soạn thảo bài học...</h3>
          <p className="text-xs text-slate-500 text-center max-w-sm leading-relaxed">{loadingTip}</p>
        </div>
      )}

      {/* Interactive exercise session active */}
      {sessionActive && exercise && (
        <div className="space-y-6">
          {/* Active Navigation Header */}
          <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Kỹ năng:</span>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold">{skill}</span>
              <span className="text-slate-300">|</span>
              <span className="font-semibold text-slate-500">Chủ đề:</span>
              <span className="text-slate-800 font-medium">{topic.split(" (")[0]}</span>
            </div>
            <button 
              onClick={handleEndSession}
              className="text-xs text-slate-400 hover:text-slate-600 font-medium px-3 py-1.5 rounded-lg hover:bg-slate-50"
            >
              Thoát ra học sau
            </button>
          </div>

          {/* 1. Multiple Choice (MCQ) Skill Area */}
          {exercise.type === "MCQ" && !isSessionFinished && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-150 shadow-xs space-y-6">
              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Câu hỏi {mcqIndex + 1}/{exercise.content.length}</span>
                  <span>Điểm bài thi: {mcqCorrectCount * 10} EXP</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${((mcqIndex + 1) / exercise.content.length) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Question Text */}
              <div className="space-y-3 bg-slate-50/50 p-6 rounded-2xl border border-slate-100 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block">Điền từ phù hợp</span>
                
                {/* Chinese Pinyin assistance */}
                {exercise.content[mcqIndex].pinyinQuestion && (
                  <p className="text-xs text-slate-400 font-mono italic">
                    {exercise.content[mcqIndex].pinyinQuestion}
                  </p>
                )}
                
                <h3 className="text-lg sm:text-xl font-semibold text-slate-950 font-display">
                  {exercise.content[mcqIndex].question}
                </h3>
                
                <p className="text-xs text-slate-400">
                  Nghĩa Tiếng Việt: {exercise.content[mcqIndex].translationQuestion || "Ẩn nghĩa để tư duy"}
                </p>

                <button 
                  onClick={() => speakText(exercise.content[mcqIndex].question.replace(/__+/g, "something"))}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>🔊 Phát âm mẫu</span>
                </button>
              </div>

              {/* Options lists */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {exercise.content[mcqIndex].options.map((opt: string, idx: number) => {
                  const isSelected = selectedOption === opt;
                  const isCorrect = opt === exercise.content[mcqIndex].correctAnswer;
                  
                  let cardStyle = "border-slate-200 hover:bg-slate-50";
                  if (isSelected && !isAnswerChecked) {
                    cardStyle = "border-indigo-600 bg-indigo-50/30 text-indigo-950 ring-1 ring-indigo-600";
                  } else if (isAnswerChecked) {
                    if (isCorrect) {
                      cardStyle = "border-emerald-600 bg-emerald-50/40 text-emerald-950 font-medium ring-1 ring-emerald-600";
                    } else if (isSelected) {
                      cardStyle = "border-orange-600 bg-orange-50/40 text-orange-950 ring-1 ring-orange-600";
                    } else {
                      cardStyle = "border-slate-100 opacity-60";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={isAnswerChecked}
                      onClick={() => handleOptionClick(opt)}
                      className={`text-left p-4 rounded-xl border text-xs sm:text-sm font-medium transition-all flex items-center justify-between ${cardStyle}`}
                    >
                      <span>{opt}</span>
                      {isAnswerChecked && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    </button>
                  );
                })}
              </div>

              {/* Explanation section */}
              {isAnswerChecked && (
                <div className="p-5 bg-indigo-50/50 rounded-2xl border border-indigo-100/50 space-y-2 animate-fade-in text-xs">
                  <div className="flex gap-2 items-center">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                    <span className="font-semibold text-indigo-900">
                      {selectedOption === exercise.content[mcqIndex].correctAnswer ? "Chính xác! (+10 EXP)" : "Hãy tham khảo giải thích sau"}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    {exercise.content[mcqIndex].explanation}
                  </p>
                </div>
              )}

              {/* Navigation Action */}
              <div className="flex justify-end">
                {!isAnswerChecked ? (
                  <button
                    disabled={!selectedOption}
                    onClick={handleMCQCheck}
                    className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-600 cursor-pointer"
                  >
                    Kiểm tra đáp án
                  </button>
                ) : (
                  <button
                    onClick={handleMCQNext}
                    className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    <span>{mcqIndex === exercise.content.length - 1 ? "Xem kết quả học" : "Câu tiếp theo"}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 2. Sentence Builder (Reading / Word scramble) */}
          {exercise.type === "SentenceBuilder" && !isSessionFinished && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-150 shadow-xs space-y-6">
              <span className="text-[10px] font-semibold text-indigo-600 uppercase tracking-widest block text-center">Xây dựng Câu Logic (Active Syntax Builder)</span>
              
              <div className="text-center space-y-2">
                <h3 className="text-base sm:text-lg font-semibold font-display text-slate-800">
                  Câu gốc cần khôi phục:
                </h3>
                <p className="text-lg font-bold text-slate-950 bg-slate-50 p-4 rounded-xl inline-block max-w-lg border border-slate-100">
                  "{exercise.content.vietnameseSentence}"
                </p>
              </div>

              {/* Composition workspace */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 block uppercase">Bản dịch của bạn:</label>
                <div className="min-h-[64px] bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-4 flex flex-wrap gap-2 items-center">
                  {userWords.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">Nhấp vào các mảnh từ vựng dưới đây để ghép thành câu đúng...</span>
                  ) : (
                    userWords.map((word, idx) => (
                      <button
                        key={idx}
                        disabled={builderExplanation}
                        onClick={() => handlePillClick(word, true)}
                        className="bg-indigo-600 text-white text-xs px-3 py-1.5 rounded-lg font-semibold hover:bg-red-500 hover:scale-95 transition-all text-center flex items-center gap-1"
                      >
                        <span>{word}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Slated Available Words list */}
              {!builderExplanation && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-400 block uppercase">Các mẩu từ vựng có sẵn:</label>
                  <div className="flex flex-wrap gap-2 p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                    {availableWords.map((word, idx) => (
                      <button
                        key={idx}
                        onClick={() => handlePillClick(word, false)}
                        className="bg-white border border-slate-200 text-slate-800 hover:border-indigo-600 text-xs px-3 py-1.5 rounded-lg font-semibold transition-all shadow-xs hover:-translate-y-0.5 active:translate-y-0 text-center"
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Explanations block */}
              {builderExplanation && (
                <div className="p-5 bg-indigo-50/50 rounded-2xl border border-indigo-100/50 space-y-4 animate-fade-in text-xs max-w-2xl mx-auto">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Đáp án gợi ý từ AI:</span>
                    <p className="text-sm font-semibold text-indigo-950 font-display flex items-center gap-2">
                      <span className="text-emerald-600">✓</span>
                      <span>{exercise.content.correctSentence}</span>
                    </p>
                    {exercise.content.pinyinSentence && (
                      <p className="font-mono text-slate-500 italic text-xs">{exercise.content.pinyinSentence}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Cơ chế ngữ pháp lý giải:</span>
                    <p className="text-slate-600 leading-relaxed">{exercise.content.explanation}</p>
                  </div>

                  <div className="pt-2">
                    <button 
                      onClick={() => speakText(exercise.content.correctSentence)}
                      className="inline-flex items-center gap-1 bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Nghe phát âm chuẩn</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                <button
                  disabled={builderExplanation || userWords.length === 0}
                  onClick={() => {
                    setAvailableWords([...exercise.content.words]);
                    setUserWords([]);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-30"
                >
                  Xóa làm lại
                </button>

                {!builderExplanation ? (
                  <button
                    disabled={userWords.length === 0}
                    onClick={handleScrambleCheck}
                    className="px-5 py-2.5 bg-slate-950 text-white rounded-xl text-xs font-semibold disabled:opacity-40 hover:bg-indigo-600"
                  >
                    Kiểm tra bố cục
                  </button>
                ) : (
                  <button
                    onClick={() => setIsSessionFinished(true)}
                    className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-slate-900 flex items-center gap-1"
                  >
                    <span>Hoàn thành bài tập</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 3. Listening Comprehension Stations */}
          {exercise.type === "Listening" && !isSessionFinished && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-150 shadow-xs space-y-6">
              <span className="text-[10px] font-semibold text-indigo-600 uppercase tracking-widest block text-center">Trạm Luyện Tai Phản Xạ Nghe Tương Tác</span>
              
              {/* Media Control Card */}
              <div className="bg-slate-900 text-white rounded-2xl p-5 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-indigo-500/10 text-indigo-400">
                  <Volume2 className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold">TẬP TRUNG TAI NGHE VÀO ÂM</h4>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">Nhấp nút bên dưới để nghe mô phỏng âm điệu từ người bản xứ AI. Hãy cố hiểu nghĩa trước khi mở xem script.</p>
                </div>

                <div className="flex gap-2 justify-center">
                  <button
                    onClick={() => speakText(exercise.content.listeningText)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 font-semibold hover:bg-indigo-500 text-xs rounded-xl shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>🔊 Nghe Phát Âm (Phổ thông)</span>
                  </button>

                  <button
                    onClick={() => setHidePassage(!hidePassage)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/15 text-xs font-medium rounded-xl"
                  >
                    {hidePassage ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{hidePassage ? "Xem lời bài nghe (Script)" : "Ẩn lời nghe"}</span>
                  </button>
                </div>
              </div>

              {/* Script disclosure (Visual aids) */}
              {!hidePassage && (
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-3 animate-fade-in text-xs max-w-2xl mx-auto">
                  <h4 className="font-semibold text-slate-800 uppercase text-[10px]">LỜI THOẠI BÀI NGHE</h4>
                  <div className="space-y-2">
                    <p className="text-base text-slate-950 font-medium leading-relaxed bg-white p-3 rounded-lg border border-slate-100">
                      {exercise.content.listeningText}
                    </p>
                    {exercise.content.pinyinText && (
                      <p className="font-mono text-xs italic text-slate-500">PHIÊN ÂM: {exercise.content.pinyinText}</p>
                    )}
                    <p className="text-slate-600 bg-emerald-50/50 p-2 text-xs rounded-lg border border-emerald-100/50">DỊCH NGHĨA: {exercise.content.translationText}</p>
                  </div>
                </div>
              )}

              {/* Comprehension MCQ questions */}
              <div className="space-y-6 pt-4 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">CÂU HỎI TRẮC NGHIỆM ĐỌC HIỂU</h4>
                
                <div className="space-y-6">
                  {exercise.content.questions.map((q: any, qIdx: number) => (
                    <div key={qIdx} className="space-y-3 p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                      <p className="text-xs sm:text-sm font-semibold font-display text-slate-900">
                        {qIdx + 1}. {q.question}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt: string, optIdx: number) => {
                          const isSelected = listeningAnswers[qIdx] === opt;
                          const isCorrect = opt === q.correctAnswer;
                          
                          let optStyle = "border-slate-200 bg-white hover:bg-slate-50";
                          if (isSelected && !listeningChecked) {
                            optStyle = "border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-600";
                          } else if (listeningChecked) {
                            if (isCorrect) {
                              optStyle = "border-emerald-600 bg-emerald-50 text-emerald-950 font-medium";
                            } else if (isSelected) {
                              optStyle = "border-orange-600 bg-orange-50 text-orange-950";
                            } else {
                              optStyle = "border-slate-100 opacity-60";
                            }
                          }

                          return (
                            <button
                              key={optIdx}
                              disabled={listeningChecked}
                              onClick={() => handleListeningAnswer(qIdx, opt)}
                              className={`text-left p-3 rounded-lg border text-xs font-medium transition-all ${optStyle}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      {listeningChecked && (
                        <p className="text-[11px] text-slate-500 leading-relaxed pl-2 border-l-2 border-indigo-200">
                          <span className="font-semibold text-slate-700">Giải thích AI:</span> {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Navigation Action */}
              <div className="flex justify-end pt-3 border-t border-slate-100">
                {!listeningChecked ? (
                  <button
                    disabled={Object.keys(listeningAnswers).length < exercise.content.questions.length}
                    onClick={handleListeningCheck}
                    className="px-5 py-2.5 bg-slate-950 text-white rounded-xl text-xs font-semibold disabled:opacity-40 hover:bg-indigo-600"
                  >
                    Nộp đáp án lý giải
                  </button>
                ) : (
                  <button
                    onClick={() => setIsSessionFinished(true)}
                    className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-slate-900"
                  >
                    Xem kết quả tổng quan
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 4. Creative Writing Coach (AI Interactive Grading) */}
          {exercise.type === "WritingCoach" && !isSessionFinished && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-150 shadow-xs space-y-6">
              <span className="text-[10px] font-semibold text-indigo-600 uppercase tracking-widest block text-center">Bàn hướng dẫn Viết học thuật & Sửa câu trực tiếp</span>
              
              {/* Task descriptions */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-3">
                <div className="flex gap-1.5 items-center">
                  <BookOpen className="w-4 h-4 text-indigo-500" />
                  <span className="text-xs font-bold text-slate-800 uppercase">Yêu cầu Đề Bài</span>
                </div>
                <p className="text-sm font-semibold text-slate-950 font-display leading-relaxed">
                  {exercise.content.prompt}
                </p>

                {/* Suggested vocab helper */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs text-slate-600">
                  <p className="font-semibold text-slate-700">Dàn ý & Gợi ý từ vựng cấu trúc khuyên dùng:</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {exercise.content.suggestedVocab.map((voc: string, idx: number) => (
                      <span key={idx} className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md font-medium font-mono text-[11px] border border-indigo-100">
                        {voc}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Mind-set guidelines */}
                {exercise.content.guideQuestions && (
                  <div className="space-y-1 text-xs text-slate-500 pt-1">
                    <p className="font-semibold text-slate-600">Câu hỏi định hướng bố cục:</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {exercise.content.guideQuestions.map((q: string, idx: number) => (
                        <li key={idx}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Composition editor */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Trình biên soạn soạn bài</label>
                  <span className="text-xs text-slate-400 font-mono">Đoạn văn tự do ({writingInput.length} kí tự)</span>
                </div>

                <textarea
                  rows={6}
                  value={writingInput}
                  onChange={(e) => setWritingInput(e.target.value)}
                  placeholder={`Hãy soạn bài đăng hoặc email học tại đây bằng tiếng ${language}...`}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm outline-none focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-sans leading-relaxed"
                />
              </div>

              {/* Controls */}
              <div className="flex justify-end pt-3">
                <button
                  disabled={!writingInput.trim() || evaluatingWriting}
                  onClick={handleWritingSubmit}
                  className="px-6 py-3 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-xs"
                >
                  {evaluatingWriting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Giảng viên AI đang chấm điểm...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Gợi ý nhận xét & Sửa câu trực tiếp</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Session Finished Recap state */}
          {isSessionFinished && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-150 shadow-sm max-w-3xl mx-auto space-y-6 text-center">
              <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
                <Award className="w-10 h-10 animate-bounce" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-display font-semibold text-slate-900">Chúc mừng bạn hoàn thành bài tập!</h3>
                <p className="text-xs text-slate-400">Bạn đã kích hoạt thành công dải liên kết phản xạ thần kinh của não bộ.</p>
              </div>

              {/* Score indicator */}
              <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="space-y-0.5 border-r border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400">EXP Hoàn Thành</span>
                  <p className="text-2xl font-bold text-indigo-600">+{sessionPointsEarned} EXP</p>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Độ chuẩn xác</span>
                  <p className="text-2xl font-bold text-slate-800">
                    {exercise.type === "MCQ" ? `${Math.round((mcqCorrectCount / exercise.content.length) * 100)}%` : "AI Verify"}
                  </p>
                </div>
              </div>

              {/* Dynamic rendering of detailed AI feedback in Writing selection */}
              {exercise.type === "WritingCoach" && writingFeedback && (
                <div className="text-left bg-slate-50/50 p-5 rounded-2xl border border-slate-150 space-y-6 text-xs max-w-2xl mx-auto animate-fade-in">
                  <div className="flex justify-between items-center">
                    <h4 className="font-semibold text-slate-900 border-b pb-1">Phiếu Đánh Giá Chấm Điểm Viết Học Thuật</h4>
                    <span className="px-3 py-1 bg-amber-50 text-amber-700 font-bold border border-amber-100 rounded-lg text-sm">Điểm: {writingFeedback.score}/10</span>
                  </div>

                  {/* General comment */}
                  <div className="space-y-1">
                    <span className="font-bold text-slate-400 uppercase text-[9px]">Bản phân tích tổng quan:</span>
                    <p className="text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-100">{writingFeedback.generalFeedback}</p>
                  </div>

                  {/* High quality correction matrix */}
                  {writingFeedback.corrections && writingFeedback.corrections.length > 0 ? (
                    <div className="space-y-2">
                      <span className="font-bold text-slate-400 uppercase text-[9px] text-red-500">Các lỗi đã phát hiện & Hướng tu chỉnh:</span>
                      <div className="space-y-3">
                        {writingFeedback.corrections.map((corr: any, ix: number) => (
                          <div key={ix} className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                            <p className="text-red-600 line-through">Lỗi của bạn: "{corr.original}"</p>
                            <p className="text-emerald-700 font-semibold">AI định hướng sửa: "{corr.corrected}"</p>
                            <p className="text-slate-500 italic mt-1 pl-2 border-l-2 border-indigo-200">Nguyên do ngữ pháp: {corr.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 text-center font-medium">
                      ✓ Tuyệt vời! Bạn không mắc một lỗi chính tả hay ngữ pháp cơ bản nào đáng lo ngại.
                    </div>
                  )}

                  {/* Model writing option */}
                  <div className="space-y-1 pt-1.5">
                    <div className="flex justify-between">
                      <span className="font-bold text-slate-400 uppercase text-[9px] text-indigo-600">Văn mẫu nâng cấp lưu loát của AI:</span>
                      <button 
                        onClick={() => speakText(writingFeedback.improvedVersion)}
                        className="text-[10px] text-indigo-600 font-medium"
                      >
                        🔊 Nghe bài mẫu
                      </button>
                    </div>
                    <div className="bg-indigo-50/20 p-4 border border-indigo-150 rounded-xl space-y-2">
                      <p className="text-indigo-950 font-medium leading-relaxed">{writingFeedback.improvedVersion}</p>
                      {writingFeedback.improvedPinyin && (
                        <p className="font-mono text-slate-500 italic">{writingFeedback.improvedPinyin}</p>
                      )}
                    </div>
                  </div>

                  {/* Praising */}
                  {writingFeedback.greatPhrasesUsed && writingFeedback.greatPhrasesUsed.length > 0 && (
                    <div className="space-y-1">
                      <span className="font-bold text-slate-400 uppercase text-[9px] text-emerald-600">Các cụm từ hay, tinh chọn bạn đã dùng tốt:</span>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                        {writingFeedback.greatPhrasesUsed.map((phrase: string, idx: number) => (
                          <li key={idx}>{phrase}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* CTA buttons */}
              <div className="flex gap-4 justify-center pt-2">
                <button
                  onClick={handleStartExercise}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Tiếp tục học cùng AI (Chủ đề cũ)</span>
                </button>
                
                <button
                  onClick={handleEndSession}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Đổi kỹ năng học khác
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
