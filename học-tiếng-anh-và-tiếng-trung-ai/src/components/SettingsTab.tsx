import React, { useState, useEffect } from "react";
import { User, Calendar, Volume2, Globe, HelpCircle, Save, CheckCircle2, ChevronRight, Award, Trash2 } from "lucide-react";
import { Language } from "../types";
import { updateProfile } from "../supabaseClient";

interface SettingsTabProps {
  userId?: string | null;
  userEmail?: string;
  targetLang: "English" | "Chinese";
  onAddExp: (amount: number) => void;
  onRefreshWords: () => void;
}

export default function SettingsTab({ userId, userEmail, targetLang, onAddExp, onRefreshWords }: SettingsTabProps) {
  // Load settings from localStorage or defaults
  const [displayName, setDisplayName] = useState(() => {
    return localStorage.getItem("lingua_display_name") || (userEmail ? userEmail.split("@")[0] : "Học viên xuất sắc");
  });
  
  const [examDate, setExamDate] = useState(() => {
    return localStorage.getItem("lingua_exam_date") || "";
  });

  const [ttsVoice, setTtsVoice] = useState(() => {
    return localStorage.getItem("lingua_tts_voice") || "auto";
  });

  const [ttsSpeed, setTtsSpeed] = useState(() => {
    return localStorage.getItem("lingua_tts_speed") || "1";
  });

  const [notifLabel, setNotifLabel] = useState<string | null>(null);

  // Countdown calculations
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    if (examDate) {
      const today = new Date();
      const target = new Date(examDate);
      const diffTime = target.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setDaysLeft(diffDays > 0 ? diffDays : 0);
    } else {
      setDaysLeft(null);
    }
  }, [examDate]);

  const handleSaveDisplayName = async () => {
    localStorage.setItem("lingua_display_name", displayName);
    if (userId) {
      await updateProfile(userId, { display_name: displayName });
    }
    onAddExp(10);
    triggerAlert("🎉 Đã cập nhật tên hiển thị thành công! Bạn nhận được +10 EXP");
  };

  const handleSaveExamDate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setExamDate(value);
    localStorage.setItem("lingua_exam_date", value);
    if (userId) {
      await updateProfile(userId, { exam_date: value || null });
    }
    // Trigger global event notifying countdown changes
    window.dispatchEvent(new Event("storage"));
  };

  const handleSaveVoiceConfig = () => {
    localStorage.setItem("lingua_tts_voice", ttsVoice);
    localStorage.setItem("lingua_tts_speed", ttsSpeed);
    triggerAlert("🔊 Đã lưu cấu hình giọng phát âm & tốc độ học!");
  };

  const triggerAlert = (msg: string) => {
    setNotifLabel(msg);
    setTimeout(() => setNotifLabel(null), 4000);
  };

  // Test pronunciation sound
  const handleTestPronunciation = () => {
    if (!window.speechSynthesis) {
      triggerAlert("⚠️ Trình duyệt của bạn không hỗ trợ công cụ nói văn bản.");
      return;
    }
    window.speechSynthesis.cancel();
    
    // Test text updated in Vietnamese/English/Chinese depends on mode
    let testSent = targetLang === "English" 
      ? "Welcome to Luyện Từ dot com, your smart learning application!" 
      : "欢迎来到 炼词 网! 祝您学习愉快!";
      
    const u = new SpeechSynthesisUtterance(testSent);
    
    // Apply voice guidelines
    if (targetLang === "English") {
      u.lang = ttsVoice === "uk" ? "en-GB" : "en-US";
    } else {
      u.lang = ttsVoice === "tw" ? "zh-TW" : "zh-CN";
    }

    u.rate = parseFloat(ttsSpeed);
    window.speechSynthesis.speak(u);
    triggerAlert(`🎙️ Đang phát âm thử mẫu bằng giọng ${ttsVoice === "uk" ? "Anh - Anh" : ttsVoice === "tw" ? "Đài Loan" : "Mặc định"} ở tốc độ ${ttsSpeed}x`);
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      
      {/* Visual profile top card matching Image 3 precisely */}
      <div className="bg-white border border-slate-150 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-sky-400 to-indigo-500 opacity-90 -z-0"></div>
        
        {/* Profile Avatar circle with study status */}
        <div className="relative z-10 pt-4 flex flex-col items-center">
          <div className="w-24 h-24 rounded-full border-4 border-white overflow-hidden bg-sky-100 flex items-center justify-center text-3xl font-black text-sky-800 shadow-md">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <h2 className="text-lg font-black text-slate-800 mt-2 flex items-center gap-1.5">
            <span>{displayName}</span>
            <span className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded-full font-black border uppercase">
              HỌC VIÊN PRO
            </span>
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            {userEmail || "demo_host_student@luyentu.com"}
          </p>
        </div>
      </div>

      {notifLabel && (
        <div className="p-4 rounded-2xl bg-indigo-50/80 text-indigo-900 text-xs font-black border border-indigo-200 animate-slide-up flex items-center gap-2">
          <span>🔔</span>
          <span>{notifLabel}</span>
        </div>
      )}

      {/* Profile Form controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Target exam and voice configs */}
        <div className="space-y-5">
          
          {/* Target countdown setter */}
          <div className="bg-white border border-slate-150 rounded-3xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-tight">NHẬP NGÀY THI MỤC TIÊU</h3>
            </div>
            
            <p className="text-[10.5px] text-slate-500 leading-relaxed font-semibold">
              Khai báo ngày thi thật của bạn (IELTS, TOEIC, HSK, THPT Quốc Gia) để kích hoạt widget đếm ngược khẩn cấp siêu sang trọng ngay tại góc trên màn hình.
            </p>

            <div className="flex gap-2">
              <input
                type="date"
                value={examDate}
                onChange={handleSaveExamDate}
                className="flex-1 bg-slate-50 hover:bg-slate-100/50 text-slate-800 rounded-xl px-3.5 py-2 text-xs font-bold border border-slate-200 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
              />
            </div>

            {daysLeft !== null && (
              <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-center">
                <span className="text-[10px] text-indigo-500 font-bold block uppercase tracking-wider">ĐANG ĐẾM NGƯỢC THỜI GIAN THI CỦA BẠN</span>
                <span className="text-lg font-black text-indigo-900 block mt-0.5">Còn {daysLeft} Ngày</span>
              </div>
            )}
          </div>

          {/* Pronunciation voice dropdown list */}
          <div className="bg-white border border-slate-150 rounded-3xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-tight">CẤU HÌNH PHÁT ÂM AUDIO</h3>
              </div>
              <button 
                onClick={handleTestPronunciation}
                className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 border border-emerald-200 rounded-xl text-[10px] font-black tracking-medium active:scale-95 cursor-pointer"
              >
                Nghe thử giọng
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 font-bold uppercase">Giọng đọc ưu tiên</label>
                <select
                  value={ttsVoice}
                  onChange={(e) => {
                    setTtsVoice(e.target.value);
                    localStorage.setItem("lingua_tts_voice", e.target.value);
                  }}
                  className="w-full bg-slate-50 text-slate-800 rounded-xl px-3 py-2 text-xs font-bold border border-slate-200 outline-none"
                >
                  {targetLang === "English" ? (
                    <>
                      <option value="auto">Tự động chọn giọng tốt nhất</option>
                      <option value="us">Tiếng Anh - Mỹ (US Accent)</option>
                      <option value="uk">Tiếng Anh - Anh (UK Accent)</option>
                    </>
                  ) : (
                    <>
                      <option value="auto">Giọng phổ thông Trung Quốc</option>
                      <option value="tw">Giọng Đài Loan (Đài ngữ phồn)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 font-bold uppercase">Tốc độ âm sinh</label>
                <select
                  value={ttsSpeed}
                  onChange={(e) => {
                    setTtsSpeed(e.target.value);
                    localStorage.setItem("lingua_tts_speed", e.target.value);
                  }}
                  className="w-full bg-slate-50 text-slate-800 rounded-xl px-3 py-2 text-xs font-bold border border-slate-200 outline-none"
                >
                  <option value="1">Tốc độ chuẩn 1x</option>
                  <option value="0.8">Tốc độ chậm 0.8x</option>
                  <option value="1.2">Tốc độ nhanh 1.2x</option>
                  <option value="1.5">Tốc độ siêu tốc 1.5x</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleSaveVoiceConfig}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer shadow-sm"
            >
              LƯU CẤU HÌNH PHÁT ÂM
            </button>
          </div>

        </div>

        {/* Change Name and Extension Promo Card */}
        <div className="space-y-5">
          
          {/* Display Name Edit form */}
          <div className="bg-white border border-slate-150 rounded-3xl p-5 space-y-4 shadow-xs">
            <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <User className="w-5 h-5 text-indigo-500" />
              <span>ĐỔI TÊN HIỂN THỊ</span>
            </h3>

            <div className="space-y-3">
              <input
                type="text"
                placeholder="Ví dụ: Nguyễn Hưng Học Giả"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-slate-50 hover:bg-slate-100/50 text-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold border border-slate-200 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
              />
              <button
                id="save_display_name_btn"
                onClick={handleSaveDisplayName}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer shadow-md shadow-indigo-100 flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>Cập nhật tên mới</span>
              </button>
            </div>
          </div>

          {/* Chrome Extension Promo Card matching Image 3 layout */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/10 rounded-2xl flex items-center justify-center text-lg shadow-inner">
                📥
              </div>
              <div>
                <h4 className="text-xs font-black">Extension Luyện Từ Học Thuật</h4>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Mở rộng tra cứu nhanh siêu tốc</p>
              </div>
            </div>

            <p className="text-[10.5px] leading-relaxed text-slate-300 font-medium">
              Cài tiện ích Chrome để thêm từ vào sổ tay thông minh Luyện Từ nhanh gấp 10 lần ngay cả khi bạn đang lướt mạng xã hội Facebook, đọc báo tiếng Trung hay xem Youtube!
            </p>

            <button
              onClick={() => alert("🎉 Tiện ích Chrome Luyện Từ đã sẵn sàng đóng gói và cài đặt trên cửa hàng Chrome Web Store!")}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer shadow-md shadow-emerald-900 flex items-center justify-center gap-1.5"
            >
              🚀 Cài đặt Extension Chrome
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
