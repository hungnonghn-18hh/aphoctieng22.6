/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Language, SavedWord } from "../types";
import { 
  Plus, Search, BookMarked, Volume2, Trash2, ArrowLeft, ArrowRight, 
  HelpCircle, Sparkles, Loader2, RefreshCcw, CheckCircle2, ChevronRight 
} from "lucide-react";

interface VocabularyNotebookProps {
  language: Language;
  savedWords: SavedWord[];
  onSaveWord: (word: SavedWord) => void;
  onDeleteWord: (id: string) => void;
  onAddExp: (points: number) => void;
}

export default function VocabularyNotebook({
  language,
  savedWords,
  onSaveWord,
  onDeleteWord,
  onAddExp,
}: VocabularyNotebookProps) {
  // Navigation tabs of notebook: deck-view, add-new, flashcards, review-quiz
  const [activeTab, setActiveTab] = useState<"deck" | "add" | "flashcards" | "quiz">("deck");

  // Filtering by language
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(language);
  const filteredWords = savedWords.filter(w => w.language === selectedLanguage);

  // Sound playback helper
  const speakWord = (word: string, lang: Language) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    
    const savedVoice = localStorage.getItem("lingua_tts_voice") || "auto";
    const savedSpeed = localStorage.getItem("lingua_tts_speed") || "1";

    if (lang === Language.CHINESE) {
      u.lang = savedVoice === "tw" ? "zh-TW" : "zh-CN";
    } else {
      u.lang = savedVoice === "uk" ? "en-GB" : "en-US";
    }

    u.rate = parseFloat(savedSpeed);
    window.speechSynthesis.speak(u);
  };

  // -----------------------------------------------------
  // ADD NEW WORD STATE
  // -----------------------------------------------------
  const [newWordInput, setNewWordInput] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState<any>(null);

  const handleLookupWord = async () => {
    if (!newWordInput.trim()) return;
    setLookingUp(true);
    setLookupResult(null);
    try {
      const response = await fetch("/api/gemini/lookup-word", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: newWordInput.trim(),
          language: selectedLanguage,
        }),
      });

      if (!response.ok) {
        throw new Error("Không thể tìm nghĩa từ ngữ lúc này");
      }

      const data = await response.json();
      setLookupResult(data);
    } catch (e: any) {
      alert("Đã xảy ra sự cố: " + e.message);
    } finally {
      setLookingUp(false);
    }
  };

  const handleSaveResult = () => {
    if (!lookupResult || !newWordInput.trim()) return;
    const saveObj: SavedWord = {
      id: "word_" + Date.now(),
      word: newWordInput.trim(),
      pinyin: lookupResult.pinyin || "",
      meaning: lookupResult.meaning,
      example: lookupResult.example,
      exampleMeaning: lookupResult.exampleMeaning,
      language: selectedLanguage,
      createdAt: new Date().toISOString().split("T")[0],
    };
    onSaveWord(saveObj);
    onAddExp(5); // +5 exp for expanding custom glossary
    
    // reset
    setNewWordInput("");
    setLookupResult(null);
    setActiveTab("deck");
  };

  // -----------------------------------------------------
  // FLASHCARDS STATE
  // -----------------------------------------------------
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const handleNextCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCardIndex((prev) => (prev + 1) % filteredWords.length);
    }, 150);
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCardIndex((prev) => (prev - 1 + filteredWords.length) % filteredWords.length);
    }, 150);
  };

  // -----------------------------------------------------
  // REVIEW QUIZ STATE (Generates simple local quiz based on saved word deck)
  // -----------------------------------------------------
  const [quizScore, setQuizScore] = useState(0);
  const [quizActive, setQuizActive] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizQuestion, setQuizQuestion] = useState<{ word: string, corrMeaning: string, options: string[] } | null>(null);
  const [quizSelectedResult, setQuizSelectedResult] = useState<string | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  const initQuiz = () => {
    if (filteredWords.length < 4) {
      alert("Bạn cần lưu ít nhất 4 từ vựng trong sổ tay để mở bài kiểm tra trắc nghiệm");
      return;
    }
    setQuizScore(0);
    setQuizIndex(0);
    setQuizActive(true);
    generateQuizQuestion(0);
  };

  const generateQuizQuestion = (qIdx: number) => {
    setQuizSelectedResult(null);
    setQuizChecked(false);

    // Question word is the target word
    const target = filteredWords[qIdx % filteredWords.length];
    
    // Pick 3 random distractor meanings
    const distractors = filteredWords
      .filter((w) => w.id !== target.id)
      .map((w) => w.meaning);
    
    // Shuffle the distractor options
    const rawOptions = [target.meaning];
    while (rawOptions.length < 4 && distractors.length > 0) {
      const randomOpt = distractors[Math.floor(Math.random() * distractors.length)];
      if (!rawOptions.includes(randomOpt)) {
        rawOptions.push(randomOpt);
      }
    }

    // shuffle candidates
    const shuffledOptions = rawOptions.sort(() => Math.random() - 0.5);

    setQuizQuestion({
      word: target.word,
      corrMeaning: target.meaning,
      options: shuffledOptions
    });
  };

  const handleQuizAnswer = (opt: string) => {
    if (quizChecked) return;
    setQuizSelectedResult(opt);
  };

  const handleQuizSubmit = () => {
    if (!quizQuestion || quizChecked) return;
    setQuizChecked(true);
    if (quizSelectedResult === quizQuestion.corrMeaning) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const handleQuizNext = () => {
    const limits = Math.min(filteredWords.length, 5); // quiz over up to 5 words max
    if (quizIndex < limits - 1) {
      setQuizIndex((prev) => prev + 1);
      generateQuizQuestion(quizIndex + 1);
    } else {
      // Completed local dictionary review quiz!
      const bonus = quizScore * 5;
      onAddExp(bonus);
      setQuizActive(false);
      alert(`Kiểm tra thành công! Bạn trả lời đúng ${quizScore} câu và nhận được +${bonus} EXP.`);
      setActiveTab("deck");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      {/* Floating Mode Navigation Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-xs flex flex-wrap items-center justify-between gap-4">
        {/* Language option */}
        <div className="flex gap-2">
          <button
            onClick={() => { setSelectedLanguage(Language.ENGLISH); setCardIndex(0); setQuizActive(false); }}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${selectedLanguage === Language.ENGLISH ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500'}`}
          >
            🇺🇸 English Deck
          </button>
          <button
            onClick={() => { setSelectedLanguage(Language.CHINESE); setCardIndex(0); setQuizActive(false); }}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${selectedLanguage === Language.CHINESE ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'}`}
          >
            🇨🇳 Chinese Deck
          </button>
        </div>

        {/* Notebook Mode Selector */}
        <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => { setActiveTab("deck"); setQuizActive(false); }}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${activeTab === "deck" && !quizActive ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
          >
            Sổ thuật ngữ ({filteredWords.length})
          </button>
          <button
            onClick={() => { setActiveTab("add"); setQuizActive(false); }}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${activeTab === "add" && !quizActive ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
          >
            ➕ Tra Từ & Lưu AI
          </button>
          <button
            disabled={filteredWords.length === 0}
            onClick={() => { setActiveTab("flashcards"); setQuizActive(false); }}
            className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-transparent text-slate-500"
          >
            📇 Flashcards (Thẻ nhớ)
          </button>
          <button
            disabled={filteredWords.length < 4}
            onClick={() => { setActiveTab("quiz"); initQuiz(); }}
            className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-transparent text-slate-500"
          >
            🎯 Đố vui trắc nghiệm
          </button>
        </div>
      </div>

      {/* -----------------------------------------------------
          TAB 1: DECK VIEW MODE
          ----------------------------------------------------- */}
      {activeTab === "deck" && !quizActive && (
        <div className="space-y-4">
          {filteredWords.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-150 space-y-4 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto">
                <BookMarked className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-800">Sổ từ hiện đang trống</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">Mỗi khi bạn gõ tra cứu, AI sẽ lưu chúng vào đây kèm nghĩa dịch, pinyin, và ví dụ đàm thoại thực tế.</p>
              </div>
              <button
                onClick={() => setActiveTab("add")}
                className="inline-flex items-center gap-1 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-xl"
              >
                <Plus className="w-4 h-4" />
                <span>Tra từ vựng đầu tiên của bạn</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredWords.map((word) => (
                <div 
                  key={word.id} 
                  className="bg-white rounded-2xl p-5 border border-slate-150 hover:border-indigo-200 transition-all shadow-xs flex flex-col justify-between group space-y-4 animate-fade-in"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap gap-1 items-center">
                          {word.pinyin && (
                            <span className="text-[9px] bg-emerald-50 text-emerald-800 font-mono px-1.5 py-0.5 rounded font-black">
                              {word.pinyin}
                            </span>
                          )}
                          {word.level && (
                            <span className="text-[9px] bg-sky-50 text-sky-800 px-1.5 py-0.5 rounded font-black">
                              {word.level}
                            </span>
                          )}
                          {word.word_type && (
                            <span className="text-[9px] bg-indigo-50 text-indigo-800 px-1.5 py-0.5 rounded font-black">
                              {word.word_type}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-extrabold font-display text-slate-900 mt-1">{word.word}</h3>
                      </div>

                      <button
                        onClick={() => speakWord(word.word, word.language)}
                        className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 hover:text-indigo-600 flex items-center justify-center active:scale-95 shrink-0"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    {word.image_url && (
                      <div className="w-full aspect-[4/3] rounded-xl overflow-hidden border border-slate-200/50 bg-slate-100">
                        <img
                          src={word.image_url}
                          referrerPolicy="no-referrer"
                          alt={word.word}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <p className="text-xs text-slate-600 font-extrabold pl-2 border-l-2 border-indigo-500">
                      Nghĩa: {word.meaning}
                    </p>

                    <div className="text-[11px] bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1">
                      <p className="text-slate-800 font-medium">Ví dụ: {word.example}</p>
                      <p className="text-slate-400 italic">Dịch: {word.exampleMeaning}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-50">
                    <span>Đã lưu: {word.createdAt}</span>
                    <button
                      onClick={() => onDeleteWord(word.id)}
                      className="text-red-400 hover:text-red-600 p-1 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* -----------------------------------------------------
          TAB 2: ADD NEW INTELLIGENT SEARCH VIEW
          ----------------------------------------------------- */}
      {activeTab === "add" && !quizActive && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-150 shadow-sm max-w-2xl mx-auto space-y-6">
          <div className="space-y-1.5 text-center">
            <h3 className="text-lg font-display font-semibold tracking-tight">Tra cứu tự động & Lưu trữ bằng Trí Tuệ Nhân Tạo</h3>
            <p className="text-xs text-slate-500">Gõ từ bạn gặp khi đọc báo, nghe tin. AI sẽ tìm cách định nghĩa, phiên âm quốc tế và lấy ví dụ chuẩn.</p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newWordInput}
              onChange={(e) => setNewWordInput(e.target.value)}
              placeholder={`Nhập từ vựng tiếng nước ngoài... (ví dụ: 'phenomenon' hoặc '咖啡')`}
              className="flex-1 bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs sm:text-sm focus:bg-white focus:border-indigo-500 outline-none transition-all font-medium"
              onKeyDown={(e) => e.key === "Enter" && handleLookupWord()}
            />
            <button
              disabled={lookingUp || !newWordInput.trim()}
              onClick={handleLookupWord}
              className="px-4 py-2.5 bg-slate-900 text-white hover:bg-indigo-600 rounded-xl text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed shrink-0 flex items-center gap-1 cursor-pointer"
            >
              {lookingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Tìm nghĩa AI</span>
            </button>
          </div>

          {/* AI Search Lookup Result Panel */}
          {lookupResult && (
            <div className="p-5 bg-slate-50/50 border border-slate-150 rounded-2xl animate-fade-in space-y-4">
              <div className="flex justify-between items-start border-b pb-2">
                <div>
                  <span className="text-[10px] bg-slate-900 text-white font-semibold font-mono px-2 py-0.5 rounded">Phiên âm: {lookupResult.pinyin}</span>
                  <h4 className="text-xl font-bold font-display text-slate-950 mt-1">{newWordInput}</h4>
                </div>
                <button
                  onClick={() => speakWord(newWordInput, selectedLanguage)}
                  className="p-2 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                <span className="font-bold text-slate-400 uppercase text-[9px]">Nghĩa dịch tiếng Việt:</span>
                <p className="text-slate-800 font-semibold bg-white p-3 rounded-lg border border-slate-100">{lookupResult.meaning}</p>
              </div>

              <div className="space-y-1 text-xs">
                <span className="font-bold text-slate-400 uppercase text-[9px]">Câu ví dụ trong văn cảnh:</span>
                <div className="bg-indigo-50/20 p-3.5 border border-indigo-100 rounded-lg space-y-1">
                  <p className="text-slate-800 font-medium">{lookupResult.example}</p>
                  <p className="text-slate-500 italic pl-1 border-l border-slate-300">{lookupResult.exampleMeaning}</p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleSaveResult}
                  className="px-5 py-2.5 bg-indigo-600 text-white hover:bg-slate-950 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Lưu từ vựng vào Sổ Tây (+5 EXP)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* -----------------------------------------------------
          TAB 3: DOUBLE-SIDED FLASHCARDS STUDY MODE
          ----------------------------------------------------- */}
      {activeTab === "flashcards" && !quizActive && filteredWords.length > 0 && (
        <div className="max-w-md mx-auto space-y-6">
          <div className="text-center space-y-1">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Học tập qua thẻ Flashcards</h3>
            <p className="text-xs text-slate-400">Ấn lật thẻ để kiểm tra từ, phát âm âm điệu phản hồi tự nhiên.</p>
          </div>

          {/* Flashcard container */}
          <div 
            onClick={() => setIsFlipped(!isFlipped)}
            className="w-full aspect-[4/3] bg-white rounded-3xl border border-slate-150 shadow-md cursor-pointer hover:shadow-lg transition-all relative select-none"
          >
            {/* Front of card */}
            {!isFlipped ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 space-y-4 text-center animate-fade-in">
                {filteredWords[cardIndex].pinyin && (
                  <span className="text-[10px] uppercase tracking-wider font-mono font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                    {filteredWords[cardIndex].pinyin}
                  </span>
                )}
                <h2 className="text-3xl font-bold font-display text-slate-950">{filteredWords[cardIndex].word}</h2>
                <span className="text-xs text-indigo-500 font-semibold group-hover:underline">Nhấp để xem Nghĩa</span>
              </div>
            ) : (
              /* Back of card */
              <div className="absolute inset-0 bg-slate-950 text-white rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-3 animate-fade-in">
                <h4 className="text-xl font-semibold text-indigo-400">{filteredWords[cardIndex].meaning}</h4>
                <div className="space-y-1 max-w-xs text-xs text-slate-300">
                  <p className="font-semibold text-white">Ví dụ: {filteredWords[cardIndex].example}</p>
                  <p className="text-slate-400 italic">"{filteredWords[cardIndex].exampleMeaning}"</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); speakWord(filteredWords[cardIndex].word, filteredWords[cardIndex].language); }}
                  className="p-1 px-3 bg-white/10 hover:bg-white/20 rounded-md text-[11px] font-semibold flex items-center gap-1 text-white"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>🔊 Luyện phát âm</span>
                </button>
              </div>
            )}
          </div>

          {/* Flashcards controls */}
          <div className="flex items-center justify-between">
            <button
              onClick={handlePrevCard}
              className="w-10 h-10 rounded-full bg-white border border-slate-200 hover:bg-slate-50 flex items-center justify-center shadow-xs"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <span className="text-xs text-slate-500 font-semibold">Tờ {cardIndex + 1}/{filteredWords.length}</span>
            <button
              onClick={handleNextCard}
              className="w-10 h-10 rounded-full bg-white border border-slate-200 hover:bg-slate-50 flex items-center justify-center shadow-xs"
            >
              <ArrowRight className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------
          TAB 4: ACTIVE RECALL REVIEW QUIZ GAMEPLAY
          ----------------------------------------------------- */}
      {quizActive && quizQuestion && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-150 shadow-sm max-w-xl mx-auto space-y-6">
          {/* Question Text bar */}
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs text-slate-400">
              <span className="font-bold">Trắc nghiệm Sổ từ vựng</span>
              <span>Đại lượng {quizIndex + 1}/{Math.min(filteredWords.length, 5)}</span>
            </div>
            
            <div className="p-6 bg-slate-50 rounded-2xl text-center border border-slate-100 space-y-3">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block">Tìm định nghĩa thích hợp cho:</span>
              <h3 className="text-2xl font-bold font-display text-slate-950">{quizQuestion.word}</h3>
              <button
                onClick={() => speakWord(quizQuestion.word, selectedLanguage)}
                className="inline-flex items-center gap-1 bg-white p-1 px-2.5 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-600 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Nghe phát âm</span>
              </button>
            </div>
          </div>

          {/* Candidates */}
          <div className="space-y-2">
            {quizQuestion.options.map((opt: string, idx: number) => {
              const isSelected = quizSelectedResult === opt;
              const isCorrectOpt = opt === quizQuestion.corrMeaning;
              
              let cardStyle = "border-slate-200 hover:bg-slate-50";
              if (isSelected && !quizChecked) {
                cardStyle = "border-indigo-600 bg-indigo-50/55 text-indigo-950 ring-1 ring-indigo-600";
              } else if (quizChecked) {
                if (isCorrectOpt) {
                  cardStyle = "border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold";
                } else if (isSelected) {
                  cardStyle = "border-orange-600 bg-orange-50 text-orange-950";
                } else {
                  cardStyle = "border-slate-100 opacity-60";
                }
              }

              return (
                <button
                  key={idx}
                  disabled={quizChecked}
                  onClick={() => handleQuizAnswer(opt)}
                  className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-all ${cardStyle}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {/* Navigation Action */}
          <div className="flex justify-end pt-3 border-t border-slate-100">
            {!quizChecked ? (
              <button
                disabled={!quizSelectedResult}
                onClick={handleQuizSubmit}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold disabled:opacity-40"
              >
                Nộp câu trả lời
              </button>
            ) : (
              <button
                onClick={handleQuizNext}
                className="px-5 py-2.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-xs font-semibold flex items-center gap-1"
              >
                <span>{quizIndex === Math.min(filteredWords.length, 5) - 1 ? "Xem tổng quan điểm EXP" : "Tiếp theo"}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
