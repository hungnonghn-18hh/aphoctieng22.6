/**
 * Client-side Gemini API Caller to query server-side proxy routes.
 * Ensures 100% browser compatibility and strict API Key security.
 */

export interface GeminiWordDetails {
  word?: string;
  meaning: string;
  pinyin: string;
  word_type: string;
  level: string;
  example: string;
  exampleMeaning: string;
  visualKeywords: string;
  imageUrl: string;
}

export async function lookupVocabularyWord(
  word: string,
  language: "English" | "Chinese"
): Promise<GeminiWordDetails> {
  const response = await fetch("/api/gemini/lookup-word", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word, language }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Yêu cầu Gemini API không thành công: ${response.status} - ${errText}`);
  }

  const details = await response.json();
  return {
    word,
    meaning: details.meaning || "",
    pinyin: details.pinyin || "",
    word_type: details.word_type || "Từ vựng",
    level: details.level || "Học thuật",
    example: details.example || "",
    exampleMeaning: details.exampleMeaning || "",
    visualKeywords: details.visualKeywords || "",
    imageUrl: details.imageUrl || `https://images.unsplash.com/featured/400x300/?${encodeURIComponent(word)}`,
  };
}

export async function bulkLookupWords(
  words: string[],
  language: "English" | "Chinese"
): Promise<GeminiWordDetails[]> {
  const response = await fetch("/api/gemini/bulk-lookup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ words, language }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Lỗi hệ thống phân tích hàng loạt: ${response.status} - ${errText}`);
  }

  const list = await response.json();
  return list.map((details: any) => ({
    word: details.word || "",
    meaning: details.meaning || "",
    pinyin: details.pinyin || "",
    word_type: details.word_type || "Từ vựng",
    level: details.level || "Học thuật",
    example: details.example || "",
    exampleMeaning: details.exampleMeaning || "",
    visualKeywords: details.visualKeywords || "",
    imageUrl: details.imageUrl || `https://images.unsplash.com/featured/400x300/?${encodeURIComponent(details.word || "word")}`,
  }));
}
