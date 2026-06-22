import React, { useState } from "react";
import { CreditCard, ArrowUpRight, ShieldCheck, Gift, Landmark, Coins, HelpCircle, Check, Star } from "lucide-react";

interface StoreTabProps {
  userCoins: number;
  setUserCoins: React.Dispatch<React.SetStateAction<number>>;
  userEmail?: string;
  onAddExp: (amount: number) => void;
}

export default function StoreTab({ userCoins, setUserCoins, userEmail, onAddExp }: StoreTabProps) {
  // Cash out form state matching the payment section in Image 3
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [bankName, setBankName] = useState("vietcombank");
  const [accountDetails, setAccountDetails] = useState("");
  const [alertMsg, setAlertMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Coin shop catalog
  const packages = [
    { id: "gold_basic", title: "Gói Học Thần Tốc", coins: 150, price: "50.000đ", popular: false, desc: "Phù hợp ôn thi cấp tốc kì thi HSK/THPT." },
    { id: "gold_pro", title: "Gói Học Thượng Đỉnh (PRO)", coins: 500, price: "120.000đ", popular: true, desc: "Lĩnh hội toàn bộ giọng phát âm AI bản ngữ nâng cao." },
    { id: "gold_vip", title: "Gói Vĩnh Viễn Toàn Diện", coins: 1500, price: "299.000đ", popular: false, desc: "Một lần duy nhất, mở khóa 2 không gian vĩnh viễn." }
  ];

  const handleBuyCoins = (packageName: string, coinAmount: number) => {
    setUserCoins(prev => prev + coinAmount);
    onAddExp(50);
    setAlertMsg({
      type: "success",
      text: `🎉 Giao dịch thành công! Bạn vừa mua thêm ${coinAmount} vàng. Được tặng thêm +50 EXP động lực!`
    });
    setTimeout(() => setAlertMsg(null), 5000);
  };

  const handleWithdrawalRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(withdrawAmount);
    
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setAlertMsg({ type: "error", text: "Vui lòng nhập số tiền rút hợp lệ!" });
      return;
    }
    if (parsedAmount > 0 && userCoins < parsedAmount / 1000) {
      setAlertMsg({ type: "error", text: "Số dư giới thiệu không đủ để tạo yêu cầu rút tiền!" });
      return;
    }
    if (!accountDetails.trim()) {
      setAlertMsg({ type: "error", text: "Vui lòng cung cấp Tên chủ tài khoản + Số tài khoản ngân hàng!" });
      return;
    }

    // Process simulated deduction (1 gold = 1000 VND)
    const goldCost = parsedAmount / 1000;
    setUserCoins(prev => prev - goldCost);
    setAlertMsg({
      type: "success",
      text: `💸 Yêu cầu rút ${parsedAmount.toLocaleString()}đ của bạn đã được chuyển đến hệ thống xét duyệt Vietcombank đại lý.`
    });
    setWithdrawAmount("");
    setAccountDetails("");
    setTimeout(() => setAlertMsg(null), 6000);
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      {/* Visual store banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="absolute right-0 top-0 -mr-12 -mt-12 w-64 h-64 bg-yellow-400 rounded-full opacity-15 blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-yellow-400/20 px-3 py-1 rounded-full text-xs font-bold border border-yellow-400/20">
              <Star className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" />
              <span>NÂNG CẤP PRO HỌC THUẬT</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display">
              Cửa Hàng Luyện Từ Học Thuật
            </h2>
            <p className="text-orange-50 text-xs sm:text-sm max-w-xl font-medium leading-relaxed">
              Vàng dùng để học các bộ từ VIP độc quyền, mở khóa trợ tác AI phản xạ âm thanh, tạo thêm nhiều bộ từ custom & xuất dữ liệu thẻ thông minh sang tệp tin Anki.
            </p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 text-center shrink-0 min-w-[200px]">
            <p className="text-[10px] text-orange-200 font-bold uppercase tracking-wider">Số dư vàng hiện tại</p>
            <div className="text-4xl font-black font-display my-1 text-yellow-300 flex items-center justify-center gap-1">
              <Coins className="w-8 h-8 fill-yellow-300 text-yellow-400 animate-pulse" />
              <span>{userCoins} vàng</span>
            </div>
            <p className="text-[10px] text-orange-100 font-semibold mt-1">
              Quy đổi giá trị: 1 vàng = 1.000đ VND
            </p>
          </div>
        </div>
      </div>

      {alertMsg && (
        <div className={`p-4 rounded-2xl text-xs font-black flex items-center gap-3 border ${
          alertMsg.type === "success" 
            ? "bg-emerald-50 text-emerald-800 border-emerald-200" 
            : "bg-rose-50 text-rose-800 border-rose-200"
        }`}>
          <span>{alertMsg.type === "success" ? "🎉" : "⚠️"}</span>
          <span>{alertMsg.text}</span>
        </div>
      )}

      {/* Grid: Gold Packages (Left) and Referral Cash Out (Right) */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        
        {/* Gold packages - 3/5 */}
        <div className="md:col-span-3 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-800 tracking-tight font-display uppercase">
            🛒 MENU NÂNG CẤP TIỀN VÀNG & TÀI KHOẢN PRO
          </h3>
          
          <div className="grid grid-cols-1 gap-3">
            {packages.map((pkg) => (
              <div 
                key={pkg.id}
                className={`relative bg-white border rounded-3xl p-5 flex items-center justify-between transition-all hover:shadow-md ${
                  pkg.popular ? "border-amber-400 ring-2 ring-amber-400/20" : "border-slate-150"
                }`}
              >
                {pkg.popular && (
                  <span className="absolute -top-3 left-6 bg-amber-500 text-white font-black text-[9px] uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
                    ⭐ PHỔ BIẾN NHẤT
                  </span>
                )}
                
                <div className="space-y-1.5 max-w-[70%]">
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1">
                    <span>{pkg.title}</span>
                    <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-bold font-mono">
                      +{pkg.coins} vàng
                    </span>
                  </h4>
                  <p className="text-[11px] leading-relaxed text-slate-500 font-medium">{pkg.desc}</p>
                </div>

                <div className="text-right space-y-2 shrink-0">
                  <div className="text-base font-extrabold text-indigo-600 font-display">{pkg.price}</div>
                  <button
                    id={`buy_pkg_${pkg.id}`}
                    onClick={() => handleBuyCoins(pkg.title, pkg.coins)}
                    className="py-1.5 px-4 bg-slate-900 hover:bg-amber-600 text-white rounded-xl text-[10px] font-black tracking-wider transition-all active:scale-95 cursor-pointer shadow-sm"
                  >
                    MUA NGAY
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-3xl space-y-2 text-xs">
            <h4 className="font-bold text-slate-700 flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-pink-500" />
              <span>Độc quyền của đặc quyền PRO:</span>
            </h4>
            <ul className="space-y-1 text-[11px] text-slate-500 pl-5 list-disc leading-relaxed font-semibold">
              <li>Không chứa quảng cáo, trải nghiệm mượt mà 100%.</li>
              <li>Chạy không giới hạn trợ tác AI Tutor đàm thoạt tiếng Anh & tiếng Trung.</li>
              <li>Mở khóa bảng xếp hạng vàng chuyên gia có giải thưởng hiện kim cuối tuần.</li>
            </ul>
          </div>
        </div>

        {/* Withdrawal Cash Out Form (Matches Image 3) - 2/5 */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-800 tracking-tight font-display uppercase">
            💸 QUỸ GIỚI THIỆU & RÚT TIỀN ĐẠI LÝ
          </h3>

          <div className="bg-white border border-slate-150 rounded-3xl p-5 space-y-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-500 text-lg shadow-inner">
                🏦
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-800">Số Dư Đại Lý Quy Đổi</h4>
                <div className="text-xl font-bold font-display text-emerald-600 mt-0.5">
                  {(userCoins * 1000).toLocaleString()} VNĐ
                </div>
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tight mt-0.5">
                  MÃ GIỚI THIỆU: <span className="font-mono text-indigo-600 font-black">8ZQPURG</span>
                </p>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed font-medium bg-slate-50 p-3 rounded-2xl border">
              Cứ mỗi học viên nhập mã giới thiệu của bạn khi đăng ký, bạn nhận ngay <span className="font-bold text-emerald-600">30.000đ</span> (tương đương 30 vàng) chuyển trực tiếp vào số dư đại lý. Rút tối thiểu <span className="font-bold">30.000đ</span>.
            </p>

            <form onSubmit={handleWithdrawalRequest} className="space-y-3.5 pt-2 border-t border-slate-100">
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase tracking-tight">Số tiền muốn rút (VNĐ)</label>
                <input
                  type="number"
                  placeholder="Ví dụ: 30000"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full bg-slate-50 hover:bg-slate-100/50 text-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-bold border border-slate-200 outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-400 font-extrabold uppercase tracking-tight">Ngân hàng</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-slate-50 text-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold border border-slate-200 outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="vietcombank">Vietcombank</option>
                    <option value="techcombank">Techcombank</option>
                    <option value="mbbank">MB Bank</option>
                    <option value="vietinbank">Vietinbank</option>
                    <option value="acb">ACB</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-400 font-extrabold uppercase tracking-tight">Cổng rút</label>
                  <div className="w-full bg-slate-100 text-slate-500 rounded-xl px-3 py-2.5 text-xs font-black border text-center">
                    ĐẠI LÝ VIỆT NAM
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 font-extrabold uppercase tracking-tight">Chủ tài khoản & Số tài khoản</label>
                <input
                  type="text"
                  placeholder="HOANG DUC HUNG - 1018992120"
                  value={accountDetails}
                  onChange={(e) => setAccountDetails(e.target.value)}
                  className="w-full bg-slate-50 hover:bg-slate-100/50 text-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-bold border border-slate-200 outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <button
                id="create_withdrawal_btn"
                type="submit"
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black tracking-wider transition-all active:scale-95 cursor-pointer shadow-md shadow-emerald-50"
              >
                🏦 TẠO YÊU CẦU RÚT TIỀN
              </button>

              <div className="text-[9px] text-slate-400 font-bold text-center">
                Mức rút tối thiểu của đại lý là 30.000 VNĐ. Thời gian giải ngân trong vòng 5-10 phút.
              </div>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
