import React, { useState, useEffect } from "react";
import { Trophy, Flame, ShieldAlert, Award, ArrowUpRight, Sparkles, Star } from "lucide-react";
import { fetchRankings, UserProfile } from "../supabaseClient";

interface RankingsTabProps {
  userXp: number;
  userEmail?: string;
  targetLang: "English" | "Chinese";
  userId?: string | null;
}

export default function RankingsTab({ userXp, userEmail, targetLang, userId }: RankingsTabProps) {
  const currentLevelLabel = targetLang === "English" ? "English Learner Pro" : "Thiếu Niên Học Giả 中文";
  const [rankings, setRankings] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;
    const loadRealRankings = async () => {
      try {
        const cloudData = await fetchRankings();
        if (!isMounted) return;

        const mockLearners = [
          { id: "mock1", name: "Thanh Trúc HSK6", xp: 3420, streak: 45, badge: "🥇 Học Thần", avatarBg: "bg-amber-100 text-amber-700", isCurrent: false },
          { id: "mock2", name: "Bảo Nam IELTS 8.5", xp: 2850, streak: 32, badge: "🥈 Top 1% Siêu Cấp", avatarBg: "bg-slate-100 text-slate-700", isCurrent: false },
          { id: "mock3", name: "Minh Quân_Kinh Tế", xp: 2190, streak: 12, badge: "🥉 Tinh Anh Sáng Tạo", avatarBg: "bg-orange-100 text-orange-700", isCurrent: false },
          { id: "mock5", name: "Jessica_En_Teacher", xp: 1800, streak: 28, badge: "🌸 Trợ Tá Tự Nhiên", avatarBg: "bg-purple-100 text-purple-700", isCurrent: false },
          { id: "mock6", name: "Dương Đình_SàiGòn", xp: 1540, streak: 9, badge: "🔥 Siêu Cấp Phản Xạ", avatarBg: "bg-emerald-100 text-emerald-700", isCurrent: false },
          { id: "mock7", name: "Khánh Linh Hanyu", xp: 1100, streak: 15, badge: "📚 Hàm Thụ Đại Sư", avatarBg: "bg-rose-100 text-rose-700", isCurrent: false },
        ];

        const cloudLearners = cloudData.map((p) => ({
          id: p.id || "cloud-" + Math.random(),
          name: p.display_name || "Học viên xuất sắc",
          xp: p.xp,
          streak: p.streak || 1,
          badge: p.xp > 3000 ? "🥇 Học Thần" : p.xp > 2000 ? "🥈 Top 1% Siêu Cấp" : p.xp > 1500 ? "🥉 Tinh Anh Sáng Tạo" : "⚡ Thần Tốc Chi Lộ",
          avatarBg: p.avatar_index === 1 ? "bg-amber-100 text-amber-700" : p.avatar_index === 2 ? "bg-orange-100 text-orange-700" : "bg-indigo-100 text-indigo-700",
          isCurrent: userId ? p.id === userId : false,
        }));

        const ourCurrentName = localStorage.getItem("lingua_display_name") || (userEmail ? userEmail.split("@")[0] : "Bạn (Học viên)");
        const userInCloud = cloudLearners.find(u => u.isCurrent || u.name === ourCurrentName);

        let combined = [...cloudLearners];

        if (!userInCloud) {
          combined.push({
            id: userId || "guest-user",
            name: ourCurrentName,
            xp: userXp,
            streak: 1,
            badge: "⚡ Thần Tốc Chi Lộ",
            avatarBg: "bg-indigo-100 text-indigo-700",
            isCurrent: true
          });
        }

        mockLearners.forEach((mock) => {
          if (!combined.some(c => c.name.toLowerCase() === mock.name.toLowerCase())) {
            combined.push(mock);
          }
        });

        combined.sort((a, b) => b.xp - a.xp);

        const ranked = combined.map((item, idx) => ({
          ...item,
          rank: idx + 1,
        }));

        setRankings(ranked);
      } catch (err) {
        console.error("Failed to load rankings:", err);
      }
    };

    loadRealRankings();
    return () => {
      isMounted = false;
    };
  }, [userXp, userId, userEmail]);

  const sortedLearners = rankings;

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      {/* Visual Leaderboard Banner matching luyentu.com style */}
      <div className="relative overflow-hidden bg-gradient-to-r from-violet-600 to-indigo-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1 bg-white/20 px-3 py-1 rounded-full text-xs font-bold border border-white/10">
              <Trophy className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" />
              <span>BẢNG XẾP HẠNG TOÀN CẦU</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display">
              Đấu Trường Học Thuật {targetLang === "English" ? "Anh Ngữ" : "Trung Hoa"}
            </h2>
            <p className="text-indigo-100 text-xs sm:text-sm max-w-xl font-medium leading-relaxed">
              Cạnh tranh lành mạnh cùng hàng ngàn học viên trên khắp cả nước. Mỗi bài tập hoàn thành, mỗi từ vựng được học sẽ tích lũy điểm EXP nâng thứ hạng của bạn!
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 text-center shrink-0 min-w-[200px]">
            <p className="text-[10px] text-indigo-200 font-bold uppercase tracking-wider">Thứ hạng của bạn</p>
            <div className="text-4xl font-black font-display my-1 text-yellow-300">
              #{sortedLearners.find(u => u.isCurrent)?.rank || 4}
            </div>
            <div className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-indigo-900/50 text-indigo-100 px-3 py-1 rounded-md mt-1">
              <span>{userXp} EXP</span>
              <span>•</span>
              <span>{currentLevelLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Podium Cards for Top 3 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sortedLearners.slice(0, 3).map((learner, idx) => {
          const podiumBg = [
            "bg-gradient-to-b from-amber-50 to-white border-amber-200",
            "bg-gradient-to-b from-slate-50 to-white border-slate-200",
            "bg-gradient-to-b from-orange-50 to-white border-orange-200"
          ][idx];
          const positionBadge = ["🥇 Quán quân", "🥈 Á quân", "🥉 Hạng ba"][idx];
          const rankColorMsg = ["text-amber-500", "text-slate-500", "text-orange-500"][idx];

          return (
            <div key={learner.name} className={`relative overflow-hidden rounded-3xl p-5 border shadow-sm ${podiumBg} transition-all hover:scale-[1.02]`}>
              <div className="absolute top-3 right-3 text-3xl font-black opacity-10">{idx + 1}</div>
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl ${learner.avatarBg} flex items-center justify-center font-black text-lg shadow-sm shrink-0`}>
                  {learner.name.charAt(0)}
                </div>
                <div className="space-y-0.5">
                  <span className={`text-[10px] uppercase tracking-wide font-black ${rankColorMsg}`}>{positionBadge}</span>
                  <h3 className="text-sm font-black text-slate-800">{learner.name}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold font-mono">
                    <span>⚡ {learner.xp} EXP</span>
                    <span>•</span>
                    <span className="text-orange-500 flex items-center gap-0.5">🔥 {learner.streak}d</span>
                  </div>
                </div>
              </div>
              <div className="mt-3.5 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                <span className="text-slate-400 font-semibold text-[10px] tracking-tight">{learner.badge}</span>
                <span className="p-1 rounded bg-white text-[10px] font-black border uppercase">ĐANG HOẠT ĐỘNG</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Leaderboard Table */}
      <div className="bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm shadow-slate-100">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <h3 className="font-bold text-sm text-slate-800 font-display">DANH SÁCH BẢNG VÀNG HỌC VIÊN</h3>
          <span className="text-[10px] bg-slate-100 text-slate-500 border border-slate-200 px-3 py-1 rounded-full font-black font-mono">
            Cập nhật cách đây: Vừa xong
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {sortedLearners.map((learner) => (
            <div 
              key={learner.name} 
              className={`flex items-center justify-between p-4 px-5 transition-colors ${
                learner.isCurrent 
                  ? "bg-sky-50/70 border-l-4 border-l-sky-500 font-semibold" 
                  : "hover:bg-slate-50/50"
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-6 font-bold text-xs text-slate-400 text-center">
                  {learner.rank === 1 ? "🥇" : learner.rank === 2 ? "🥈" : learner.rank === 3 ? "🥉" : `#${learner.rank}`}
                </div>
                
                <div className={`w-10 h-10 rounded-xl ${learner.avatarBg} flex items-center justify-center font-extrabold text-sm shadow-xs shrink-0`}>
                  {learner.name.charAt(0)}
                </div>

                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-800">
                      {learner.name}
                    </span>
                    {learner.isCurrent && (
                      <span className="text-[9px] bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded font-black uppercase">
                        BẠN
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 font-bold flex items-center gap-1.5 mt-0.5">
                    <span>{learner.badge}</span>
                    <span>•</span>
                    <span className="text-slate-500 font-semibold">Tự động đồng bộ</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-5 text-right font-mono">
                <div className="space-y-0.5">
                  <div className="text-xs font-black text-slate-700">{learner.xp} EXP</div>
                  <div className="text-[9px] text-slate-400 font-semibold">Tích lũy</div>
                </div>
                <div className="space-y-0.5 min-w-[50px]">
                  <div className="text-xs font-extrabold text-orange-600 flex items-center gap-0.5 justify-end">
                    <Flame className="w-3 h-3 fill-orange-500 text-orange-500" />
                    <span>{learner.streak} ngày</span>
                  </div>
                  <div className="text-[9px] text-slate-400 font-bold">Chuỗi học</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
