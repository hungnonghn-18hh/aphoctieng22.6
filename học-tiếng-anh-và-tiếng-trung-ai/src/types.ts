/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Language {
  ENGLISH = "English",
  CHINESE = "Chinese"
}

export enum Level {
  BEGINNER = "Beginner (A1-A2 / HSK 1-2)",
  INTERMEDIATE = "Intermediate (B1-B2 / HSK 3-4)",
  ADVANCED = "Advanced (C1-C2 / HSK 5-6)"
}

export enum Skill {
  VOCABULARY = "Vocabulary",
  GRAMMAR = "Grammar",
  READING = "Reading",
  LISTENING = "Listening",
  WRITING = "Writing"
}

export enum Topic {
  DAILY = "Daily Life (Giao tiếp Hàng ngày)",
  WORK = "Job & Business (Công việc & Kinh doanh)",
  TRAVEL = "Travel & Culture (Du lịch & Văn hóa)",
  ACADEMIC = "Academic & School (Học thuật & Trường học)",
  TECH = "IT & Tech (Công nghệ & Khoa học)"
}

export interface AuthUser {
  id: string;
  name: string;
  targetLanguages: Language[];
  level: Level;
  streak: number;
  lastActive: string; // YYYY-MM-DD
  points: number;
}

export interface SavedWord {
  id: string;
  word: string;
  pinyin?: string; // For Chinese
  meaning: string;
  example: string;
  exampleMeaning: string;
  language: Language;
  createdAt: string;
  level?: string;
  word_type?: string;
  image_url?: string;
  deck_id?: string | null;
}

export interface LearnProgress {
  totalExercises: number;
  completedExercises: number;
  skillsProgress: Record<Skill, number>; // Points or count per skill
  dailyGoal: number; // e.g., 50 points per day
  pointsToday: number;
  history: {
    date: string;
    points: number;
    completedCount: number;
  }[];
}

// Exercise Structures
export interface MCQExercise {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  pinyinQuestion?: string; // Chinese spelling assistance
  translationQuestion?: string; // Translation backup
}

export interface SentenceBuilderExercise {
  vietnameseSentence: string;
  correctSentence: string;
  pinyinSentence?: string; // Pinyin for Chinese
  words: string[]; // Scrambled words list
  explanation: string;
}

export interface WritingCoachPrompt {
  prompt: string;
  guideQuestions: string[];
  suggestedVocab: string[];
}

export interface TranslateExercise {
  vietnameseSentence: string;
  correctReference: string;
  pinyinReference?: string;
  explanation: string;
}

export interface ListeningExercise {
  listeningText: string;
  pinyinText?: string;
  translationText: string;
  questions: {
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }[];
}

export type ExerciseContent =
  | { type: "MCQ"; content: MCQExercise[] }
  | { type: "SentenceBuilder"; content: SentenceBuilderExercise }
  | { type: "WritingCoach"; content: WritingCoachPrompt }
  | { type: "Translate"; content: TranslateExercise }
  | { type: "Listening"; content: ListeningExercise };

export interface ExerciseSession {
  language: Language;
  skill: Skill;
  level: Level;
  topic: Topic;
  data: ExerciseContent;
}

// Chat Partner State
export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  translation?: string;
  pinyin?: string;
  corrections?: {
    original: string;
    corrected: string;
    explanation: string;
  }[];
  timestamp: string;
}
