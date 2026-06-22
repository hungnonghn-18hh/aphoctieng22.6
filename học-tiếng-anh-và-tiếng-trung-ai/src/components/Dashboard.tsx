import React, { useState, useEffect } from "react";
import { Language, Level, Skill, LearnProgress, SavedWord } from "../types";
import { 
  Users, BookOpen, Award, CheckCircle2, Flame, RefreshCcw, ArrowRight, Sparkles, BookMarked, BrainCircuit, Plus, Gamepad2, Trophy, HelpCircle, Star, Target, ShieldCheck
} from "lucide-react";
import { ENGLISH_PATHS, CHINESE_PATHS, LearningPath } from "../data/learningPaths";

interface DashboardProps {
  level: Level;
  setLevel: (lvl: Level) => void;
  targetLang: Language;
  setTargetLang: (lang: Language) => void;
  streak: number;
  points: number;
  progress: LearnProgress;
  savedWordsCount: number;
  onNavigate: (tab: string) => void;
  onRefreshWords: () => void;
  userId: string | null;
  onAddExp: (amount: number) => void;
  userCoins: number;
}

export default function Dashboard({
  level,
  setLevel,
  targetLang,
  setTargetLang,
  streak,
  points,
  progress,
  savedWordsCount,
  onNavigate,
  onRefreshWords,
  userId,
  onAddExp,
  userCoins
}: DashboardProps) {
  // Local list of prebuilt course paths
  const paths = targetLang === Language.ENGLISH ? ENGLISH_PATHS : CHINESE_PATHS;
  const [selectedPathCategory, setSelectedPathCategory] = useState("Tất cả");

  // Avatar picker states
  const [currentAvatarIdx, setCurrentAvatarIdx] = useState(() => {
    return parseInt(localStorage.getItem("lingua_avatar_index") || "0", 10);
  });
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const avatars = [
    { emoji: "🐱", name: "Mèo Mun Chăm Học", desc: "Bạn đồng hành chăm chỉ số một" },
    { emoji: "🐼", name: "Gấu Trúc Hanyu", desc: "Phát âm thanh điệu mượt mà" },
    { emoji: "🦅", name: "Đại bàng IELTS", desc: "Bay cao cùng dải điểm 8.5" },
    { emoji: "🦊", name: "Cáo Nhỏ Phản Xạ", desc: "Phản xạ nhanh trí thông minh" },
    { emoji: "🦖", name: "Khủng long Hack từ", desc: "Ghi nhớ hàng ngàn cấu trúc cổ" },
  ];

  const handleSelectAvatar = (idx: number) => {
    setCurrentAvatarIdx(idx);
    localStorage.setItem("lingua_avatar_index", idx.toString());
    setShowAvatarPicker(false);
    onAddExp(5);
  };

  // Retrieve countdown settings
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [examDate, setExamDate] = useState(() => localStorage.getItem("lingua_exam_date") || "");

  useEffect(() => {
    // Listen to changes in localStorage
    const updateCountdown = () => {
      const savedDate = localStorage.getItem("lingua_exam_date") || "";
      setExamDate(savedDate);
      if (savedDate) {
        const today = new Date();
        const target = new Date(savedDate);
        const diffTime = target.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        setDaysLeft(diffDays > 0 ? diffDays : 0);
      } else {
        setDaysLeft(null);
      }
    };
    
    updateCountdown();
    window.addEventListener("storage", updateCountdown);
    return () => window.removeEventListener("storage", updateCountdown);
  }, []);

  // Quick category filters from luyentu.com
  const categories = targetLang === Language.ENGLISH 
    ? ["Tất cả", "THPT", "Sách IELTS", "Người nổi tiếng khuyên dùng"]
    : ["Tất cả", "HSK", "Giao tiếp"];

  const filteredPaths = selectedPathCategory === "Tất cả"
    ? paths
    : paths.filter(p => p.category === selectedPathCategory);

  // Quick stats calculations
  const totalGoal = progress.dailyGoal;
  const progressPercent = Math.min(Math.round((progress.pointsToday / totalGoal) * 100), 100);

  // Active weekday array for Orange-Red Streak Card
  const listDays = [
    { label: "T3", day: 2, current: true, learned: true },
    { label: "T4", day: 3, current: false, learned: true },
    { label: "T5", day: 4, current: false, learned: streak > 1 },
    { label: "T6", day: 5, current: false, learned: streak > 2 },
    { label: "T7", day: 6, current: false, learned: streak > 3 },
    { label: "CN", day: 0, current: false, learned: streak > 4 },
    { label: "T2", day: 1, current: false, learned: false }
  ];

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      
      {/* 2-Column top header: Study Partner Banner + Orange Streak Fire Card */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        
        {/* Banner with mascot - 3/5 width */}
        <div className="md:col-span-3 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row items-center gap-5 relative overflow-hidden transition-all hover:border-slate-350 bg-radial-gradient">
          <div className="relative shrink-0">
            <button 
              id="avatar_picker_trigger"
              onClick={() => setShowAvatarPicker(true)}
              className="w-20 h-20 bg-slate-50 border border-slate-200 rounded-full flex flex-col items-center justify-center text-4xl shadow-inner transition-transform hover:scale-105 cursor-pointer group"
              title="Nhấp để đổi ảnh đại diện học tập"
            >
              <span>{avatars[currentAvatarIdx].emoji}</span>
              <span className="absolute bottom-0 bg-slate-850 text-white font-bold text-[8px] px-1 py-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                Đổi ảnh
              </span>
            </button>
          </div>

          <div className="space-y-1.5 flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-1 bg-indigo-50 border border-indigo-100/60 px-2.5 py-0.5 rounded-full text-[10px] text-indigo-700 font-extrabold uppercase">
              <Sparkles className="w-3.5 h-3.5 fill-indigo-100" />
              <span>Đại Sứ AI: {avatars[currentAvatarIdx].name}</span>
            </div>
            
            <h1 className="text-base sm:text-lg font-black text-slate-800 font-display">
              Chào ngày mới học tập đầy hứa hẹn!
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Bạn đồng hành khuyên bạn nên ôn tập ít nhất 5 Flashcards hôm nay để ghi nhớ vĩnh viễn cấu trúc khó.
            </p>

            <button 
              onClick={() => setShowAvatarPicker(true)}
              className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center justify-center sm:justify-start gap-1"
            >
              <span>🧩 Nhấp để chọn ảnh đại diện học tập từ thư viện</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Orange-Red Streak Fire Widget - 2/5 width */}
        <div className="md:col-span-2 bg-gradient-to-br from-orange-500 to-red-600 text-white rounded-3xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1">
              <Flame className="w-4 h-4 text-yellow-300 fill-yellow-300 animate-bounce" />
              <span className="text-[10px] font-black tracking-wider uppercase opacity-90">CHUỖI NGÀY HỌC LIÊN TIẾP</span>
            </div>
            <span className="text-[10px] bg-white/20 border border-white/20 px-2 py-0.5 rounded-full font-bold">
              +15 EXP Bonus
            </span>
          </div>

          <div className="my-3">
            <div className="text-3xl font-black font-display tracking-tight flex items-baseline gap-1">
              <span>{streak} Ngày</span>
            </div>
            <p className="text-[10px] text-orange-100 font-medium mt-0.5">
              {streak > 1 ? "Tuyệt vời, giữ vững ngọn lửa cùng luyentu.com!" : "Học một ít mỗi ngày để tạo thói quen lâu dài."}
            </p>
          </div>

          <div className="grid grid-cols-7 gap-1 pt-1.5 border-t border-white/10 text-center">
            {listDays.map((d) => (
              <div key={d.label} className="space-y-1">
                <div className={`text-[9px] font-bold ${d.current ? "text-yellow-300" : "text-orange-100"}`}>
                  {d.label}
                </div>
                <div className="flex justify-center">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black border transition-all ${
                    d.learned 
                      ? "bg-yellow-300 border-yellow-300 text-orange-900" 
                      : "bg-orange-600/40 border-orange-500 text-orange-300"
                  }`}>
                    ✓
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Avatar Picker Modal */}
      {showAvatarPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-5 border border-slate-100 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-extrabold text-sm text-slate-800">CHỌN NGƯỜI ĐỒNG HÀNH AI</h3>
              <button 
                onClick={() => setShowAvatarPicker(false)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 font-black text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {avatars.map((av, idx) => (
                <div
                  key={av.name}
                  onClick={() => handleSelectAvatar(idx)}
                  className={`p-3 rounded-2xl border transition-all flex items-center gap-3.5 cursor-pointer hover:border-indigo-500 hover:bg-slate-50 ${
                    currentAvatarIdx === idx ? "border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500/20" : "border-slate-200"
                  }`}
                >
                  <span className="text-3xl shrink-0">{av.emoji}</span>
                  <div>
                    <h4 className="text-xs font-black text-slate-800">{av.name}</h4>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{av.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Top statistics indicators matching the screen */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4.5 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Tổng số từ</span>
            <div className="text-xl font-bold text-slate-800 font-display">{savedWordsCount} từ</div>
            <p className="text-[9px] text-slate-400 font-medium">Lưu trữ thông minh</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center text-lg">
            📚
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4.5 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Đang học thuộc</span>
            <div className="text-xl font-bold text-slate-800 font-display">
              {savedWordsCount > 0 ? Math.ceil(savedWordsCount * 0.4) : 0} từ
            </div>
            <p className="text-[9px] text-slate-400 font-medium">Khoảng cách Spaced Repetition</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center text-lg">
            🧠
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4.5 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Tốc độ hoàn thành</span>
            <div className="text-xl font-bold text-slate-800 font-display">{progressPercent}%</div>
            <p className="text-[9px] text-slate-400 font-medium">Chỉ tiêu hằng ngày</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center text-lg">
            📈
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4.5 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Cấp bậc học viên</span>
            <div className="text-xl font-bold text-indigo-600 font-display">LEVEL {Math.floor(points / 300) + 1}</div>
            <p className="text-[9px] text-indigo-400 font-semibold uppercase">{targetLang === Language.ENGLISH ? "English Scholar" : "Chữ Hán Môn đồ"}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center text-lg">
            👑
          </div>
        </div>
      </div>

      {/* Truycập nhanh section - Quick Access Box List matches layout */}
      <div className="space-y-2">
        <h3 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest block">TRUY CẬP NHANH CHỨC NĂNG</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div 
            onClick={() => onNavigate("notebook")}
            className="p-4 bg-white border border-slate-250/60 rounded-2xl flex items-center justify-between transition-all hover:bg-sky-50/50 hover:border-sky-300 hover:shadow-xs cursor-pointer group"
          >
            <div>
              <h4 className="text-xs font-black text-slate-800">Thêm từ vựng</h4>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Tạo từ vựng cá nhân</p>
            </div>
            <span className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center text-xs font-black justify-self-end group-hover:scale-105 transition-transform">+</span>
          </div>

          <div 
            onClick={() => onNavigate("practice")}
            className="p-4 bg-white border border-slate-250/60 rounded-2xl flex items-center justify-between transition-all hover:bg-orange-50/40 hover:border-orange-300 hover:shadow-xs cursor-pointer group"
          >
            <div>
              <h4 className="text-xs font-black text-slate-800">Luyện tập âm</h4>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Flashcard & Games</p>
            </div>
            <span className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center text-xs group-hover:scale-105 transition-transform">⚡</span>
          </div>

          <div 
            onClick={() => onNavigate("rankings")}
            className="p-4 bg-white border border-slate-250/60 rounded-2xl flex items-center justify-between transition-all hover:bg-amber-50/40 hover:border-amber-300 hover:shadow-xs cursor-pointer group"
          >
            <div>
              <h4 className="text-xs font-black text-slate-800">Xếp hạng học</h4>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Xem bảng điểm</p>
            </div>
            <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-xs group-hover:scale-105 transition-transform">🏆</span>
          </div>

          <div 
            onClick={() => alert("👥 Nhóm hỗ trợ Zalo/Facebook đã sẵn sàng hoạt động tại địa chỉ: fb.com/luyentudotcom")}
            className="p-4 bg-white border border-slate-250/60 rounded-2xl flex items-center justify-between transition-all hover:bg-indigo-50/40 hover:border-indigo-300 hover:shadow-xs cursor-pointer group"
          >
            <div>
              <h4 className="text-xs font-black text-slate-800">Cộng đồng</h4>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Nhấp Zalo / Facebook</p>
            </div>
            <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs group-hover:scale-105 transition-transform">💬</span>
          </div>
        </div>
      </div>

      {/* Learning Path Courses embedded inside dashboard matching luyentu.com */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="space-y-1">
            <h3 className="font-extrabold text-sm text-slate-800 tracking-tight font-display flex items-center gap-1.5 uppercase">
              <Target className="w-4.5 h-4.5 text-emerald-600" />
              <span>Chương trình lộ trình ôn thi ({paths.length})</span>
            </h3>
            <p className="text-[10.5px] text-slate-450 font-medium">Bấm khám phá chi tiết từng lộ trình ôn thi then chốt cho riêng không gian của bạn</p>
          </div>
          <button 
            onClick={() => onNavigate("decks")}
            className="text-[11px] font-black text-indigo-600 hover:underline flex items-center gap-1 shrink-0 bg-indigo-50 px-2.5 py-1 rounded"
          >
            <span>Bộ từ vựng chi tiết</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Categories filters for paths */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-b border-slate-100 pb-3">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedPathCategory(cat)}
              className={`px-3 py-1 text-[10px] font-extrabold transition-all rounded-full border uppercase ${
                selectedPathCategory === cat
                  ? "bg-emerald-600 border-emerald-600 text-white"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100/50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 pt-2">
          {filteredPaths.slice(0, 3).map((p) => (
            <div
              key={p.id}
              onClick={() => onNavigate("decks")}
              className="p-4 bg-slate-50 hover:bg-white border border-slate-150 hover:border-emerald-500/40 hover:shadow-xs rounded-2xl cursor-pointer transition-all space-y-3.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[9px] font-bold text-slate-400">
                  <span className="uppercase">{p.category}</span>
                  <span>{p.sub_count}</span>
                </div>
                <h4 className="text-xs font-black text-slate-850 line-clamp-1">{p.title}</h4>
                <p className="text-[10.5px] leading-relaxed text-slate-500 line-clamp-2">{p.description}</p>
              </div>

              <div className="pt-2.5 border-t border-slate-200/50 flex items-center justify-between text-[10px]">
                <span className="font-bold text-slate-400">ĐỘ KHÓ: {p.difficulty}/5</span>
                <span className="font-bold text-indigo-600 hover:underline">Học ngay &gt;</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {examDate && daysLeft !== null && (
        <div className="p-4.5 bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-100 rounded-3xl flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[9px] bg-red-100 text-red-800 px-2.5 py-0.5 rounded-full font-black uppercase">ĐỒNG HỒ ĐẾM NGƯỢC THI CỬ</span>
            <div className="text-xs font-bold text-red-950">
              Chỉ còn <span className="text-red-600 font-extrabold">{daysLeft} ngày</span> nữa là đến ngày thi chính thức của bạn ({examDate})!
            </div>
          </div>
          <button 
            onClick={() => onNavigate("settings")}
            className="bg-red-600 text-white text-[10px] font-black px-4 py-2 rounded-xl border border-red-500/30 hover:bg-red-700 cursor-pointer text-center shrink-0"
          >
            Sửa ngày thi
          </button>
        </div>
      )}

    </div>
  );
}
