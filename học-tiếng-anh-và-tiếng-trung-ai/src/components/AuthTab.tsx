import React, { useState, useEffect } from "react";
import { supabase, syncWordsToCloud } from "../supabaseClient";

interface AuthTabProps {
  onSessionChange: (sessionUser: any) => void;
  currentUser: any;
  wordCount: number;
  syncStatus: boolean;
  onRefreshWords: () => void;
  onSkipAuth?: () => void;
}

export default function AuthTab({
  onSessionChange,
  currentUser,
  wordCount,
  onRefreshWords,
  onSkipAuth,
}: AuthTabProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeOAuth, setActiveOAuth] = useState<string | null>(null);

  const handleQuickDemoLogin = async () => {
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    const demoEmail = "demo@lingualogic.vn";
    const demoPassword = "demolinguapassword";
    try {
      // 1. Try to sign in using demo credentials
      const { data, error } = await supabase.auth.signInWithPassword({
        email: demoEmail,
        password: demoPassword,
      });

      if (error) {
        // If signIn fails (e.g. user not created yet in this newly set up db), try to signUp
        const { data: upData, error: upError } = await supabase.auth.signUp({
          email: demoEmail,
          password: demoPassword,
        });

        if (upError) throw upError;

        setSuccessMessage("🎉 Đăng ký & Đăng nhập tài khoản mẫu thành công!");
        if (upData?.user) {
          onSessionChange(upData.user);
          await syncWordsToCloud(upData.user.id);
          onRefreshWords();
        }
      } else {
        setSuccessMessage("🎉 Đăng nhập tài khoản mẫu thành công!");
        if (data?.user) {
          onSessionChange(data.user);
          await syncWordsToCloud(data.user.id);
          onRefreshWords();
        }
      }

      // Automatically redirect user to AddWord tab after login
      if (onSkipAuth) {
        setTimeout(() => {
          onSkipAuth();
        }, 800);
      }
    } catch (err: any) {
      console.warn("Auth with cloud failed, fallback to local test user:", err);
      // Fallback local mock user session so it ALWAYS works even if Supabase setup is empty or restricted
      const mockUser = {
        id: "demo-local-mock-id",
        email: "demo_offline_learner@lingualogic.vn",
      };
      onSessionChange(mockUser);
      setSuccessMessage("🚀 Đăng nhập chế độ Trải nghiệm siêu tốc thành công!");
      onRefreshWords();
      if (onSkipAuth) {
        setTimeout(() => {
          onSkipAuth();
        }, 850);
      }
    } finally {
      setLoading(false);
    }
  };

  // SQL Script explaining how to set up the DB
  const [showSqlGuide, setShowSqlGuide] = useState(false);

  useEffect(() => {
    setErrorMessage("");
    setSuccessMessage("");
  }, [isRegister]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage("Vui lòng điền đầy đủ email và mật khẩu.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Mật khẩu phải dài ít nhất 6 ký tự.");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setLoading(true);

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        setSuccessMessage(
          "Tạo tài khoản thành công! Một email xác nhận đã được gửi (nếu được bật ở Supabase) hoặc bạn đã được tự động đăng nhập."
        );
        if (data?.user) {
          onSessionChange(data.user);
          await syncWordsToCloud(data.user.id);
          onRefreshWords();
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        setSuccessMessage("Đăng nhập thành công!");
        if (data?.user) {
          onSessionChange(data.user);
          await syncWordsToCloud(data.user.id);
          onRefreshWords();
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Đã xảy ra lỗi khi xác thực tài khoản.");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthLogin = async (provider: "google" | "apple") => {
    setActiveOAuth(provider);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const { error, data } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      
      if (error) {
        throw error;
      }
      
      setSuccessMessage(`Đang chuyển hướng tới cổng đăng nhập của ${provider === "google" ? "Google" : "Apple"}...`);
    } catch (err: any) {
      console.error(`OAuth ${provider} configuration issue:`, err);
      
      const isNotEnabled = err.message?.toLowerCase().includes("not enabled") || 
                           err.message?.toLowerCase().includes("unsupported") ||
                           String(err).includes("validation_failed");

      if (isNotEnabled) {
        setErrorMessage(
          `Cổng đăng nhập ${provider === "google" ? "Google" : "Apple"} chưa được kích hoạt trong trang quản trị Supabase của bạn. Bạn hãy sử dụng tính năng "Đăng ký" hoặc "Đăng nhập" bằng Email ở ô bên dưới (nhập email bất kỳ và mật khẩu) để trải nghiệm đồng bộ đám mây ngay lập tức!`
        );
      } else {
        setErrorMessage(
          `Xác thực qua ${provider === "google" ? "Google" : "Apple"} gặp giới hạn: ${err.message || "Hãy kích hoạt provider trong cài đặt Supabase"}. Vui lòng đăng nhập nhanh bằng Email bên dưới.`
        );
      }
    } finally {
      setActiveOAuth(null);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      // 1. Purge all local storage tokens associated with supabase client
      // to guarantee instant client-side reset even under iframe cookie limitations
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith("sb-") || key.includes("supabase"))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));

      // 2. Perform server signout call, catch any iframe restriction gracefully
      try {
        await supabase.auth.signOut();
      } catch (srvError) {
        console.warn("Supabase remote signOut warning:", srvError);
      }

      // 3. Immediately reset UI React state regardless of server result
      onSessionChange(null);
      setSuccessMessage("Đăng xuất thành công! Bạn có thể chuyển sang tài khoản khác.");
      onRefreshWords();
    } catch (err: any) {
      console.error("Logout process exception:", err);
      // Fallback
      onSessionChange(null);
      onRefreshWords();
    } finally {
      setLoading(false);
    }
  };

  const sqlScript = `-- 1. Tạo bảng decks để lưu trữ các bộ thẻ (Decks)
CREATE TABLE IF NOT EXISTS public.decks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Kích hoạt RLS cho bảng decks
ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own decks"
  ON public.decks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 2. Tạo hoặc nâng cấp bảng vocabulary
CREATE TABLE IF NOT EXISTS public.vocabulary (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  word TEXT NOT NULL,
  language TEXT NOT NULL, -- 'English' hoặc 'Chinese'
  meaning TEXT NOT NULL,
  pinyin TEXT NOT NULL, -- Pinyin hoặc phiên âm IPA
  word_type TEXT NOT NULL, -- Loại từ (Danh từ, Động từ, etc.)
  example TEXT NOT NULL,
  example_meaning TEXT NOT NULL,
  status TEXT DEFAULT 'forgot', -- trạng thái 'forgot', 'hard', 'easy'
  level TEXT, -- cấp độ A1-C2 hoặc HSK 1-6
  visual_keywords TEXT, -- Từ khóa cho ảnh
  image_url TEXT, -- Link ảnh loremflickr
  deck_id UUID REFERENCES public.decks(id) ON DELETE SET NULL, -- Liên kết bộ thẻ
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 3. Kích hoạt Row Level Security (RLS) bảo mật cho vocabulary
ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;

-- 4. Tạo chính sách RLS cho phép người dùng chỉ quản lý dữ liệu của chính họ
CREATE POLICY "Users can manage their own vocabulary"
  ON public.vocabulary FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Gợi ý truy vấn thêm cột thủ công nếu bảng vocabulary đã tồn tại sẵn:
-- ALTER TABLE public.vocabulary ADD COLUMN IF NOT EXISTS level TEXT;
-- ALTER TABLE public.vocabulary ADD COLUMN IF NOT EXISTS visual_keywords TEXT;
-- ALTER TABLE public.vocabulary ADD COLUMN IF NOT EXISTS image_url TEXT;
-- ALTER TABLE public.vocabulary ADD COLUMN IF NOT EXISTS deck_id UUID REFERENCES public.decks(id) ON DELETE SET NULL;`;

  return (
    <div className="max-w-md mx-auto space-y-6">
      {!currentUser ? (
        <div id="auth_card" className="bg-white border border-sky-100 rounded-3xl p-8 shadow-xl shadow-sky-100/40 hover:shadow-sky-100/60 transition-all duration-300 relative overflow-hidden block">
          
          {/* Subtle Decorative pastel backgrounds */}
          <div className="absolute top-0 right-0 w-36 h-36 bg-sky-200/20 rounded-full blur-3xl -z-10"></div>
          <div className="absolute bottom-0 left-0 w-36 h-36 bg-indigo-200/20 rounded-full blur-3xl -z-10"></div>
          
          <div className="text-center mb-6">
            <div className="inline-flex p-3 rounded-2xl bg-sky-50 text-sky-600 mb-3.5 font-semibold text-lg hover:rotate-6 transition-transform">
              🔒
            </div>
            <h2 className="text-2xl font-extrabold text-slate-800 font-display tracking-tight">
              {isRegister ? "Tấn Tới Đỉnh Cao Học" : "Chào Mừng Trở Lại"}
            </h2>
            <p className="text-slate-400 text-xs mt-1.5 leading-relaxed font-medium">
              {isRegister
                ? "Tài khoản học thuật siêu trí tuệ liên kết điện toán Supabase."
                : "Đăng nhập học tập liền mạch qua Google, Apple, hoặc Email."}
            </p>
          </div>

          {/* Quick experience / Skip login buttons */}
          <div className="mb-6 p-4 bg-amber-50/70 border border-amber-200/60 rounded-2xl space-y-3 shadow-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-xs">⚡</span>
              <h3 className="text-xs font-extrabold text-amber-900 tracking-tight">TRẢI NGHIỆM SIÊU TỐC KHÔNG CẦN ĐĂNG KÝ</h3>
            </div>
            <p className="text-[10.5px] leading-relaxed text-amber-800 font-medium font-sans">
              Bỏ qua bước tạo tài khoản phức tạp, truy cập trực tiếp bằng các chế độ lái thử ngay lập tức!
            </p>
            <div className="grid grid-cols-1 gap-2.5 pt-1">
              <button
                id="demo_quick_login_btn"
                type="button"
                onClick={handleQuickDemoLogin}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer shadow-md shadow-sky-100"
              >
                <span>🔑 Trải Nghiệm Bằng Tài Khoản Mẫu (Demo)</span>
              </button>
              {onSkipAuth && (
                <button
                  id="guest_mode_skip_btn"
                  type="button"
                  onClick={onSkipAuth}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer"
                >
                  <span>👉 Vào Web Trực Tiếp (Chế Độ Khách)</span>
                </button>
              )}
            </div>
          </div>

          {/* Social Authentications (Federated OAuth Options) */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              id="oauth_google_btn"
              type="button"
              onClick={() => handleOAuthLogin("google")}
              disabled={activeOAuth !== null || loading}
              className="flex items-center justify-center gap-2 py-3 px-4 border border-slate-150 hover:bg-slate-50 rounded-2xl text-xs font-bold text-slate-700 transition-all active:scale-95 cursor-pointer hover:border-sky-300 disabled:opacity-50"
            >
              {activeOAuth === "google" ? (
                <div className="w-4 h-4 border-2 border-slate-300 border-t-sky-600 rounded-full animate-spin"></div>
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                </svg>
              )}
              <span>Google</span>
            </button>

            <button
              id="oauth_apple_btn"
              type="button"
              onClick={() => handleOAuthLogin("apple")}
              disabled={activeOAuth !== null || loading}
              className="flex items-center justify-center gap-2 py-3 px-4 border border-slate-150 hover:bg-slate-50 rounded-2xl text-xs font-bold text-slate-700 transition-all active:scale-95 cursor-pointer hover:border-indigo-300 disabled:opacity-50"
            >
              {activeOAuth === "apple" ? (
                <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin"></div>
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.21.67-2.93 1.49-.62.69-1.16 1.84-1.01 2.96 1.1.09 2.23-.58 2.95-1.39z" />
                </svg>
              )}
              <span>Apple</span>
            </button>
          </div>

          {/* Pretty Section Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-[1px] bg-slate-150"></div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-mono">Hoặc bằng @gmail / email</span>
            <div className="flex-1 h-[1px] bg-slate-150"></div>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {errorMessage && (
              <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100 text-xs leading-relaxed animate-fade-in">
                ⚠️ {errorMessage}
              </div>
            )}
            {successMessage && (
              <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-100 text-xs leading-relaxed animate-fade-in">
                🎉 {successMessage}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Email học viên</label>
              <div className="relative">
                <input
                  id="auth_email_input"
                  type="email"
                  placeholder="ten-cua-ban@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-4 pr-12 py-3 border border-slate-150 rounded-2xl text-xs bg-slate-50/55 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-medium text-slate-800"
                  disabled={loading}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono font-bold select-none">
                  @
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Mật khẩu bảo an</label>
                {!isRegister && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage("Tính năng đặt lại mật khẩu đã được quản lý bởi Supabase Auth SMTP. Vui lòng xác thực tài khoản.");
                    }}
                    className="text-[10px] text-sky-600 font-bold hover:underline cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                )}
              </div>
              <input
                id="auth_password_input"
                type="password"
                placeholder="Nhập tối thiểu 6 ký tự..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-slate-150 rounded-2xl text-xs bg-slate-50/55 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-medium text-slate-800"
                disabled={loading}
              />
            </div>

            <button
              id="auth_submit_btn"
              type="submit"
              className="w-full mt-2 py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold font-display shadow-md shadow-slate-100 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Vui lòng chờ giây lát...</span>
                </>
              ) : isRegister ? (
                "🎯 Tạo tài khoản ngay"
              ) : (
                "🚀 Đăng nhập tài khoản"
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-105 text-center text-xs text-slate-500 font-medium">
            {isRegister ? "Bạn đã gia nhập LinguaLogic?" : "Mới bắt đầu học thuật?"}{" "}
            <button
              id="auth_switch_btn"
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="text-sky-600 font-bold hover:underline cursor-pointer"
            >
              {isRegister ? "Đăng nhập ngay" : "Đăng ký thành viên"}
            </button>
          </div>

          <div className="mt-6 p-4 bg-sky-50/50 rounded-2xl border border-sky-100/40 text-[11px] text-slate-600 leading-relaxed text-center font-medium">
            💡 <strong>Chế độ linh hoạt:</strong> Hãy thoải mái trải nghiệm thử mà không cần đăng nhập. Sổ từ vựng tự động được chuyển đổi sang bộ nhớ đệm trình duyệt an toàn.
          </div>
        </div>
      ) : (
        <div id="profile_card" className="bg-white border border-sky-100 rounded-3xl p-8 shadow-xl shadow-sky-100/30 space-y-6 transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-200/20 rounded-full blur-2xl -z-10"></div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-sky-100/60 text-sky-700 font-bold rounded-full flex items-center justify-center mx-auto text-xl border border-sky-200 shadow-sm">
              {currentUser.email?.substring(0, 2).toUpperCase()}
            </div>
            <h3 className="text-sm font-extrabold text-slate-800 font-display mt-3.5 tracking-tight">{currentUser.email}</h3>
            <span className="inline-block mt-2 px-3.5 py-1 bg-emerald-50 text-emerald-700 font-bold rounded-full text-[10px] tracking-wider uppercase border border-emerald-150 shadow-2xs">
              ⚡ Tài khoản đám mây Supabase
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-slate-100/40 transition">
              <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Từ đã lưu</span>
              <span className="text-xl font-black text-slate-800 mt-1 block font-mono">{wordCount} từ</span>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-slate-100/40 transition">
              <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Máy chủ</span>
              <span className="text-[11px] font-extrabold text-emerald-600 mt-1.5 block">HOẠT ĐỘNG</span>
            </div>
          </div>

          {successMessage && (
            <div className="p-3.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-2xl text-xs text-center font-semibold leading-relaxed">
              🎉 {successMessage}
            </div>
          )}

          <div className="flex gap-4.5">
            <button
              id="sync_now_btn"
              type="button"
              onClick={async () => {
                setLoading(true);
                await syncWordsToCloud(currentUser.id);
                onRefreshWords();
                setSuccessMessage("Đồng bộ dữ liệu của bạn lên đám mây hoàn tất!");
                setLoading(false);
              }}
              className="flex-1 py-3 px-4 bg-sky-600 text-white rounded-2xl text-xs font-bold hover:bg-sky-500 shadow-sm shadow-sky-100 active:scale-95 transition-all text-center cursor-pointer"
              disabled={loading}
            >
              🚀 Đồng Bộ Ngay
            </button>

            <button
              id="logout_btn"
              type="button"
              onClick={handleLogout}
              className="py-3 px-5 border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 active:scale-95 rounded-2xl text-xs font-bold transition-all text-center cursor-pointer bg-white"
              disabled={loading}
            >
              Đăng xuất
            </button>
          </div>
        </div>
      )}

      {/* SQL Setup Helper Section */}
      <div className="bg-slate-50 border border-slate-150 rounded-3xl p-6 shadow-2xs">
        <button
          id="sql_collapse_btn"
          type="button"
          onClick={() => setShowSqlGuide(!showSqlGuide)}
          className="w-full flex items-center justify-between text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <span className="text-xs">🛠️</span>
            <span className="text-xs font-bold font-display">Hướng dẫn thiết lập Supabase (Cho Admin)</span>
          </div>
          <span className="text-xs font-semibold">{showSqlGuide ? "Thu gọn ▲" : "Mở rộng ▼"}</span>
        </button>

        {showSqlGuide && (
          <div className="mt-4 space-y-3 animate-fade-in">
            <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
              Để cơ sở dữ liệu Supabase hoạt động chuẩn xác, hãy truy cập vào dự án Supabase của bạn, điều hướng tới mục <strong>SQL Editor</strong> và dán đoạn mã sau để tạo bảng:
            </p>
            <div className="relative">
              <pre className="bg-slate-900 text-slate-300 text-[10px] p-4 rounded-2xl overflow-x-auto max-h-60 leading-relaxed font-mono">
                {sqlScript}
              </pre>
              <button
                id="copy_sql_btn"
                onClick={() => {
                  navigator.clipboard.writeText(sqlScript);
                  alert("Đã sao chép đoạn Script SQL thành công!");
                }}
                className="absolute top-2 right-2 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-[9px] font-bold cursor-pointer transition-colors"
              >
                Sao Chép
              </button>
            </div>
            <p className="text-[11px] text-sky-600 italic font-medium">
              * Dự án hỗ trợ cơ chế offline-first. Nếu bảng này chưa được thiết lập, ứng dụng sẽ tự động chuyển đổi sang lưu trữ tạm thời trong trình duyệt mà không làm gián đoạn bài học.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

