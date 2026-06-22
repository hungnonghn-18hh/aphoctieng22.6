import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Google Gen AI
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Helper for model name
const MODEL_NAME = "gemini-3.5-flash";

// -----------------------------------------------------
// 1. API: Generate Personalized Interactive Exercises
// -----------------------------------------------------
app.post("/api/gemini/exercise", async (req, res) => {
  try {
    const { language, level, skill, topic } = req.body;

    if (!language || !level || !skill || !topic) {
      return res.status(400).json({ error: "Missing required selection fields" });
    }

    let prompt = "";
    let schema: any = {};

    if (skill === "Grammar" || skill === "Vocabulary") {
      // Multiple Choice Question Exercise
      prompt = `
        Bạn là chuyên gia ngôn ngữ học. Hãy tạo một bài tập trắc nghiệm (3 câu hỏi) để học ${language} (Cấp độ: ${level}) về chủ đề "${topic}".
        Kỹ năng tập trung: ${skill}.
        Các câu hỏi cần mang tính thực tế, có tính ứng dụng cao, có giải thích ngữ pháp chi tiết bằng tiếng Việt.
        Nếu ngôn ngữ là tiếng Trung (Chinese), hãy điền thêm pinyin cho câu hỏi và đáp án vào các trường tương ứng để hỗ trợ người dùng học cách phát âm.
        Chỉ trả về JSON khớp chính xác với cấu trúc định sẵn.
      `;

      schema = {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: "Giá trị bắt buộc là 'MCQ'" },
          content: {
            type: Type.ARRAY,
            description: "Mảng danh sách các câu hỏi trắc nghiệm (chính xác 3 câu hỏi)",
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING, description: "Câu hỏi bằng tiếng nước ngoài chọn học" },
                pinyinQuestion: { type: Type.STRING, description: "Bản phiên âm pinyin cho câu hỏi (nếu học tiếng Trung), nếu không học tiếng Trung hãy để chuỗi rỗng" },
                translationQuestion: { type: Type.STRING, description: "Dịch nghĩa câu hỏi sang tiếng Việt để hỗ trợ người học" },
                options: {
                  type: Type.ARRAY,
                  description: "Mảng 4 phương án trả lời bằng tiếng nước ngoài",
                  items: { type: Type.STRING }
                },
                correctAnswer: { type: Type.STRING, description: "Đáp án chính xác nhất (phải trùng khớp chính xác 100% với một trong bốn options)" },
                explanation: { type: Type.STRING, description: "Giải thích chi tiết từ vựng và cấu trúc ngữ pháp có trong câu bằng tiếng Việt" }
              },
              required: ["question", "options", "correctAnswer", "explanation"]
            }
          }
        },
        required: ["type", "content"]
      };

    } else if (skill === "Reading") {
      // Sentence builder or high interactive text translating
      prompt = `
        Bạn là giảng viên ${language} giàu kinh nghiệm. Hãy thiết kế bài tập "Sắp xếp từ thành câu hoàn chỉnh" (Sentence Scramble) từ tiếng Việt sang ${language} cho học sinh cấp độ ${level}, chủ đề "${topic}".
        Bạn cần chuẩn bị 1 câu tiếng Việt tự nhiên, 1 câu dịch ${language} chính xác và mảng các từ đã bị đảo lộn (words) để học sinh khôi phục.
        Nếu là tiếng Trung (Chinese), hãy cung cấp phiên âm pinyin cho câu trả lời hoàn chỉnh.
        Giải thích cấu trúc câu một cách khoa học bằng tiếng Việt.
        Chỉ trả về JSON khớp chính xác với cấu trúc định sẵn.
      `;

      schema = {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: "Giá trị bắt buộc là 'SentenceBuilder'" },
          content: {
            type: Type.OBJECT,
            properties: {
              vietnameseSentence: { type: Type.STRING, description: "Câu tiếng Việt gốc cần dịch/sắp xếp" },
              correctSentence: { type: Type.STRING, description: "Câu trả lời hoàn chỉnh bằng tiếng nước ngoài đã chia/sắp xếp đúng" },
              pinyinSentence: { type: Type.STRING, description: "Phiên âm pinyin cho câu trả lời (nếu học tiếng Trung), ngược lại để trống" },
              words: {
                type: Type.ARRAY,
                description: "Danh sách từ khóa bị đảo lộn tách ra từ câu hoàn chỉnh để học sinh nhấp/kéo sắp xếp. Ví dụ: ['I', 'am', 'a', 'student']",
                items: { type: Type.STRING }
              },
              explanation: { type: Type.STRING, description: "Giải thích chi tiết cấu trúc từ loại, thứ tự từ trong câu bằng tiếng Việt" }
            },
            required: ["vietnameseSentence", "correctSentence", "words", "explanation"]
          }
        },
        required: ["type", "content"]
      };

    } else if (skill === "Listening") {
      // Interactive passage with simulated text-to-speech option & checks
      prompt = `
        Bạn là giáo sư ngôn ngữ học. Hãy tạo ra một bài tập luyện nghe tương tác cho ${language}, cấp độ ${level}, chủ đề "${topic}".
        Bước 1: Tạo một đoạn hội thoại hoặc văn bản ngắn gồm 3-5 câu (listeningText) tự nhiên, phát âm rõ ràng phù hợp cấp độ.
        Bước 2: Cung cấp bản dịch tiếng Việt (translationText) và phiên âm pinyinText (chỉ cho tiếng Trung, nếu không hãy để rỗng).
        Bước 3: Tạo ra 2 câu hỏi trắc nghiệm (questions) bằng tiếng Việt để kiểm tra mức độ hiểu thông tin của học sinh về đoạn nghe trên.
        Chỉ trả về JSON khớp chính xác với cấu trúc định sẵn.
      `;

      schema = {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: "Giá trị bắt buộc là 'Listening'" },
          content: {
            type: Type.OBJECT,
            properties: {
              listeningText: { type: Type.STRING, description: "Văn bản hội thoại/đọc chính bằng tiếng nước ngoài cần luyện (người học sẽ nghe qua TTS)" },
              pinyinText: { type: Type.STRING, description: "Phiên âm pinyin cho toàn đoạn văn bản (chỉ khi là tiếng Trung), ngược lại hãy để trống" },
              translationText: { type: Type.STRING, description: "Dịch nghĩa tiếng Việt đầy đủ đoạn hội thoại/đoạn đọc" },
              questions: {
                type: Type.ARRAY,
                description: "Chứa chính xác 2 câu hỏi trắc nghiệm đọc hiểu",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING, description: "Câu hỏi trắc nghiệm đọc hiểu bằng tiếng Việt" },
                    options: {
                      type: Type.ARRAY,
                      description: "4 đáp án lựa chọn bằng tiếng Việt",
                      items: { type: Type.STRING }
                    },
                    correctAnswer: { type: Type.STRING, description: "Đáp án chính xác bằng tiếng Việt (trùng khớp chính xác với một trong các options)" },
                    explanation: { type: Type.STRING, description: "Giải thích lý do đáp án này đúng dựa trên văn bản bằng tiếng Việt" }
                  },
                  required: ["question", "options", "correctAnswer", "explanation"]
                }
              }
            },
            required: ["listeningText", "translationText", "questions"]
          }
        },
        required: ["type", "content"]
      };

    } else if (skill === "Writing") {
      // Creative writing prompt generator
      prompt = `
        Bạn là cố vấn viết văn chuẩn học thuật. Hãy tạo chủ đề luyện viết tiếng ${language} sáng tạo, cá nhân hóa cho trình độ ${level} thuộc chủ đề "${topic}".
        Hãy tạo một prompt viết bài hấp dẫn có tính hướng dẫn cụ thể (ví dụ: viết một email bàn công việc, hoặc viết nhật ký du lịch từ 50-100 từ).
        Cung cấp 3 câu hỏi gợi ý tư duy (guideQuestions) cùng danh sách 5 từ vựng/cấu trúc gợi ý nên sử dụng (suggestedVocab).
        Chỉ trả về JSON khớp chính xác với cấu trúc định sẵn.
      `;

      schema = {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: "Giá trị bắt buộc là 'WritingCoach'" },
          content: {
            type: Type.OBJECT,
            properties: {
              prompt: { type: Type.STRING, description: "Đề bài chi tiết bằng tiếng Việt yêu cầu người học luyện viết (bao gồm cả giới hạn từ ví dụ: 40-70 từ)" },
              guideQuestions: {
                type: Type.ARRAY,
                description: "3 câu hỏi dẫn dắt người học lập dàn ý (viết bằng tiếng nước ngoài hoặc tiếng Việt)",
                items: { type: Type.STRING }
              },
              suggestedVocab: {
                type: Type.ARRAY,
                description: "5 từ vựng gợi ý hữu ích kèm nghĩa tiếng Việt để thúc đẩy tính logic. Định dạng: 'vựng - nghĩa'",
                items: { type: Type.STRING }
              }
            },
            required: ["prompt", "guideQuestions", "suggestedVocab"]
          }
        },
        required: ["type", "content"]
      };
    }

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.8,
      },
    });

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.error("Error creating exercise:", error);
    res.status(500).json({ error: "Không thể tạo bài tập vào lúc này. " + error.message });
  }
});

// -----------------------------------------------------
// 2. API: Evaluate User Translation
// -----------------------------------------------------
app.post("/api/gemini/evaluate-translation", async (req, res) => {
  try {
    const { originalVietnamese, userTranslation, language, level } = req.body;

    if (!originalVietnamese || !userTranslation || !language) {
      return res.status(400).json({ error: "Thiếu dữ liệu để đánh giá dịch thuật" });
    }

    const prompt = `
      Hãy đánh giá bản dịch của học sinh. 
      Câu gốc tiếng Việt: "${originalVietnamese}"
      Trình độ học sinh hướng tới: ${level}
      Ngôn ngữ mục tiêu: ${language}
      Học sinh đã dịch: "${userTranslation}"

      Nhiệm vụ:
      1. Đánh giá điểm số trên thang 1-10 dựa trên độ chính xác, ngữ pháp, ngữ cảnh và độ tự nhiên.
      2. Đưa ra nhận xét chi tiết bằng tiếng Việt về những điểm tốt và những lỗi sai (về ngữ pháp, từ vựng, hoặc độ mượt mà).
      3. Cung cấp 2-3 gợi ý dịch thuật tự nhiên và chuẩn xác khác (kem pinyin đối với tiếng Trung).
      4. Phân tích ngữ pháp ngắn gọn cho các gợi ý dịch đó để người học tích lũy cấu trúc.

      Hãy trả về kết quả dưới định dạng JSON khớp chính xác với schema này.
    `;

    const schema = {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.INTEGER, description: "Điểm số từ 1 đến 10" },
        feedback: { type: Type.STRING, description: "Nhận xét chi tiết bằng tiếng Việt về bản dịch của học sinh" },
        alternatives: {
          type: Type.ARRAY,
          description: "Mảng chứa 2-3 bản dịch mẫu tự nhiên nhất",
          items: {
            type: Type.OBJECT,
            properties: {
              sentence: { type: Type.STRING, description: "Bản dịch gợi ý hoàn hảo" },
              pinyin: { type: Type.STRING, description: "Phiên âm pinyin (nếu là tiếng Trung), không phải thì rỗng" },
              explanation: { type: Type.STRING, description: "Tại sao bản dịch này lại tự nhiên hoặc cấu trúc ngữ pháp nó sử dụng là gì" }
            },
            required: ["sentence", "explanation"]
          }
        },
        focusPoints: {
          type: Type.ARRAY,
          description: "Mảng danh sách các lỗi ngữ pháp hoặc lưu ý cấu trúc cần rút kinh nghiệm",
          items: { type: Type.STRING }
        }
      },
      required: ["score", "feedback", "alternatives", "focusPoints"]
    };

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error evaluating translation:", error);
    res.status(500).json({ error: "Không thể đánh giá bản dịch lúc này: " + error.message });
  }
});

// -----------------------------------------------------
// 3. API: Evaluate Creative Writing Coach submissions
// -----------------------------------------------------
app.post("/api/gemini/evaluate-writing", async (req, res) => {
  try {
    const { promptText, userSubmission, language, level } = req.body;

    if (!promptText || !userSubmission || !language) {
      return res.status(400).json({ error: "Thiếu dữ liệu bài viết để đánh giá" });
    }

    const evaluationPrompt = `
      Hãy đóng vai một giáo viên bản ngữ dạy tiếng ${language} (trình độ học sinh: ${level}). Bạn cần nhận xét và chấm điểm bài viết sáng tạo của học viên tỉ mỉ, tích cực và khoa học.
      Chi tiết đề bài viết: "${promptText}"
      Bài viết của học viên: "${userSubmission}"

      Cần phân tích:
      1. Chấm điểm bài viết trên thang điểm từ 1-10.
      2. Liệt kê các lỗi sai cụ thể (từ vựng, chính tả, ngữ pháp, ngữ dụng). Với mỗi lỗi sai, chỉ rõ câu gốc của học viên, đề xuất câu sửa lại cho đúng, và giải thích chi tiết lý do bằng tiếng Việt dễ hiểu.
      3. Viết lại một bài viết phiên bản nâng cấp, lưu loát, nâng cao hơn tương đương mức độ tối thiểu của trình độ ${level} để học sinh làm tài liệu tham khảo (với pinyin nếu là tiếng Trung).
      4. Nhận xét tổng quan về bố cục, vốn từ và giọng văn.

      Trả về kết quả ở dạng JSON khớp chính xác với schema mô tả dưới đây.
    `;

    const schema = {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.NUMBER, description: "Điểm số đánh giá tổng quan (thang điểm 1 đến 10)" },
        generalFeedback: { type: Type.STRING, description: "Nhận xét tổng thể về bố cục, sự hợp lý và tiến bộ trong bài viết bằng tiếng Việt" },
        corrections: {
          type: Type.ARRAY,
          description: "Mảng chứa các lỗi sai cần sửa chữa cụ thể",
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING, description: "Cụm từ/câu lỗi sai học viên đã viết" },
              corrected: { type: Type.STRING, description: "Cụm từ/câu đề xuất thay thế đúng ngữ pháp" },
              explanation: { type: Type.STRING, description: "Giải thích tường tận lý thuyết ngữ pháp/ngữ nghĩa tại sao sai và sửa như vậy bằng tiếng Việt" }
            },
            required: ["original", "corrected", "explanation"]
          }
        },
        improvedVersion: { type: Type.STRING, description: "Bài viết mẫu hoàn chỉnh được tinh chỉnh tăng độ trôi chảy" },
        improvedPinyin: { type: Type.STRING, description: "Pinyin cho bài viết mẫu (chỉ khi là tiếng Trung), ngược lại để trống" },
        greatPhrasesUsed: {
          type: Type.ARRAY,
          description: "Danh sách các điểm sáng, từ vựng tốt hay cấu trúc câu xuất sắc học viên đã sử dụng đúng nhằm khuyến khích học viên",
          items: { type: Type.STRING }
        }
      },
      required: ["score", "generalFeedback", "corrections", "improvedVersion", "greatPhrasesUsed"]
    };

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: evaluationPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error evaluating writing submission:", error);
    res.status(500).json({ error: "Lỗi hệ thống khi chấm điểm bài viết: " + error.message });
  }
});

// -----------------------------------------------------
// 4. API: Interactive Language Coach Chat Partner
// -----------------------------------------------------
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { messages, language, level } = req.body;

    if (!messages || !Array.isArray(messages) || !language || !level) {
      return res.status(400).json({ error: "Thiếu lịch sử trò chuyện hoặc tham số học tập" });
    }

    // Format the conversation history for Gemini
    const formattedHistory = messages.map((msg: any) => {
      return `${msg.sender === "user" ? "Học viên" : "Trợ lý AI"}: ${msg.text}`;
    }).join("\n");

    const systemInstruction = `
      Bạn là Trợ lý Giáo viên ngôn ngữ bản xứ thông minh, tinh tế dạy tiếng ${language} (Cấp độ học viên: ${level}). Bạn đang có một cuộc trò chuyện ngắn và ấm áp với học viên.
      Nhiệm vụ của bạn:
      1. Đọc và phân tích tin nhắn cuối cùng của học viên.
      2. Phát hiện lỗi sai nếu có (chính tả, ngữ pháp, dùng từ) trong tin nhắn cuối cùng của họ.
      3. Phản hồi lại học viên bằng tiếng ${language} một cách tự nhiên, thân thiện dưới cấp độ ${level}, khơi gợi cuộc trò chuyện tiếp tục bằng các câu hỏi mở.
      4. Cung cấp bản dịch tiếng Việt cho phản hồi của bạn, cộng với pinyin (nếu là tiếng Trung).
      5. Nếu có lỗi sai trong tin nhắn cuối của học viên, hãy chỉ ra trong mảng "corrections" để đóng vai trò sửa lỗi tích cực.

      Hãy sinh kết quả JSON khớp với cấu trúc schema sau đây.
    `;

    const promptText = `
      Lịch sử trò chuyện trước đó:
      ${formattedHistory}

      Hãy tạo câu trả lời tiếp theo từ Trợ lý AI.
    `;

    const schema = {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: "Câu trả lời bằng tiếng nước ngoài gửi tới học viên (tôn trọng cấp độ của họ)" },
        pinyin: { type: Type.STRING, description: "Phiên âm pinyin cho câu trả lời (chỉ khi là tiếng Trung), ngược lại trống" },
        translation: { type: Type.STRING, description: "Dịch nghĩa câu trả lời của AI sang tiếng Việt" },
        corrections: {
          type: Type.ARRAY,
          description: "Danh sách sửa lỗi tin nhắn CUỐI CÙNG của học viên gửi, nếu học viên viết hoàn toàn đúng hãy để mảng rỗng",
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING, description: "Cụm từ sai của học viên" },
              corrected: { type: Type.STRING, description: "Cụm từ đúng đề nghị cải thiện" },
              explanation: { type: Type.STRING, description: "Giải thích ngắn bằng tiếng Việt về lỗi ngữ pháp" }
            },
            required: ["original", "corrected", "explanation"]
          }
        }
      },
      required: ["text", "translation", "corrections"]
    };

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: promptText,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.7,
      },
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error during tutoring chat:", error);
    res.status(500).json({ error: "Trò chuyện bị gián đoạn: " + error.message });
  }
});

// -----------------------------------------------------
// 5. API: Dictionary Word Auto-Lookup & Details Builder
// -----------------------------------------------------
app.post("/api/gemini/lookup-word", async (req, res) => {
  try {
    const { word, language, context } = req.body;
    if (!word || !language) {
      return res.status(400).json({ error: "Thiếu dữ liệu từ vựng cần tra cứu" });
    }

    const prompt = `
      Hãy tra cứu chi tiết và chuẩn xác từ vựng sau đây cho người học: 
      Từ: "${word}"
      Ngôn ngữ: ${language}
      ${context ? `Ngữ cảnh phụ: "${context}"` : ""}

      Nhiệm vụ:
      1. Tìm nghĩa tiếng Việt chính xác nhất.
      2. Thêm phiên âm (Pinyin có thanh điệu đối với tiếng Trung, phiên âm IPA đối với tiếng Anh).
      3. Tạo 1 câu ví dụ thực tế, tự nhiên bằng tiếng ${language} có chứa từ này.
      4. Cung cấp nghĩa dịch của câu ví dụ sang tiếng Việt.

      Hãy trả về kết quả dưới dạng JSON khớp chính xác với schema này.
    `;

    const schema = {
      type: Type.OBJECT,
      properties: {
        meaning: { type: Type.STRING, description: "Định nghĩa và nghĩa dịch tiếng Việt ngắn gọn, súc tích" },
        pinyin: { type: Type.STRING, description: "Phiên âm IPA cho tiếng Anh, hoặc Pinyin cho tiếng Trung" },
        word_type: { type: Type.STRING, description: "Từ loại tiếng Việt (Danh từ, Động từ...)" },
        level: { type: Type.STRING, description: "Cấp độ (A1-C2 với tiếng Anh, HSK 1-6 với tiếng Trung)" },
        example: { type: Type.STRING, description: "Câu ví dụ minh họa bằng tiếng nước ngoài đang học" },
        exampleMeaning: { type: Type.STRING, description: "Dịch nghĩa câu ví dụ sang tiếng Việt" },
        visualKeywords: { type: Type.STRING, description: "2-4 từ khóa tiếng Anh mô tả trực quan ngắn gọn ngăn cách bởi dấu phẩy" }
      },
      required: ["meaning", "pinyin", "word_type", "level", "example", "exampleMeaning", "visualKeywords"]
    };

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    const tags = parsed.visualKeywords || word;
    parsed.imageUrl = `https://images.unsplash.com/featured/400x300/?${encodeURIComponent(tags)}`;

    res.json(parsed);
  } catch (error: any) {
    console.error("Error looking up word details:", error);
    res.status(500).json({ error: "Không tìm thấy thông tin từ vựng: " + error.message });
  }
});

// -----------------------------------------------------
// 6. API: Enriched Bulk Word Lookup (Dual-Coding Theory)
// -----------------------------------------------------
app.post("/api/gemini/bulk-lookup", async (req, res) => {
  try {
    const { words, language } = req.body;
    if (!words || !Array.isArray(words) || words.length === 0) {
      return res.status(400).json({ error: "Thiếu danh sách từ vựng cần tra cứu" });
    }

    const prompt = `
      Hãy phân tích chi tiết, khoa học và chuẩn xác danh sách các từ vựng sau đây cho người học: 
      Danh sách từ: ${JSON.stringify(words)}
      Ngôn ngữ học mục tiêu: ${language} (Tiếng Anh hoặc Tiếng Trung)

      Với MỖI từ vựng trong danh sách, hãy thực hiện:
      1. Tìm nghĩa tiếng Việt chính xác nhất.
      2. Thêm phiên âm (Pinyin có thanh điệu đối với tiếng Trung, phiên âm IPA đối với tiếng Anh).
      3. Xác định phân loại từ loại bằng tiếng Việt (e.g. Danh từ, Động từ, Tính từ, Trạng từ, Giới từ, cụm từ...).
      4. Xác định cấp độ (A1-C2 đối với tiếng Anh, HSK 1-6 đối với tiếng Trung).
      5. Tạo 1 câu ví dụ thực tế, tự nhiên bằng tiếng nước ngoài chứa từ này.
      6. Cung cấp nghĩa dịch của câu ví dụ sang tiếng Việt.
      7. Đưa ra 2-4 từ khóa tiếng Anh mô tả trực quan cụ thể cho câu ví dụ và nghĩa của từ (ngăn cách bởi dấu phẩy). Tránh tối đa mơ hồ, phải đảm bảo khi chèn vào loremflickr sẽ ra ảnh chuẩn ngữ cảnh.

      Hãy trả về kết quả dưới dạng JSON Array khớp chính xác với cấu trúc định sẵn.
    `;

    const schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING, description: "Từ vựng gốc" },
          meaning: { type: Type.STRING, description: "Định nghĩa và nghĩa dịch tiếng Việt" },
          pinyin: { type: Type.STRING, description: "Phiên âm IPA cho tiếng Anh, hoặc Pinyin cho tiếng Trung" },
          word_type: { type: Type.STRING, description: "Từ loại tiếng Việt (Danh từ, Động từ, ...)" },
          level: { type: Type.STRING, description: "Cấp độ (A1-C2 cho Anh, HSK 1-6 cho Trung)" },
          example: { type: Type.STRING, description: "Câu ví dụ minh họa bằng tiếng nước ngoài" },
          exampleMeaning: { type: Type.STRING, description: "Dịch nghĩa câu ví dụ sang tiếng Việt" },
          visualKeywords: { type: Type.STRING, description: "2-4 từ khóa tiếng Anh ngắn phân tách bởi dấu phẩy" }
        },
        required: ["word", "meaning", "pinyin", "word_type", "level", "example", "exampleMeaning", "visualKeywords"]
      }
    };

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const list = JSON.parse(response.text || "[]");
    if (Array.isArray(list)) {
      const enrichedList = list.map((item: any) => {
        const tags = item.visualKeywords || item.word;
        return {
          ...item,
          imageUrl: `https://images.unsplash.com/featured/400x300/?${encodeURIComponent(tags)}`
        };
      });
      return res.json(enrichedList);
    }

    res.json([]);
  } catch (error: any) {
    console.error("Error doing bulk lookup details:", error);
    res.status(500).json({ error: "Không thể phân tích hàng loạt từ vựng: " + error.message });
  }
});

// -----------------------------------------------------
// 7. API: Parse Multimodal Vocabulary Files & Images
// -----------------------------------------------------
app.post("/api/gemini/parse-file", async (req, res) => {
  try {
    const { base64, mimeType, language } = req.body;
    if (!base64 || !mimeType) {
      return res.status(400).json({ error: "Thiếu dữ liệu tệp tin hoặc định dạng mimeType" });
    }

    const prompt = `
      Bạn là chuyên gia thiết kế sư phạm ngôn ngữ học hàng đầu thế giới.
      Hãy phân tích tệp dữ liệu đính kèm (có thể là hình ảnh chứa chữ, tài liệu học thuật, ghi chú, sách điện tử...) và trích xuất ra một danh sách các từ vựng ${language || "English"} (Tiếng Anh hoặc Tiếng Trung) hữu ích, học thuật xuất hiện trong tài liệu đó.

      Nếu tài liệu là một ảnh chụp từ vựng, hãy chuyển thể toàn bộ từ vựng hiển thị trong ảnh sang cấu trúc dưới đây.
      Nếu tài liệu là một đoạn văn bản/sách, hãy trích xuất khoảng 4-10 từ vựng nổi bật, trọng tâm nhất cùng định nghĩa của chúng.

      Với MỖI từ vựng tìm thấy hoặc trích xuất được:
      1. Xác định từ vựng gốc (word).
      2. Giải nghĩa tiếng Việt chính xác, súc tích (meaning).
      3. Thêm phiên âm khoa học (Pinyin có thanh điệu đối với tiếng Trung, phiên âm IPA đối với tiếng Anh) (pinyin).
      4. Xác định phân loại từ loại bằng tiếng Việt (Danh từ, Động từ, Tính từ, Trạng từ, cụm từ...) (word_type).
      5. Xác định cấp độ (A1-C2 đối với tiếng Anh, HSK 1-6 đối với tiếng Trung) (level).
      6. Tạo 1 câu ví dụ thực tế, tự nhiên bằng tiếng nước ngoài chứa từ này (example).
      7. Cung cấp nghĩa dịch của câu ví dụ sang tiếng Việt (exampleMeaning).
      8. Đưa ra 2-4 từ khóa tiếng Anh mô tả trực quan cụ thể cho câu ví dụ và nghĩa của từ (ngăn cách bởi dấu phẩy) để kéo ảnh Unsplash thông minh (visualKeywords).

      Hãy trả về kết quả dưới dạng JSON Array khớp chính xác với cấu trúc định sẵn. Đảm bảo 100% trả về đúng định dạng JSON để hệ thống có thể phân tích cú pháp tự động.
    `;

    const schema = {
      type: Type.ARRAY,
      description: "Danh sách từ vựng trích xuất được từ tệp tin hoặc ảnh",
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING, description: "Từ vựng gốc" },
          meaning: { type: Type.STRING, description: "Định nghĩa tiếng Việt" },
          pinyin: { type: Type.STRING, description: "Phiên âm IPA cho tiếng Anh, hoặc Pinyin cho tiếng Trung" },
          word_type: { type: Type.STRING, description: "Từ loại tiếng Việt (Danh từ, Động từ, ...)" },
          level: { type: Type.STRING, description: "Cấp độ (A1-C2 cho Anh, HSK 1-6 cho Trung)" },
          example: { type: Type.STRING, description: "Câu ví dụ minh họa bằng tiếng nước ngoài" },
          exampleMeaning: { type: Type.STRING, description: "Dịch nghĩa câu ví dụ sang tiếng Việt" },
          visualKeywords: { type: Type.STRING, description: "2-4 từ khóa tiếng Anh mô tả trực quan ngắn ngăn cách bởi dấu phẩy" }
        },
        required: ["word", "meaning", "pinyin", "word_type", "level", "example", "exampleMeaning", "visualKeywords"]
      }
    };

    const imagePart = {
      inlineData: {
        mimeType: mimeType,
        data: base64,
      },
    };

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        imagePart,
        { text: prompt }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const list = JSON.parse(response.text || "[]");
    if (Array.isArray(list)) {
      const enrichedList = list.map((item: any) => {
        const tags = item.visualKeywords || item.word;
        return {
          ...item,
          imageUrl: `https://images.unsplash.com/featured/400x300/?${encodeURIComponent(tags)}`
        };
      });
      return res.json(enrichedList);
    }

    res.json([]);
  } catch (error: any) {
    console.error("Error parsing vocabulary file/image:", error);
    res.status(500).json({ error: "Không thể phân tích tệp tin vựng: " + error.message });
  }
});

// -----------------------------------------------------
// 8. API: Generate Vocabulary from Topic or Paragraph Text
// -----------------------------------------------------
app.post("/api/gemini/generate-topic", async (req, res) => {
  try {
    const { text, language } = req.body;
    if (!text || !language) {
      return res.status(400).json({ error: "Thiếu thông tin chủ đề hoặc đoạn văn" });
    }

    const prompt = `
      Bạn là chuyên gia thiết kế sư phạm ngôn ngữ học hàng đầu thế giới.
      Hãy phân tích văn bản hoặc chủ đề sau: "${text}"
      Và tạo/trích xuất một danh sách từ 4-8 từ vựng quan trọng, đặc sắc bằng tiếng ${language} (Tiếng Anh hoặc Tiếng Trung) liên quan mật thiết hoặc xuất hiện trong nội dung đó.

      Với MỖI từ vựng:
      1. Tìm từ gốc (word).
      2. Định nghĩa tiếng Việt chính xác, súc tích (meaning).
      3. Phiên âm chuẩn khoa học (Pinyin có thanh điệu đối với tiếng Trung, phiên âm IPA đối với tiếng Anh) (pinyin).
      4. Phân loại từ loại tiếng Việt (Danh từ, Động từ, Tính từ, Trạng từ, cụm từ...) (word_type).
      5. Xác định cấp độ (A1-C2 đối với tiếng Anh, HSK 1-6 đối với tiếng Trung) (level).
      6. Tạo 1 câu ví dụ thực tế bằng tiếng nước ngoài đó chứa từ này (example).
      7. Dịch nghĩa câu ví dụ sang tiếng Việt (exampleMeaning).
      8. Đưa ra 2-4 từ khóa tiếng Anh ngắn tả cảnh mô tả trực quan cụ thể ngăn cách bởi dấu phẩy để chèn ảnh Unsplash (visualKeywords).

      Hãy trả về kết quả dưới dạng JSON Array khớp chính xác với cấu trúc định sẵn.
    `;

    const schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          meaning: { type: Type.STRING },
          pinyin: { type: Type.STRING },
          word_type: { type: Type.STRING },
          level: { type: Type.STRING },
          example: { type: Type.STRING },
          exampleMeaning: { type: Type.STRING },
          visualKeywords: { type: Type.STRING }
        },
        required: ["word", "meaning", "pinyin", "word_type", "level", "example", "exampleMeaning", "visualKeywords"]
      }
    };

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const list = JSON.parse(response.text || "[]");
    if (Array.isArray(list)) {
      const enrichedList = list.map((item: any) => {
        const tags = item.visualKeywords || item.word;
        return {
          ...item,
          imageUrl: `https://images.unsplash.com/featured/400x300/?${encodeURIComponent(tags)}`
        };
      });
      return res.json(enrichedList);
    }
    res.json([]);
  } catch (error: any) {
    console.error("Error generating topic vocab:", error);
    res.status(500).json({ error: "Không thể tạo từ vựng theo chủ đề: " + error.message });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
