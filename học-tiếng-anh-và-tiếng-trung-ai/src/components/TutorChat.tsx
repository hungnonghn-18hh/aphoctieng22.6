/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { Language, Level, ChatMessage } from "../types";
import { 
  Send, Bot, User, Volume2, ShieldAlert, Sparkles, Loader2, RefreshCw 
} from "lucide-react";

interface TutorChatProps {
  language: Language;
  level: Level;
  onAddPoints: (points: number) => void;
}

export default function TutorChat({
  language,
  level,
  onAddPoints,
}: TutorChatProps) {
  // Select AI personality name
  const tutorName = language === Language.CHINESE ? "Xiaoyu (🇨🇳 Tiểu Vũ)" : "Emma (🇺🇸 Vy Coach)";
  const systemIntroduction = language === Language.CHINESE 
    ? "Chào bạn! Mình là Tiểu Vũ, trợ lý đối thoại tiếng Trung của bạn. Hãy nhắn cho mình nhé!"
    : "Hi there! I am Emma, your English speaking partner. Type something and let's have a chat!";

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "initial",
      sender: "ai",
      text: systemIntroduction,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ]);

  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll to message bottom
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle speak option
  const speakMessage = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = language === Language.CHINESE ? "zh-CN" : "en-US";
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || sending) return;

    const userMsg: ChatMessage = {
      id: "user_" + Date.now(),
      sender: "user",
      text: inputValue.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setSending(true);

    try {
      // Send message history + selections to assistant
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          language,
          level,
        }),
      });

      if (!response.ok) {
        throw new Error("Không thể đàm thoại cùng AI lúc này");
      }

      const replyData = await response.json();
      
      const aiMsg: ChatMessage = {
        id: "ai_" + Date.now(),
        sender: "ai",
        text: replyData.text,
        pinyin: replyData.pinyin || "",
        translation: replyData.translation || "",
        corrections: replyData.corrections || [],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      onAddPoints(25); // +25 EXP for doing conversation turn!
    } catch (e: any) {
      setMessages((prev) => [...prev, {
        id: "ai_err_" + Date.now(),
        sender: "ai",
        text: "Hệ thống đàm thoại AI đang bận. Bạn có thể làm mới kết nối.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }]);
    } finally {
      setSending(false);
    }
  };

  const handleClearHistory = () => {
    if (confirm("Bạn có chắc chắn muốn làm mới cuộc đối thoại này?")) {
      setMessages([
        {
          id: "initial",
          sender: "ai",
          text: systemIntroduction,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-150 shadow-sm overflow-hidden flex flex-col h-[520px] animate-fade-in text-slate-800">
      
      {/* Tutor Profile Header banner */}
      <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-500/15 text-indigo-400 flex items-center justify-center font-display font-bold border border-indigo-500/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold font-display">{tutorName}</h3>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] text-slate-400 font-medium">Bản ngữ AI Coach • {level.split(" (")[0]}</span>
            </div>
          </div>
        </div>

        <button
          onClick={handleClearHistory}
          title="Làm mới trò chuyện"
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Stream Thread View */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50">
        {messages.map((msg) => {
          const isAi = msg.sender === "ai";
          return (
            <div 
              key={msg.id} 
              className={`flex items-start gap-2.5 max-w-[85%] ${isAi ? "mr-auto" : "ml-auto flex-row-reverse"}`}
            >
              {/* Profile letter/icon bubble info */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border text-xs font-semibold ${isAi ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'bg-slate-900 text-white border-slate-800'}`}>
                {isAi ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>

              {/* Message Block markup */}
              <div className="space-y-1">
                <div className={`p-4 rounded-2xl text-xs sm:text-sm font-sans leading-relaxed shadow-xs flex flex-col space-y-1.5 ${isAi ? 'bg-white border border-slate-150 text-slate-950 rounded-tl-xs' : 'bg-indigo-600 text-white rounded-tr-xs'}`}>
                  {/* Chinese characters text helper */}
                  {isAi && msg.pinyin && (
                    <span className="font-mono text-xs text-slate-400 leading-none">{msg.pinyin}</span>
                  )}

                  <p className="font-medium text-slate-900 break-words dark-mode-invert">
                    {msg.text}
                  </p>

                  {/* AI Translation disclosure for non-natives */}
                  {isAi && msg.translation && (
                    <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-1 border-dashed">
                      Dịch: {msg.translation}
                    </p>
                  )}

                  {/* Auditory assistance speaker button */}
                  {isAi && (
                    <div className="pt-1 flex justify-end">
                      <button
                        onClick={() => speakMessage(msg.text)}
                        title="Nghe cách phát âm"
                        className="text-[10px] text-indigo-500 hover:text-indigo-700 font-semibold flex items-center gap-0.5 active:scale-95"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>🔊 Phát âm</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Granular Language error correction card embed inside bubble history */}
                {isAi && msg.corrections && msg.corrections.length > 0 && (
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-100 space-y-1.5 text-[11px] animate-fade-in max-w-sm">
                    <div className="flex gap-1 items-center font-bold text-amber-800 uppercase text-[9px]">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Sửa lỗi tin nhắn của bạn:</span>
                    </div>
                    {msg.corrections.map((corr, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <p className="text-red-600 line-through">Bạn viết: "{corr.original}"</p>
                        <p className="text-emerald-700 font-semibold">Nên viết: "{corr.corrected}"</p>
                        <p className="text-slate-500 italic">Lý giải: {corr.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Subtitle Timestamp */}
                <p className={`text-[9px] text-slate-400 font-medium ${isAi ? 'text-left' : 'text-right'}`}>
                  {msg.timestamp}
                </p>
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-400 pl-11">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
            <span>Đối thoại đang truyền tải từ AI...</span>
          </div>
        )}

        <div ref={scrollRef} />
      </div>

      {/* Input keyboard control tray */}
      <div className="bg-white p-3 border-t border-slate-150 flex gap-2">
        <input
          disabled={sending}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={`Nhắn cho ${tutorName}... (ví dụ: 'Hello, how can I improve my fluency?')`}
          className="flex-1 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs sm:text-sm focus:bg-white focus:border-indigo-500 outline-none transition-all font-medium"
          onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
        />
        <button
          disabled={!inputValue.trim() || sending}
          onClick={handleSendMessage}
          className="p-3 bg-indigo-600 hover:bg-slate-950 text-white rounded-xl shadow-xs disabled:opacity-40 flex items-center justify-center shrink-0 transition-all cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
}
