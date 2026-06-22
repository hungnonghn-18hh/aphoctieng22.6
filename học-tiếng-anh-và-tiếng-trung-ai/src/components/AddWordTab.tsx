import React, { useState, useEffect } from "react";
import { lookupVocabularyWord, bulkLookupWords, GeminiWordDetails } from "../geminiClient";
import { saveWord, fetchDecks, saveDeck, VocabularyWord, CustomDeck } from "../supabaseClient";
import {
  FolderPlus,
  BookOpen,
  Sparkles,
  Layers,
  Plus,
  Trash2,
  Folder,
  Check,
  PlusCircle,
  HelpCircle,
  Image,
  CheckCircle,
  AlertCircle,
  Loader2,
  Bookmark
} from "lucide-react";

interface AddWordTabProps {
  userId: string | null;
  targetLang: "English" | "Chinese";
  onAddExp: (amount: number) => void;
  onRefreshWords: () => void;
  recentWords: VocabularyWord[];
}

export default function AddWordTab({
  userId,
  targetLang,
  onAddExp,
  onRefreshWords,
  recentWords,
}: AddWordTabProps) {
  // Tabs: "single" or "bulk"
  const [subTab, setSubTab] = useState<"single" | "bulk">("single");

  // Custom Decks state
  const [decks, setDecks] = useState<CustomDeck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>("default");
  const [showNewDeckForm, setShowNewDeckForm] = useState(false);
  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckDesc, setNewDeckDesc] = useState("");
  const [deckLoading, setDeckLoading] = useState(false);

  // Single word lookup state
  const [wordInput, setWordInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [wasSearched, setWasSearched] = useState(false);

  // Populated single word fields
  const [meaning, setMeaning] = useState("");
  const [pinyin, setPinyin] = useState("");
  const [wordType, setWordType] = useState("");
  const [level, setLevel] = useState("");
  const [example, setExample] = useState("");
  const [exampleMeaning, setExampleMeaning] = useState("");
  const [visualKeywords, setVisualKeywords] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  // Bulk Import state
  const [bulkInput, setBulkInput] = useState("");
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [bulkProgress, setBulkProgress] = useState("");
  const [bulkError, setBulkError] = useState("");
  const [bulkResult, setBulkResult] = useState<GeminiWordDetails[]>([]);

  // Load Decks on init or user changes
  const loadDecks = async () => {
    try {
      const folderList = await fetchDecks(userId);
      setDecks(folderList);
    } catch (err) {
      console.error("Failed to load decks:", err);
    }
  };

  useEffect(() => {
    loadDecks();
  }, [userId]);

  // Create new Custom Deck
  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeckName.trim()) return;

    setDeckLoading(true);
    try {
      const deck = await saveDeck(userId, {
        name: newDeckName.trim(),
        description: newDeckDesc.trim(),
      });
      setDecks((prev) => [deck, ...prev]);
      setSelectedDeckId(deck.id.toString());
      setNewDeckName("");
      setNewDeckDesc("");
      setShowNewDeckForm(false);

      // Cute toast
      const bubble = document.createElement("div");
      bubble.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-indigo-600 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-indigo-400 animate-bounce";
      bubble.innerText = `📂 Tạo bộ thẻ "${deck.name}" thành công!`;
      document.body.appendChild(bubble);
      setTimeout(() => bubble.remove(), 2000);
    } catch (err) {
      console.error("Failed to create deck:", err);
    } finally {
      setDeckLoading(false);
    }
  };

  // Perform Gemini single word lookup
  const handleAISearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanWord = wordInput.trim();
    if (!cleanWord) {
      setErrorMsg("Vui lòng điền từ cần tra cứu.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setStatusMsg("Hệ thống Gemini AI đang nghiên cứu ngữ nghĩa học...");
    setWasSearched(false);

    try {
      const details = await lookupVocabularyWord(cleanWord, targetLang);

      setMeaning(details.meaning);
      setPinyin(details.pinyin);
      setWordType(details.word_type);
      setLevel(details.level || (targetLang === "English" ? "B1" : "HSK 3"));
      setExample(details.example);
      setExampleMeaning(details.exampleMeaning);
      setVisualKeywords(details.visualKeywords);
      setImageUrl(details.imageUrl);
      setWasSearched(true);
      setStatusMsg("");
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Không thể phân tích từ vựng vào lúc này.");
      setStatusMsg("");
    } finally {
      setLoading(false);
    }
  };

  // Save parsed single word
  const handleSaveWord = async () => {
    if (!wordInput.trim() || !meaning.trim()) {
      setErrorMsg("Từ vựng và định nghĩa không được để trống.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      await saveWord(userId, {
        word: wordInput.trim(),
        language: targetLang,
        meaning: meaning.trim(),
        pinyin: pinyin.trim(),
        word_type: wordType.trim() || "Từ vựng",
        example: example.trim(),
        example_meaning: exampleMeaning.trim(),
        status: "forgot",
        level: level.trim() || "Học thuật",
        visual_keywords: visualKeywords.trim(),
        image_url: imageUrl.trim(),
        deck_id: selectedDeckId === "default" ? null : selectedDeckId,
      });

      // Clear search inputs
      setWordInput("");
      setMeaning("");
      setPinyin("");
      setWordType("");
      setLevel("");
      setExample("");
      setExampleMeaning("");
      setVisualKeywords("");
      setImageUrl("");
      setWasSearched(false);

      onAddExp(15); // +15 XP for rich vocabulary saving
      onRefreshWords();

      const bubble = document.createElement("div");
      bubble.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-emerald-400 animate-bounce";
      bubble.innerText = `✨ Đã thêm một từ vựng song mã mới! Nhận +15 EXP 💎`;
      document.body.appendChild(bubble);
      setTimeout(() => bubble.remove(), 2500);
    } catch (err: any) {
      setErrorMsg("Lỗi khi lưu trữ từ mới: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Bulk process words parsing
  const handleBulkProcess = async () => {
    if (!bulkInput.trim()) {
      setBulkError("Vui lòng nhập danh sách từ vựng.");
      return;
    }

    setBulkProcessing(true);
    setBulkError("");
    setBulkProgress("Gemini đang tách bộ tuyến tính và phân tách lớp ngữ cảnh...");
    setBulkResult([]);

    // Split words by commas, semicolons or newlines
    const words = bulkInput
      .split(/[\n,;]+/)
      .map((w) => w.trim())
      .filter((w) => w.length > 0);

    if (words.length === 0) {
      setBulkError("Không tìm thấy từ vựng hợp lệ để xử lý.");
      setBulkProcessing(false);
      return;
    }

    if (words.length > 15) {
      setBulkError("Để đảm bảo phân tích ngữ cảnh chuẩn xác, vui lòng nhập tối đa 15 từ mỗi lượt.");
      setBulkProcessing(false);
      return;
    }

    try {
      setBulkProgress(`Đang xử lý ${words.length} từ vựng... Đang áp dụng Thuyết Mã Hóa Kép của GS. Allan Paivio`);
      const results = await bulkLookupWords(words, targetLang);
      setBulkResult(results);
      setBulkProgress("");
    } catch (err: any) {
      console.error(err);
      setBulkError(err.message || "Quá trình phân tích hàng loạt gặp lỗi.");
    } finally {
      setBulkProcessing(false);
    }
  };

  // Save all processed bulk words
  const handleSaveBulkResult = async () => {
    if (bulkResult.length === 0) return;

    setBulkProcessing(true);
    setBulkError("");
    try {
      let savedCount = 0;
      for (const wordData of bulkResult) {
        await saveWord(userId, {
          word: wordData.word || "",
          language: targetLang,
          meaning: wordData.meaning,
          pinyin: wordData.pinyin,
          word_type: wordData.word_type,
          example: wordData.example,
          example_meaning: wordData.exampleMeaning,
          status: "forgot",
          level: wordData.level,
          visual_keywords: wordData.visualKeywords,
          image_url: wordData.imageUrl,
          deck_id: selectedDeckId === "default" ? null : selectedDeckId,
        });
        savedCount++;
      }

      const totalXPGained = savedCount * 15;
      onAddExp(totalXPGained);
      onRefreshWords();

      setBulkInput("");
      setBulkResult([]);

      const bubble = document.createElement("div");
      bubble.className = "fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-indigo-600 text-white font-bold text-xs px-6 py-3 rounded-full shadow-lg border border-indigo-400 animate-bounce";
      bubble.innerText = `🎉 Đã lưu ${savedCount} từ hàng loạt chuẩn khoa học! Nhận +${totalXPGained} EXP 💎`;
      document.body.appendChild(bubble);
      setTimeout(() => bubble.remove(), 3500);
    } catch (err: any) {
      setBulkError("Lỗi trong quá trình lưu trữ hàng loạt: " + err.message);
    } finally {
      setBulkProcessing(false);
    }
  };

  // Filter recent list in active language space
  const filteredRecents = recentWords.filter((w) => w.language === targetLang).slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Dynamic Deck Controller Setup */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm shadow-slate-100/50 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-1 px-2.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs">📂 Bộ thẻ (Decks)</span>
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Phân tủ lưu trữ</h3>
              <p className="text-[10px] text-slate-400 font-semibold">Tách biệt bài học theo chủ đề, giáo trình hoặc lịch họp.</p>
            </div>
          </div>
          
          <button
            onClick={() => setShowNewDeckForm(!showNewDeckForm)}
            className="px-3.5 py-1.5 border border-indigo-150 hover:bg-indigo-50 text-indigo-700 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Tạo Bộ Thẻ Mới</span>
          </button>
        </div>

        {/* Create Deck Inline Form */}
        {showNewDeckForm && (
          <form onSubmit={handleCreateDeck} className="bg-slate-50 border border-slate-150 rounded-2xl p-4 space-y-3 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Tên bộ từ vựng *</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Oxford Advanced, HSK 5 Chuyên sâu..."
                  value={newDeckName}
                  onChange={(e) => setNewDeckName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white outline-none focus:border-indigo-500 font-semibold"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Mô tả ngắn gọn</label>
                <input
                  type="text"
                  placeholder="Mục tiêu hoặc ngày tạo..."
                  value={newDeckDesc}
                  onChange={(e) => setNewDeckDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white outline-none focus:border-indigo-500 font-medium"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 text-xs pt-1">
              <button
                type="button"
                onClick={() => setShowNewDeckForm(false)}
                className="px-3 py-1.5 hover:bg-slate-200 text-slate-500 rounded-lg font-bold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={deckLoading}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer"
              >
                {deckLoading && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Ghi danh</span>
              </button>
            </div>
          </form>
        )}

        {/* Selector panel */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-500 whitespace-nowrap">Đang lưu vào bộ:</label>
          <div className="flex-1 flex gap-2">
            <select
              value={selectedDeckId}
              onChange={(e) => setSelectedDeckId(e.target.value)}
              className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-700 outline-none focus:border-indigo-500 focus:bg-white cursor-pointer transition-all"
            >
              <option value="default">📂 [Mặc Định] Sổ lưu hệ thống</option>
              {decks.map((deck) => (
                <option key={deck.id} value={deck.id}>
                  📂 {deck.name} ({recentWords.filter((w) => w.deck_id === deck.id.toString()).length} từ)
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Tab bar */}
      <div className="flex gap-2.5 bg-slate-100 p-1 rounded-2xl border border-slate-200 w-fit">
        <button
          onClick={() => setSubTab("single")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            subTab === "single"
              ? "bg-white text-slate-800 shadow-sm"
              : "text-slate-500 hover:text-slate-800 cursor-pointer"
          }`}
        >
          🔍 Tra cứu học thuật đơn từ
        </button>
        <button
          onClick={() => setSubTab("bulk")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            subTab === "bulk"
              ? "bg-white text-slate-800 shadow-sm"
              : "text-slate-500 hover:text-slate-800 cursor-pointer"
          }`}
        >
          ⚡ Nhập hàng loạt AI (Dual-Coding)
        </button>
      </div>

      {subTab === "single" ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* LEFT SIDE: Input lookup */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm shadow-slate-100/50 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-800 font-display">
                    Nghiên Cứu Song Mã (Single Point AI)
                  </h2>
                  <p className="text-slate-400 text-[10px] uppercase font-bold mt-0.5 tracking-wider">
                    {targetLang === "English" ? "🇺🇸 English AI Lens" : "🇨🇳 CHINESE AI LENS (中文)"}
                  </p>
                </div>
                <span className="text-base text-indigo-600">✨</span>
              </div>

              <form onSubmit={handleAISearch} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block">
                    {targetLang === "English" ? "Nhập từ tiếng Anh" : "Nhập từ/chữ tiếng Trung"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={targetLang === "English" ? "Ví dụ: resilient, ambiguous" : "Ví dụ: 苹果, 谦虚"}
                      value={wordInput}
                      onChange={(e) => setWordInput(e.target.value)}
                      className="flex-1 px-4 py-3 border border-slate-200 rounded-2xl text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-semibold"
                      disabled={loading}
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 bg-slate-900 hover:bg-slate-805 text-white rounded-2xl text-xs font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      {loading ? (
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      ) : (
                        "Khám Phá AI"
                      )}
                    </button>
                  </div>
                </div>
              </form>

              {statusMsg && (
                <div className="p-4 bg-indigo-50 text-indigo-700 rounded-2xl border border-indigo-100/50 flex items-center gap-3 animate-pulse text-xs leading-relaxed font-semibold">
                  <span>🧠</span>
                  <div>
                    <p className="font-extrabold text-slate-800">Trí Tuệ Nhân Tạo đang phân tích sâu...</p>
                    <p className="text-[10px] mt-0.5 text-indigo-600/95">{statusMsg}</p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100 text-xs text-center font-bold">
                  ⚠️ {errorMsg}
                </div>
              )}

              {/* Form with populated AI insights */}
              {wasSearched && (
                <div className="space-y-4 pt-4 border-t border-slate-100 animate-fade-in">
                  <p className="text-[11px] font-bold text-sky-600 tracking-wider uppercase flex items-center gap-1">
                    <span>🤖</span> Kết Quả Phân Tích Song Mã (Dual-Coding)
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Phiên âm / IPA / Pinyin</label>
                      <input
                        type="text"
                        value={pinyin}
                        onChange={(e) => setPinyin(e.target.value)}
                        className="w-full px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-mono font-bold text-slate-700"
                        placeholder="Không có"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Loại từ</label>
                      <input
                        type="text"
                        value={wordType}
                        onChange={(e) => setWordType(e.target.value)}
                        className="w-full px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-bold text-slate-700"
                        placeholder="Danh từ, Động từ..."
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Ý nghĩa chính xác</label>
                      <input
                        type="text"
                        value={meaning}
                        onChange={(e) => setMeaning(e.target.value)}
                        className="w-full px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-extrabold text-slate-800"
                        placeholder="Giải thích ngắn gọn nghĩa tiếng Việt"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Minh chứng phân loại (Level)</label>
                      <input
                        type="text"
                        value={level}
                        onChange={(e) => setLevel(e.target.value)}
                        className="w-full px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-bold text-indigo-700"
                        placeholder="Nâng cấp phân nhóm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Câu ví dụ thực tế</label>
                    <textarea
                      rows={2}
                      value={example}
                      onChange={(e) => setExample(e.target.value)}
                      className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 resize-none font-semibold text-slate-700"
                      placeholder="Một câu hoàn hảo sử dụng từ ngữ..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Dịch nghĩa câu ví dụ</label>
                    <textarea
                      rows={2}
                      value={exampleMeaning}
                      onChange={(e) => setExampleMeaning(e.target.value)}
                      className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 resize-none font-semibold text-slate-500"
                      placeholder="Ý nghĩa tiếng Việt mượt mà..."
                    />
                  </div>

                  {/* Dual coding image keywords and illustration */}
                  <div className="border-t border-slate-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Visual Keywords (Từ khóa ảnh)</label>
                        <input
                          type="text"
                          value={visualKeywords}
                          onChange={(e) => {
                            setVisualKeywords(e.target.value);
                            setImageUrl(`https://images.unsplash.com/featured/400x300/?${encodeURIComponent(e.target.value)}`);
                          }}
                          className="w-full px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-semibold font-mono text-slate-600"
                          placeholder="Ví dụ: beach, tree, summer"
                        />
                      </div>
                      <div className="p-3 bg-indigo-50/40 rounded-2xl border border-indigo-100/60 text-[10px] text-indigo-800 leading-relaxed font-semibold">
                        📸 <strong>Allan Paivio Thuyết:</strong> Não bộ ghi nhớ x2 tốt hơn khi hiển thị hình ảnh chuẩn xác theo ngữ cảnh câu ví dụ. Các từ khóa sẽ tự động cập nhật đường dẫn ảnh.
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Minh họa thực tế (Visual Preview)</span>
                      <div className="aspect-[4/3] w-full rounded-2xl bg-slate-100/60 border border-slate-200 overflow-hidden flex items-center justify-center relative">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            referrerPolicy="no-referrer"
                            alt="Context visualization"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-4 text-slate-400">
                            <Image className="w-8 h-8 mx-auto stroke-1" />
                            <span className="text-[10px] mt-1.5 block">Đang kết xuất ảnh...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveWord}
                    className="w-full mt-4 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black font-display shadow-md shadow-emerald-100 active:scale-95 cursor-pointer transition-all flex items-center justify-center gap-1.5"
                  >
                    🚀 GHI NHỚ HIỆU QUẢ SONG MÃ (+15 XP)
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDE: Recents and Info */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-gradient-to-tr from-sky-600 to-indigo-700 rounded-3xl p-6 text-white shadow-md shadow-sky-100 flex flex-col justify-between min-h-52">
              <div>
                <h3 className="text-xs font-black font-display flex items-center gap-2 uppercase tracking-wide">
                  <span>🧠</span> Thuyết mã hóa kép Dual-Coding
                </h3>
                <p className="text-[11px] leading-relaxed text-indigo-50 mt-3 font-semibold">
                  Mô hình được phát triển bởi GS. Allan Paivio. Bộ não sử dụng đồng thời hai kênh: Ngôn ngữ (verbal) và Hình ảnh tượng hình (visual) để mã hóa từ vựng. Khi hai tuyến này kết nối, bộ thu nhận của tế bào thần kinh tăng cường ghi nhớ sâu hơn tới 200%.
                </p>
              </div>
              <div className="bg-white/10 p-3.5 rounded-2xl border border-white/10 text-[10px] leading-relaxed text-indigo-50 font-bold mt-4">
                💡 LinguaLogic tự động phân loại IPA, Từ loại, Ví dụ thực tế và lấy ảnh từ LoreFlickr theo đúng văn cảnh từ vựng.
              </div>
            </div>

            {/* Recents */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm shadow-slate-100">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">
                Bài học vừa tiếp thu gần đây
              </h3>

              {filteredRecents.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs font-medium">
                  Chưa có từ mới được thêm trong không gian này.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRecents.map((w, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-150 text-xs space-y-2 relative group hover:border-indigo-150 transition">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-800 text-[13px]">{w.word}</span>
                          <span className="text-[10px] text-indigo-600 font-bold ml-2 font-mono">{w.pinyin}</span>
                        </div>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">{w.word_type}</span>
                      </div>
                      <p className="text-slate-600 font-extrabold leading-relaxed">
                        👉 {w.meaning}
                      </p>
                      
                      {w.image_url && (
                        <div className="w-full h-24 rounded-lg overflow-hidden border bg-slate-200">
                          <img
                            src={w.image_url}
                            referrerPolicy="no-referrer"
                            alt={w.word}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* BULK IMPORT VIEW */
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm shadow-slate-100 space-y-6">
          <div className="max-w-2xl text-center mx-auto space-y-2">
            <h3 className="text-base font-extrabold text-slate-800 font-display">
              Nhập Từ Vựng Hàng Loạt & Đồng Bộ Ảnh Khoa Học
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed max-w-lg mx-auto font-medium">
              Sao chép danh sách từ vựng từ file Word, Excel, Chrome hoặc bài báo. Phân tách tự do bởi dấu phẩy, dấu chấm phẩy hoặc xuống dòng.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest block">
                  Dán danh sách từ vựng cần thu nạp (Tối đa 15 từ)
                </label>
                <textarea
                  rows={6}
                  placeholder={
                    targetLang === "English"
                      ? "Ví dụ:\nvulnerable, stubborn, look forward to; persistent\nhypothesis"
                      : "Ví dụ:\n坚持, 苹果; 谦虚\n努力"
                  }
                  value={bulkInput}
                  onChange={(e) => setBulkInput(e.target.value)}
                  className="w-full p-4 border border-slate-200 rounded-2xl text-xs sm:text-sm font-semibold bg-slate-50/30 outline-none focus:bg-white focus:border-indigo-500 transition-all resize-none leading-relaxed"
                  disabled={bulkProcessing}
                />
              </div>

              {bulkProgress && (
                <div className="p-4 bg-indigo-50 text-indigo-700 border border-indigo-150 rounded-2xl flex items-center gap-3 animate-pulse text-xs leading-relaxed font-bold">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0 text-indigo-600" />
                  <div>
                    <span className="block text-slate-800">Trí tuệ nhân tạo đang song hành phân tích...</span>
                    <span className="block text-[10px] text-indigo-500 mt-0.5">{bulkProgress}</span>
                  </div>
                </div>
              )}

              {bulkError && (
                <div className="p-4 bg-rose-50 text-rose-600 border border-rose-150 rounded-2xl text-xs font-bold">
                  ⚠️ {bulkError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={bulkProcessing || !bulkInput.trim()}
                  onClick={handleBulkProcess}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  {bulkProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Phân tích & Tự động ghép tài liệu AI 🚀</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-2 bg-slate-50 rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
              <div className="space-y-3.5 text-xs text-slate-600">
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest block">Hướng dẫn xử lý thần tốc</span>
                <p className="font-semibold leading-relaxed">
                  1. Hãy dán từ vựng thô vào khung văn bản.
                </p>
                <p className="font-semibold leading-relaxed">
                  2. Chọn bộ thẻ (Deck) tương ứng mục tiêu học tập ở đầu trang để quản lý khoa học.
                </p>
                <p className="font-semibold leading-relaxed">
                  3. Sau khi bấm phân tích bản thảo, AI sẽ làm việc với dữ liệu ngữ cảnh (Phát âm IPA/Pinyin, Phân loại, Câu ví dụ ngữ cảnh, Cấp độ học thuật và từ khóa ảnh).
                </p>
                <p className="font-semibold leading-relaxed">
                  4. Duyệt lại bảng kết quả và bấm lưu toàn bộ để sở hữu giáo án song mã riêng tư của bạn!
                </p>
              </div>
              <div className="bg-indigo-50 border border-indigo-150 p-3 rounded-xl text-[10px] text-indigo-800 font-extrabold mt-4">
                💎 Mỗi từ vựng lưu trữ hoàn chỉnh theo thuyết song mã sẽ trị giá xứng đáng +15 EXP trong hồ sơ cá nhân.
              </div>
            </div>
          </div>

          {/* BULK RESULT PREVIEW LIST */}
          {bulkResult.length > 0 && (
            <div className="pt-6 border-t border-slate-100 space-y-4 animate-fade-in">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                    <span>Dự thảo thẻ học song mã ({bulkResult.length} từ đã sãn sàng)</span>
                  </h4>
                  <p className="text-[10px] text-slate-400 font-semibold">Tất cả tài liệu từ vựng và ảnh Unsplash gốc đã được Gemini phê chuẩn.</p>
                </div>
                
                <button
                  type="button"
                  onClick={handleSaveBulkResult}
                  disabled={bulkProcessing}
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black transition shadow-md shadow-emerald-50 cursor-pointer active:scale-95 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>XÁC NHẬN LƯU TẤT CẢ (+{bulkResult.length * 15} XP)</span>
                </button>
              </div>

              {/* Grid cards listing parsed objects */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {bulkResult.map((word, index) => (
                  <div key={index} className="bg-slate-50 border border-slate-201 rounded-2xl p-4 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between border-b border-slate-200 pb-2">
                        <div>
                          <p className="text-[10px] bg-indigo-50 text-indigo-700 font-mono font-bold px-2 py-0.5 rounded inline-block">
                            {word.pinyin}
                          </p>
                          <h5 className="text-base font-black text-slate-805 mt-1">{word.word}</h5>
                        </div>
                        <span className="text-[9px] font-black uppercase text-slate-400 bg-white px-2 py-1 rounded border border-slate-200">
                          {word.word_type}
                        </span>
                      </div>

                      <div className="space-y-1 text-xs">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Ý nghĩa dịch</span>
                        <p className="text-slate-800 font-extrabold pr-2">{word.meaning}</p>
                      </div>

                      <div className="space-y-1 text-xs">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Ví dụ song ngữ ({word.level})</span>
                        <p className="text-slate-700 font-semibold leading-relaxed">"{word.example}"</p>
                        <p className="text-slate-400 font-medium italic">👉 {word.exampleMeaning}</p>
                      </div>

                      <div className="space-y-1 text-xs">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Visual Keywords (Từ khóa ảnh)</span>
                        <p className="text-indigo-600 font-bold font-mono text-[10px]">{word.visualKeywords}</p>
                      </div>
                    </div>

                    <div className="w-full aspect-[4/3] rounded-xl overflow-hidden border bg-white relative">
                      <img
                        src={word.imageUrl}
                        referrerPolicy="no-referrer"
                        alt={word.word}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
