import React, { useState } from "react";
import { BookOpen, FolderPlus, HelpCircle, Save, CheckCircle, Flame, Plus, ChevronRight, Award, Trash2, ArrowRight } from "lucide-react";
import { ENGLISH_PATHS, CHINESE_PATHS, LearningPath, PathWord } from "../data/learningPaths";
import { saveWord, CustomDeck, fetchDecks } from "../supabaseClient";

interface DecksTabProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  onAddExp: (amount: number) => void;
  onRefreshWords: () => void;
}

export default function DecksTab({ userId, targetLang, onAddExp, onRefreshWords }: DecksTabProps) {
  const paths = targetLang === "English" ? ENGLISH_PATHS : CHINESE_PATHS;

  // Selected filter pill matching Image 1
  const [selectedCategory, setSelectedCategory] = useState<string>("Tất cả");

  const categories = targetLang === "English" 
    ? ["Tất cả", "THPT", "Sách IELTS", "Người nổi tiếng khuyên dùng", "Theo level"]
    : ["Tất cả", "HSK", "Giao tiếp", "Bối cảnh"];

  // Selected path for preview modal or detail sheet
  const [activePathDetails, setActivePathDetails] = useState<LearningPath | null>(null);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Filter paths
  const filteredPaths = selectedCategory === "Tất cả" 
    ? paths 
    : paths.filter(p => p.category === selectedCategory);

  const handleImportWords = async (path: LearningPath) => {
    setImporting(true);
    setImportStatus(`Đang đồng bộ ${path.words.length} từ tinh hoa vào sổ tay...`);
    try {
      // Loop through words in selected path and call saveWord
      for (const w of path.words) {
        await saveWord(userId, {
          word: w.word,
          language: targetLang,
          meaning: w.meaning,
          pinyin: w.pinyin || "",
          word_type: w.word_type,
          example: w.example,
          example_meaning: w.example_meaning,
          status: "easy",
          level: w.level,
          visual_keywords: w.word,
          image_url: w.image_url,
          deck_id: null
        });
      }
      onAddExp(20);
      setImportStatus("🎉 ĐỒNG BỘ THÀNH CÔNG! Đã cập nhật sổ tay và tặng bạn +20 EXP!");
      onRefreshWords();
      setTimeout(() => {
        setImportStatus(null);
        setActivePathDetails(null);
      }, 2500);
    } catch (e: any) {
      setImportStatus(`❌ Dự cứu thất bại: ${e.message}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      
      {/* Banner */}
      <div className="p-6 bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-6 -translate-y-6 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] bg-white/20 border border-white/20 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider block w-fit">
              Premium Word Decks
            </span>
            <h2 className="text-xl sm:text-2xl font-black font-display tracking-tight">
              {targetLang === "English" ? "Kho Thẻ Từ Vựng Anh Hạn" : "Giáo Trình Hán Ngữ Trực Tuyến"}
            </h2>
            <p className="text-emerald-100 text-xs sm:text-sm font-medium max-w-lg leading-relaxed">
              Các lộ trình học chuyên sâu cho kì thi chứng chỉ được xây dựng tỉ mỉ bởi mô hình ngôn ngữ AI tối tân. Nhấp vào chuyên đề để tải hàng loạt từ vựng hoàn chỉnh kèm audio và hình vẽ minh họa cực chất!
            </p>
          </div>
        </div>
      </div>

      {/* Pill selector buttons matching Image 1 perfectly */}
      <div className="space-y-2">
        <h3 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest">
          LỘ TRÌNH CHỌN LỌC ({filteredPaths.length} lộ trình)
        </h3>
        <div className="flex flex-wrap gap-2 pt-1 pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 text-xs font-extrabold transition-all duration-150 rounded-full cursor-pointer uppercase tracking-tight border active:scale-95 ${
                selectedCategory === cat
                  ? "bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-500/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of paths matching Image 1 layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {filteredPaths.map((p) => (
          <div
            key={p.id}
            onClick={() => setActivePathDetails(p)}
            className="bg-white border border-slate-200/80 hover:border-emerald-500/40 hover:shadow-md rounded-3xl p-5 space-y-4 transition-all duration-200 cursor-pointer group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex justify-between items-start gap-1">
                <span className="text-[10px] uppercase font-black tracking-wider bg-slate-100 text-slate-500 px-2.5 py-0.5 rounded-full">
                  {p.category}
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  📚 {p.sub_count}
                </span>
              </div>

              <div className="space-y-1">
                <h4 className="text-sm font-black text-slate-800 break-words group-hover:text-emerald-700 transition-colors">
                  {p.title}
                </h4>
                <p className="text-[11px] leading-relaxed text-slate-400 font-medium line-clamp-2">
                  {p.description}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-extrabold text-slate-500 uppercase">
                  Độ khó:
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-black font-mono text-emerald-600">
                    {p.difficulty}/5
                  </span>
                </div>
              </div>

              {/* Progress bar representing difficulty index */}
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all ${
                    p.difficulty <= 2 
                      ? "bg-emerald-500" 
                      : p.difficulty === 3 
                        ? "bg-amber-500" 
                        : "bg-rose-500"
                  }`}
                  style={{ width: `${(p.difficulty / 5) * 100}%` }}
                ></div>
              </div>
              
              <div className="flex items-center justify-end text-[10px] font-black text-emerald-600 gap-1 group-hover:translate-x-1 transition-transform pt-1">
                <span>Trải nghiệm lộ trình</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Path Words Detail Modal / Drawer overlay */}
      {activePathDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl p-6 border border-slate-100 space-y-6 flex flex-col max-h-[85vh] overflow-hidden">
            
            <div className="flex justify-between items-start gap-4">
              <div className="space-y-1">
                <span className="text-[9px] bg-emerald-50 text-emerald-800 border-emerald-100 border px-2 py-0.5 rounded-md font-extrabold uppercase">
                  {activePathDetails.category}
                </span>
                <h3 className="text-base font-black text-slate-900 leading-snug">
                  {activePathDetails.title}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {activePathDetails.description}
                </p>
              </div>
              <button
                onClick={() => {
                  if (importing) return;
                  setActivePathDetails(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>

            {/* List of sample words from this premium course */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-2">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                MỘT SỐ TỪ TIÊU BIỂU TRONG LỘ TRÌNH ({activePathDetails.words.length} từ mẫu)
              </h4>

              <div className="space-y-2.5">
                {activePathDetails.words.map((w) => (
                  <div key={w.word} className="p-3.5 bg-slate-50 hover:bg-slate-100/50 rounded-2xl border border-slate-150 flex gap-4">
                    {w.image_url && (
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-200 border shrink-0">
                        <img 
                          src={w.image_url} 
                          alt={w.word} 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover" 
                        />
                      </div>
                    )}
                    <div className="space-y-1 my-auto">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black text-slate-800">{w.word}</span>
                        {w.pinyin && (
                          <span className="text-[10px] font-bold text-emerald-800 font-mono">
                            {w.pinyin}
                          </span>
                        )}
                        <span className="text-[9px] bg-sky-50 text-sky-800 px-1 rounded font-bold">
                          {w.level}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-black">Nghĩa: {w.meaning}</p>
                      <p className="text-[10px] text-slate-400 italic font-medium">Ví dụ: {w.example} ({w.example_meaning})</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sync trigger button */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              {importStatus && (
                <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 text-center text-[11px] font-extrabold text-indigo-900 animate-pulse">
                  {importStatus}
                </div>
              )}
              
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => setActivePathDetails(null)}
                  className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
                >
                  Đóng cửa sổ
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => handleImportWords(activePathDetails)}
                  className="flex-1.5 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-100"
                >
                  <span>📥 Tải trọn bộ từ sổ tay</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
