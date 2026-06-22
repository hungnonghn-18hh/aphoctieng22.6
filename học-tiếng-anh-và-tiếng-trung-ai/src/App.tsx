import React, { useState, useEffect } from "react";
import { supabase, fetchWords, fetchProfile, updateProfile, VocabularyWord } from "./supabaseClient";
import { Level } from "./types";
import AuthTab from "./components/AuthTab";
import Dashboard from "./components/Dashboard";
import StoreTab from "./components/StoreTab";
import SettingsTab from "./components/SettingsTab";
import RankingsTab from "./components/RankingsTab";
import VocabularySkill from "./components/VocabularySkill";
import ListeningSkill from "./components/ListeningSkill";
import SpeakingSkill from "./components/SpeakingSkill";
import ReadingSkill from "./components/ReadingSkill";
import WritingSkill from "./components/WritingSkill";
import TranslationSkill from "./components/TranslationSkill";
import { 
  BookOpen, Sparkles, User, Award, Layers, LogOut, 
  Home, BookMarked, Coins, Trophy, Settings, Menu, Flame, LogIn,
  Volume2, Mic, FileText, Edit, Globe, Activity
} from "lucide-react";

export default function App() {
  // 1. Language space ("English" or "Chinese") - completely separated
  const [targetLang, setTargetLang] = useState<"English" | "Chinese">(() => {
    return (localStorage.getItem("lingua_target_lang") as "English" | "Chinese") || "English";
  });

  // 2. Active Tab Router - default to dashboard directly to experience first!
  const [activeTab, setActiveTab] = useState<"auth" | "dashboard" | "vocabulary" | "listening" | "speaking" | "reading" | "writing" | "translation" | "store" | "rankings" | "settings">("dashboard");

  // 3. User session from Supabase Auth
  const [sessionUser, setSessionUser] = useState<any>(null);

  // 4. Vocabulary local/cloud cache state
  const [savedWords, setSavedWords] = useState<VocabularyWord[]>([]);

  // 5. XP points tracker
  const [exp, setExp] = useState<number>(() => {
    const saved = localStorage.getItem("lingua_user_xp");
    return saved ? parseInt(saved, 10) : 120; // 120 XP default matching premium profile
  });

  // 6. Coin balance
  const [userCoins, setUserCoins] = useState<number>(() => {
    const saved = localStorage.getItem("lingua_user_coins");
    return saved ? parseInt(saved, 10) : 110; // 110 Gold coins matching Image 3 precisely
  });

  // 7. Exam target check date and display name
  const [displayName, setDisplayName] = useState(() => {
    return localStorage.getItem("lingua_display_name") || "Học viên xuất sắc";
  });

  useEffect(() => {
    const updateHeaderProfile = () => {
      const savedName = localStorage.getItem("lingua_display_name");
      if (savedName) setDisplayName(savedName);
    };
    updateHeaderProfile();
    window.addEventListener("storage", updateHeaderProfile);
    return () => window.removeEventListener("storage", updateHeaderProfile);
  }, []);

  // Track active language to localStorage
  useEffect(() => {
    localStorage.setItem("lingua_target_lang", targetLang);
  }, [targetLang]);

  // Track XP to localStorage
  useEffect(() => {
    localStorage.setItem("lingua_user_xp", exp.toString());
  }, [exp]);

  // Track Coins to localStorage
  useEffect(() => {
    localStorage.setItem("lingua_user_coins", userCoins.toString());
  }, [userCoins]);

  // Listen to Supabase authorization status shifts
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setSessionUser(session.user);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch words and user profile whenever user session changes or on refresh/words modification
  const loadWords = async () => {
    try {
      const words = await fetchWords(sessionUser?.id || null);
      setSavedWords(words);
    } catch (err) {
      console.error("Failed to load vocabulary words:", err);
    }
  };

  const loadProfileData = async () => {
    try {
      const profile = await fetchProfile(sessionUser?.id || null);
      if (profile) {
        if (profile.xp !== undefined) setExp(profile.xp);
        if (profile.coins !== undefined) setUserCoins(profile.coins);
        if (profile.display_name) {
          setDisplayName(profile.display_name);
          localStorage.setItem("lingua_display_name", profile.display_name);
        }
        if (profile.exam_date) {
          localStorage.setItem("lingua_exam_date", profile.exam_date);
          window.dispatchEvent(new Event("storage"));
        }
      }
    } catch (err) {
      console.error("Failed to fetch user profile:", err);
    }
  };

  useEffect(() => {
    loadWords();
    loadProfileData();
  }, [sessionUser]);

  const handleAddExp = async (amount: number) => {
    setExp((prev) => {
      const newXp = prev + amount;
      if (sessionUser?.id) {
        updateProfile(sessionUser.id, { xp: newXp });
      }
      return newXp;
    });
  };

  const handleSetUserCoins = (newVal: number | ((prev: number) => number)) => {
    setUserCoins((prev) => {
      const finalVal = typeof newVal === "function" ? newVal(prev) : newVal;
      if (sessionUser?.id) {
        updateProfile(sessionUser.id, { coins: finalVal });
      }
      return finalVal;
    });
  };

  const handleGlobalLogout = async () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith("sb-") || key.includes("supabase"))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));

      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn("Supabase sign out error:", err);
      }

      setSessionUser(null);
      const words = await fetchWords(null);
      setSavedWords(words);

      // Floating toast notification
      const alertBubble = document.createElement("div");
      alertBubble.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-slate-700 animate-bounce transition-all";
      alertBubble.innerText = "👋 Đăng xuất thành công!";
      document.body.appendChild(alertBubble);
      setTimeout(() => alertBubble.remove(), 1500);
    } catch (err) {
      console.error("Global log out error:", err);
    }
  };

  // Compute dynamic stats representation for dashboard
  const mockProgress = {
    dailyGoal: 100,
    pointsToday: exp > 100 ? (exp % 100) : 45,
    completedExercises: savedWords.length > 0 ? Math.ceil(savedWords.length * 0.5) : 1,
    totalExercises: 5,
    skillsProgress: {
      Vocabulary: Math.min(savedWords.length * 15 + 15, 120),
      Grammar: Math.min(Math.ceil(savedWords.length * 8) + 12, 100),
      Reading: Math.min(Math.ceil(savedWords.length * 10) + 20, 80),
      Listening: Math.min(Math.ceil(savedWords.length * 12) + 15, 90),
      Writing: Math.min(Math.ceil(savedWords.length * 6) + 10, 60),
    } as any,
    history: [
      { date: "06/18", points: 20, completedCount: 1 },
      { date: "06/19", points: 45, completedCount: 2 },
      { date: "06/20", points: 15, completedCount: 1 },
      { date: "06/21", points: 60, completedCount: 3 },
      { date: "06/22", points: exp % 100 || 45, completedCount: savedWords.length || 2 },
    ]
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-indigo-100 antialiased">
      
      {/* 1. Header Navigation System */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/85 backdrop-blur-md bg-white/95 shadow-xs">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          
          {/* Logo Brandmark: luyentu.com styled */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab("dashboard")}>
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black font-display shadow-md shadow-indigo-100 text-lg">
              L
            </div>
            <div>
              <span className="text-base font-black tracking-tight text-slate-800 font-display">luyentu.com</span>
              <span className="ml-1.5 px-2 py-0.5 rounded bg-indigo-50 text-indigo-600 text-[9px] font-bold uppercase tracking-wider border border-indigo-100">AI</span>
            </div>
          </div>

          {/* Independent Dual Language Zones Switcher - Strictly Separated */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              id="lang_en_btn"
              onClick={() => setTargetLang("English")}
              className={`flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                targetLang === "English"
                  ? "bg-white text-slate-800 shadow-sm border border-slate-200/40"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>🇺🇸</span>
              <span>English</span>
            </button>
            <button
              id="lang_zh_btn"
              onClick={() => setTargetLang("Chinese")}
              className={`flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                targetLang === "Chinese"
                  ? "bg-white text-slate-800 shadow-sm border border-slate-200/40"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>🇨🇳</span>
              <span>中文</span>
            </button>
          </div>

          {/* Right Header Statuses (Points & Gold counter & Display Name) */}
          <div className="flex items-center gap-2.5">
            
            {/* Wallet coins and EXP badges */}
            <div className="hidden sm:flex items-center gap-2">
              <div 
                onClick={() => setActiveTab("store")}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-full border border-amber-100 text-xs font-bold font-mono cursor-pointer shadow-xs"
                title="Số dư xu tích lũy"
              >
                <Coins className="w-4 h-4 text-amber-500 fill-amber-300 animate-pulse" />
                <span>{userCoins} vàng</span>
              </div>
              <div className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100 text-xs font-bold font-mono">
                <Award className="w-4 h-4 text-indigo-600 fill-indigo-200" />
                <span>{exp} XP</span>
              </div>
            </div>

            {/* Quick account lookup */}
            <div className="flex items-center gap-2">
              {sessionUser ? (
                <>
                  <div className="hidden md:flex flex-col items-end text-right border-l pl-3 border-slate-200">
                    <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Học sinh</span>
                    <span className="text-xs text-slate-700 font-extrabold max-w-[120px] truncate">
                      {displayName}
                    </span>
                  </div>
                  
                  <button
                    id="global_header_logout_btn"
                    onClick={handleGlobalLogout}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100/60 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
                    title="Đăng xuất tài khoản ngay"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <button
                  id="global_header_login_btn"
                  onClick={() => setActiveTab("auth")}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-extrabold transition-all active:scale-95 cursor-pointer shadow-md shadow-indigo-100"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Đăng nhập</span>
                </button>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* 2. Responsive Main Layout Struct */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          
          {/* Left Sidebar: Sticky Navigation Rail (Hidden on Mobile) */}
          <aside className="hidden lg:col-span-1 bg-white border border-slate-200 rounded-3xl p-5 flex flex-col gap-6 h-fit lg:sticky lg:top-22 shadow-xs">
            <div>
              <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3.5">Phân khu học tập khoa học</h3>
              <nav className="space-y-1">
                
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "dashboard"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <Home className="w-4.5 h-4.5" />
                  <span>Tổng quan (Dashboard)</span>
                </button>

                <button
                  onClick={() => setActiveTab("vocabulary")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "vocabulary"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <BookMarked className="w-4.5 h-4.5" />
                  <span>Trí nhớ từ vựng (Vocabulary)</span>
                </button>

                <button
                  onClick={() => setActiveTab("listening")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "listening"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <Volume2 className="w-4.5 h-4.5" />
                  <span>Luyện Nghe (Listening)</span>
                </button>

                <button
                  onClick={() => setActiveTab("speaking")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "speaking"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <Mic className="w-4.5 h-4.5" />
                  <span>Luyện Nói (Speaking)</span>
                </button>

                <button
                  onClick={() => setActiveTab("reading")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "reading"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <FileText className="w-4.5 h-4.5" />
                  <span>Luyện Đọc (Reading)</span>
                </button>

                <button
                  onClick={() => setActiveTab("writing")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "writing"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <Edit className="w-4.5 h-4.5" />
                  <span>Luyện Viết (Writing)</span>
                </button>

                <button
                  onClick={() => setActiveTab("translation")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "translation"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <Globe className="w-4.5 h-4.5" />
                  <span>Luyện Dịch (Translation)</span>
                </button>

                {/* Separater */}
                <div className="border-t border-slate-100 my-2 pt-2"></div>

                <button
                  onClick={() => setActiveTab("store")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "store"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  <span>Cửa hàng gold</span>
                </button>

                <button
                  onClick={() => setActiveTab("rankings")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "rankings"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <Trophy className="w-4 h-4" />
                  <span>Vinh danh (Rank)</span>
                </button>

                <button
                  onClick={() => setActiveTab("settings")}
                  className={`w-full flex items-center gap-2.5 p-3 rounded-2xl text-left text-xs font-extrabold transition-all border cursor-pointer ${
                    activeTab === "settings"
                      ? "bg-indigo-50/80 text-indigo-900 border-indigo-100 font-black shadow-inner"
                      : "hover:bg-slate-50 text-slate-500 border-transparent"
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>Cá nhân</span>
                </button>

              </nav>
            </div>

            {/* Space configuration status */}
            <div className="border-t border-slate-100 pt-3.5 bg-slate-50/50 p-4 rounded-2xl">
              <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-emerald-500" />
                <span>Không gian: {targetLang === "English" ? "🇺🇸 English" : "🇨🇳 Hán Ngữ"}</span>
              </h4>
              <div className="space-y-1.5 text-[10.5px]">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-semibold">Kho từ vựng:</span>
                  <span className="font-extrabold text-slate-800 font-mono">
                    {savedWords.filter((w) => w.language === targetLang).length} từ
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-semibold">Nghe chuẩn:</span>
                  <span className="text-indigo-600 font-bold uppercase text-[9px] bg-indigo-50 px-1 rounded border">Chrome TTS</span>
                </div>
              </div>
            </div>

            {/* Quick Helper Tip */}
            <div className="p-4 bg-slate-900 text-white rounded-2xl shadow-sm">
              <p className="text-[9px] text-indigo-300 font-black uppercase tracking-wider mb-1">
                📌 GỢI Ý CHUYÊN GIA
              </p>
              <p className="text-[10px] leading-relaxed text-slate-350 font-semibold">
                Sử dụng thanh chọn ngôn ngữ {targetLang === "English" ? "🇺🇸 English" : "🇨🇳 中文"} ở đầu trang để phân bổ không gian thuật ngữ riêng biệt.
              </p>
            </div>
          </aside>

          {/* Active Client Area Content panel */}
          <main className="col-span-1 lg:col-span-3 min-h-96">
            
            {activeTab === "dashboard" && (
              <Dashboard
                level={targetLang === "English" ? Level.INTERMEDIATE : Level.BEGINNER}
                setLevel={() => {}}
                targetLang={targetLang}
                setTargetLang={(lang) => setTargetLang(lang as any)}
                streak={3}
                points={exp}
                progress={mockProgress}
                savedWordsCount={savedWords.filter(w => w.language === targetLang).length}
                onNavigate={(tab) => {
                  if (tab === "decks" || tab === "notebook" || tab === "practice") {
                    setActiveTab("vocabulary");
                  } else {
                    setActiveTab(tab as any);
                  }
                }}
                onRefreshWords={loadWords}
                userId={sessionUser?.id || null}
                onAddExp={handleAddExp}
                userCoins={userCoins}
              />
            )}

            {activeTab === "vocabulary" && (
              <VocabularySkill
                userId={sessionUser?.id || null}
                targetLang={targetLang}
                savedWords={savedWords}
                onAddExp={handleAddExp}
                onRefreshWords={loadWords}
                onBack={() => setActiveTab("dashboard")}
              />
            )}

            {activeTab === "listening" && (
              <ListeningSkill
                userId={sessionUser?.id || null}
                targetLang={targetLang}
                onAddExp={handleAddExp}
                onBack={() => setActiveTab("dashboard")}
              />
            )}

            {activeTab === "speaking" && (
              <SpeakingSkill
                userId={sessionUser?.id || null}
                targetLang={targetLang}
                onAddExp={handleAddExp}
                onBack={() => setActiveTab("dashboard")}
              />
            )}

            {activeTab === "reading" && (
              <ReadingSkill
                userId={sessionUser?.id || null}
                targetLang={targetLang}
                onAddExp={handleAddExp}
                onBack={() => setActiveTab("dashboard")}
              />
            )}

            {activeTab === "writing" && (
              <WritingSkill
                userId={sessionUser?.id || null}
                targetLang={targetLang}
                onAddExp={handleAddExp}
                onBack={() => setActiveTab("dashboard")}
              />
            )}

            {activeTab === "translation" && (
              <TranslationSkill
                userId={sessionUser?.id || null}
                targetLang={targetLang}
                onAddExp={handleAddExp}
                onBack={() => setActiveTab("dashboard")}
              />
            )}

            {activeTab === "store" && (
              <StoreTab
                userCoins={userCoins}
                setUserCoins={handleSetUserCoins}
                userEmail={sessionUser?.email}
                onAddExp={handleAddExp}
              />
            )}

            {activeTab === "rankings" && (
              <RankingsTab
                userXp={exp}
                userEmail={sessionUser?.email}
                targetLang={targetLang}
                userId={sessionUser?.id || null}
              />
            )}

            {activeTab === "settings" && (
              <SettingsTab
                userId={sessionUser?.id || null}
                userEmail={sessionUser?.email}
                targetLang={targetLang}
                onAddExp={handleAddExp}
                onRefreshWords={loadWords}
              />
            )}

            {activeTab === "auth" && (
              <AuthTab
                onSessionChange={(user) => setSessionUser(user)}
                currentUser={sessionUser}
                wordCount={savedWords.length}
                syncStatus={!!sessionUser}
                onRefreshWords={loadWords}
                onSkipAuth={() => setActiveTab("dashboard")} // Redirect straight to beautiful dashboard on experience bypass!
              />
            )}

          </main>
        </div>
      </div>

      {/* 3. Persistent Bottom Mobile Navigation Tabbar (Responsive Layout) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-lg lg:hidden backdrop-blur-md bg-white/95">
        <div className="w-full max-w-xl mx-auto px-4 h-16 flex items-center justify-between">
          
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex flex-col items-center gap-1 px-2.5 py-1 text-[9px] font-black transition-all cursor-pointer ${
              activeTab === "dashboard" ? "text-indigo-600 font-bold scale-102" : "text-slate-400"
            }`}
          >
            <Home className="w-4.5 h-4.5" />
            <span>Trang chủ</span>
          </button>

          <button
            onClick={() => setActiveTab("vocabulary")}
            className={`flex flex-col items-center gap-1 px-2.5 py-1 text-[9px] font-black transition-all cursor-pointer ${
              activeTab === "vocabulary" ? "text-indigo-600 font-bold scale-102" : "text-slate-400"
            }`}
          >
            <BookMarked className="w-4.5 h-4.5" />
            <span>Luyện từ</span>
          </button>

          <button
            onClick={() => setActiveTab("listening")}
            className={`flex flex-col items-center gap-1 px-2.5 py-1 text-[9px] font-black transition-all cursor-pointer ${
              activeTab === "listening" ? "text-indigo-600 font-bold scale-102" : "text-slate-400"
            }`}
          >
            <Volume2 className="w-4.5 h-4.5" />
            <span>Nghe</span>
          </button>

          <button
            onClick={() => setActiveTab("speaking")}
            className={`flex flex-col items-center gap-1 px-2.5 py-1 text-[9px] font-black transition-all cursor-pointer ${
              activeTab === "speaking" ? "text-indigo-600 font-bold scale-102" : "text-slate-400"
            }`}
          >
            <Mic className="w-4.5 h-4.5" />
            <span>Nói</span>
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex flex-col items-center gap-1 px-2.5 py-1 text-[9px] font-black transition-all cursor-pointer ${
              activeTab === "settings" ? "text-indigo-600 font-bold scale-102" : "text-slate-400"
            }`}
          >
            <Settings className="w-4.5 h-4.5" />
            <span>Cá nhân</span>
          </button>

        </div>
      </nav>

    </div>
  );
}
