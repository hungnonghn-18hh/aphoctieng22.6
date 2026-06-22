import { createClient } from "@supabase/supabase-js";

// Retrieve environment variables with fallback
const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || "https://placeholder-url.supabase.co";
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || "placeholder-anon-key";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface VocabularyWord {
  id?: string | number;
  user_id?: string;
  word: string;
  language: "English" | "Chinese";
  meaning: string;
  pinyin: string; // Used for GPA/Pinyin
  word_type: string; // part of speech
  example: string;
  example_meaning: string;
  status: "forgot" | "hard" | "easy";
  created_at?: string;
  level?: string;
  visual_keywords?: string;
  image_url?: string;
  deck_id?: string | null;
}

export interface CustomDeck {
  id: string | number;
  user_id?: string;
  name: string;
  description?: string;
  created_at?: string;
}

/**
 * Fetch all custom decks for the user or fall back to local storage.
 */
export async function fetchDecks(userId: string | null): Promise<CustomDeck[]> {
  if (!userId) {
    const local = localStorage.getItem("lingua_decks_guest");
    return local ? JSON.parse(local) : [];
  }

  try {
    const { data, error } = await supabase
      .from("decks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Supabase fetch decks failed, falling back to local:", error.message);
      const local = localStorage.getItem(`lingua_decks_${userId}`);
      return local ? JSON.parse(local) : [];
    }

    return data as CustomDeck[];
  } catch (err) {
    console.error("Error fetching decks:", err);
    const local = localStorage.getItem(`lingua_decks_${userId}`);
    return local ? JSON.parse(local) : [];
  }
}

/**
 * Save a new custom deck.
 */
export async function saveDeck(
  userId: string | null,
  deckData: { name: string; description: string }
): Promise<CustomDeck> {
  const newDeck: CustomDeck = {
    id: "deck_" + Date.now(),
    name: deckData.name,
    description: deckData.description,
    created_at: new Date().toISOString(),
  };

  if (!userId) {
    const local = localStorage.getItem("lingua_decks_guest");
    const decks = local ? JSON.parse(local) : [];
    decks.unshift(newDeck);
    localStorage.setItem("lingua_decks_guest", JSON.stringify(decks));
    return newDeck;
  }

  try {
    const dbDeck = {
      ...newDeck,
      id: undefined, // Let Supabase generate ID if it's database schema auto-uuid
      user_id: userId,
    };

    const { data, error } = await supabase
      .from("decks")
      .insert([dbDeck])
      .select();

    if (error) {
      console.warn("Supabase save deck failed, saving to user local storage:", error.message);
      const localKey = `lingua_decks_${userId}`;
      const local = localStorage.getItem(localKey);
      const decks = local ? JSON.parse(local) : [];
      decks.unshift(newDeck);
      localStorage.setItem(localKey, JSON.stringify(decks));
      return newDeck;
    }

    if (data && data.length > 0) {
      return data[0] as CustomDeck;
    }
    return newDeck;
  } catch (err) {
    console.error("Database save deck error, using local storage:", err);
    const localKey = `lingua_decks_${userId}`;
    const local = localStorage.getItem(localKey);
    const decks = local ? JSON.parse(local) : [];
    decks.unshift(newDeck);
    localStorage.setItem(localKey, JSON.stringify(decks));
    return newDeck;
  }
}

/**
 * Delete a deck.
 */
export async function deleteDeck(userId: string | null, deckId: string | number): Promise<boolean> {
  if (!userId) {
    const local = localStorage.getItem("lingua_decks_guest");
    if (local) {
      const decks: CustomDeck[] = JSON.parse(local);
      const filtered = decks.filter((d) => d.id !== deckId);
      localStorage.setItem("lingua_decks_guest", JSON.stringify(filtered));
      return true;
    }
    return false;
  }

  try {
    if (typeof deckId === "number" || (typeof deckId === "string" && deckId.startsWith("deck_"))) {
      const localKey = `lingua_decks_${userId}`;
      const local = localStorage.getItem(localKey);
      if (local) {
        const decks: CustomDeck[] = JSON.parse(local);
        const filtered = decks.filter((d) => d.id !== deckId);
        localStorage.setItem(localKey, JSON.stringify(filtered));
        return true;
      }
      return false;
    }

    const { error } = await supabase.from("decks").delete().eq("id", deckId);
    if (error) {
      console.warn("Supabase delete deck failed, deleting from local:", error.message);
      const localKey = `lingua_decks_${userId}`;
      const local = localStorage.getItem(localKey);
      if (local) {
        const decks: CustomDeck[] = JSON.parse(local);
        const filtered = decks.filter((d) => d.id !== deckId);
        localStorage.setItem(localKey, JSON.stringify(filtered));
        return true;
      }
      return false;
    }
    return true;
  } catch (err) {
    console.error("Error deleting deck:", err);
    return false;
  }
}

/**
 * Fetch vocabulary words for the authenticated user, or fall back to localStorage if database query fails.
 */
export async function fetchWords(userId: string | null): Promise<VocabularyWord[]> {
  if (!userId) {
    // Guest mode: load from localStorage
    const local = localStorage.getItem("lingua_words_guest");
    return local ? JSON.parse(local) : [];
  }

  try {
    const { data, error } = await supabase
      .from("vocabulary")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Supabase fetch failed, falling back to local storage:", error.message);
      // Fallback: use user-specific local storage
      const local = localStorage.getItem(`lingua_words_${userId}`);
      return local ? JSON.parse(local) : [];
    }

    return data as VocabularyWord[];
  } catch (err: any) {
    console.error("Error fetching from supabase:", err);
    const local = localStorage.getItem(`lingua_words_${userId}`);
    return local ? JSON.parse(local) : [];
  }
}

/**
 * Insert a vocabulary word. Falls back to localStorage.
 */
export async function saveWord(
  userId: string | null,
  wordData: Omit<VocabularyWord, "id" | "user_id" | "created_at">
): Promise<VocabularyWord> {
  const newWord: VocabularyWord = {
    ...wordData,
    created_at: new Date().toISOString(),
  };

  if (!userId) {
    // Guest mode: save to guest localStorage
    const local = localStorage.getItem("lingua_words_guest");
    const words: VocabularyWord[] = local ? JSON.parse(local) : [];
    // Assign mock id
    newWord.id = Date.now();
    words.unshift(newWord);
    localStorage.setItem("lingua_words_guest", JSON.stringify(words));
    return newWord;
  }

  try {
    // Add user_id
    const dbWord = {
      ...newWord,
      user_id: userId,
    };

    const { data, error } = await supabase
      .from("vocabulary")
      .insert([dbWord])
      .select();

    if (error) {
      console.warn("Supabase insert failed, saving to user local storage:", error.message);
      // Save locally under user profile
      const localKey = `lingua_words_${userId}`;
      const local = localStorage.getItem(localKey);
      const words: VocabularyWord[] = local ? JSON.parse(local) : [];
      newWord.id = Date.now();
      newWord.user_id = userId;
      words.unshift(newWord);
      localStorage.setItem(localKey, JSON.stringify(words));
      return newWord;
    }

    if (data && data.length > 0) {
      return data[0] as VocabularyWord;
    }
    return newWord;
  } catch (err) {
    console.error("Database insert error, using local storage:", err);
    const localKey = `lingua_words_${userId}`;
    const local = localStorage.getItem(localKey);
    const words: VocabularyWord[] = local ? JSON.parse(local) : [];
    newWord.id = Date.now();
    newWord.user_id = userId;
    words.unshift(newWord);
    localStorage.setItem(localKey, JSON.stringify(words));
    return newWord;
  }
}

/**
 * Update word status ('forgot', 'hard', 'easy'). Falls back to localStorage.
 */
export async function updateWordStatus(
  userId: string | null,
  wordId: string | number,
  status: "forgot" | "hard" | "easy"
): Promise<boolean> {
  if (!userId) {
    // Guest mode
    const local = localStorage.getItem("lingua_words_guest");
    if (local) {
      const words: VocabularyWord[] = JSON.parse(local);
      const updated = words.map((w) => {
        if (w.id === wordId) {
          return { ...w, status };
        }
        return w;
      });
      localStorage.setItem("lingua_words_guest", JSON.stringify(updated));
      return true;
    }
    return false;
  }

  try {
    // In database, check if id is number (local-fallback) or uuid
    if (typeof wordId === "number") {
      // Local fallback word
      const localKey = `lingua_words_${userId}`;
      const local = localStorage.getItem(localKey);
      if (local) {
        const words: VocabularyWord[] = JSON.parse(local);
        const updated = words.map((w) => (w.id === wordId ? { ...w, status } : w));
        localStorage.setItem(localKey, JSON.stringify(updated));
        return true;
      }
      return false;
    }

    const { error } = await supabase
      .from("vocabulary")
      .update({ status })
      .eq("id", wordId);

    if (error) {
      console.warn("Supabase update failed, updating in user local storage:", error.message);
      const localKey = `lingua_words_${userId}`;
      const local = localStorage.getItem(localKey);
      if (local) {
        const words: VocabularyWord[] = JSON.parse(local);
        const updated = words.map((w) => (w.id === wordId ? { ...w, status } : w));
        localStorage.setItem(localKey, JSON.stringify(updated));
        return true;
      }
      return false;
    }
    return true;
  } catch (err) {
    console.error("Failed to update status:", err);
    const localKey = `lingua_words_${userId}`;
    const local = localStorage.getItem(localKey);
    if (local) {
      const words: VocabularyWord[] = JSON.parse(local);
      const updated = words.map((w) => (w.id === wordId ? { ...w, status } : w));
      localStorage.setItem(localKey, JSON.stringify(updated));
      return true;
    }
    return false;
  }
}

/**
 * Delete a word.
 */
export async function deleteWord(userId: string | null, wordId: string | number): Promise<boolean> {
  if (!userId) {
    const local = localStorage.getItem("lingua_words_guest");
    if (local) {
      const words: VocabularyWord[] = JSON.parse(local);
      const filtered = words.filter((w) => w.id !== wordId);
      localStorage.setItem("lingua_words_guest", JSON.stringify(filtered));
      return true;
    }
    return false;
  }

  try {
    if (typeof wordId === "number") {
      const localKey = `lingua_words_${userId}`;
      const local = localStorage.getItem(localKey);
      if (local) {
        const words: VocabularyWord[] = JSON.parse(local);
        const filtered = words.filter((w) => w.id !== wordId);
        localStorage.setItem(localKey, JSON.stringify(filtered));
        return true;
      }
      return false;
    }

    const { error } = await supabase.from("vocabulary").delete().eq("id", wordId);
    if (error) {
      console.warn("Supabase delete failed, removing from user local storage:", error.message);
      const localKey = `lingua_words_${userId}`;
      const local = localStorage.getItem(localKey);
      if (local) {
        const words: VocabularyWord[] = JSON.parse(local);
        const filtered = words.filter((w) => w.id !== wordId);
        localStorage.setItem(localKey, JSON.stringify(filtered));
        return true;
      }
      return false;
    }
    return true;
  } catch (err) {
    console.error("Error deleting word:", err);
    return false;
  }
}

/**
 * Synchronize guest or local-fallback words to Supabase when user signs in.
 */
export async function syncWordsToCloud(userId: string): Promise<void> {
  try {
    // Check if there are local-fallback words for this user or guest words
    const guestLocal = localStorage.getItem("lingua_words_guest");
    const userLocal = localStorage.getItem(`lingua_words_${userId}`);

    let wordsToSync: VocabularyWord[] = [];
    if (guestLocal) {
      wordsToSync = wordsToSync.concat(JSON.parse(guestLocal));
    }
    if (userLocal) {
      wordsToSync = wordsToSync.concat(JSON.parse(userLocal));
    }

    if (wordsToSync.length === 0) return;

    // Filter unique words and format them
    const formattedWords = wordsToSync.map((w) => ({
      user_id: userId,
      word: w.word,
      language: w.language,
      meaning: w.meaning,
      pinyin: w.pinyin,
      word_type: w.word_type,
      example: w.example,
      example_meaning: w.example_meaning,
      status: w.status,
      level: w.level || null,
      visual_keywords: w.visual_keywords || null,
      image_url: w.image_url || null,
      deck_id: w.deck_id || null,
    }));

    const { error } = await supabase.from("vocabulary").insert(formattedWords);
    if (!error) {
      console.log("Synchronized local words to cloud successfully!");
      // Clear migrated items
      localStorage.removeItem("lingua_words_guest");
      localStorage.removeItem(`lingua_words_${userId}`);
    } else {
      console.warn("Could not sync local cache to database yet:", error.message);
    }
  } catch (err) {
    console.error("Sync error:", err);
  }
}

export interface UserProfile {
  id?: string;
  display_name: string;
  avatar_index: number;
  xp: number;
  coins: number;
  streak: number;
  last_active?: string;
  exam_date?: string | null;
  target_languages?: string[];
}

/**
 * Fetch the user profiles corresponding to rankings directly from the database.
 */
export async function fetchRankings(): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, display_name, avatar_index, xp, coins, streak")
      .order("xp", { ascending: false })
      .limit(50);

    if (error) {
      console.warn("Supabase fetch rankings error, fallback to empty array:", error.message);
      return [];
    }
    return (data || []) as UserProfile[];
  } catch (err) {
    console.error("Error fetching rankings from Supabase:", err);
    return [];
  }
}

/**
 * Fetch a single user's profile from profiles table, falling back to local storage.
 */
export async function fetchProfile(userId: string | null): Promise<UserProfile> {
  const defaultProfile: UserProfile = {
    display_name: "Học viên xuất sắc",
    avatar_index: 0,
    xp: 120,
    coins: 110,
    streak: 1,
    exam_date: null,
    target_languages: ["English", "Chinese"],
  };

  if (!userId) {
    const local = localStorage.getItem("lingua_profile_guest");
    return local ? JSON.parse(local) : defaultProfile;
  }

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.warn("Supabase fetch profile failed, using local profile:", error.message);
      const local = localStorage.getItem(`lingua_profile_${userId}`);
      return local ? JSON.parse(local) : defaultProfile;
    }

    if (data) {
      // Save locally under user profile cache
      localStorage.setItem(`lingua_profile_${userId}`, JSON.stringify(data));
      return data as UserProfile;
    } else {
      // Profile does not exist yet (maybe trigger hasn't fired or was guest). Create it!
      const initialProfile: UserProfile = {
        id: userId,
        display_name: localStorage.getItem("lingua_display_name") || defaultProfile.display_name,
        avatar_index: parseInt(localStorage.getItem("lingua_avatar_index") || "0", 10),
        xp: parseInt(localStorage.getItem("lingua_user_xp") || "120", 10),
        coins: parseInt(localStorage.getItem("lingua_user_coins") || "110", 10),
        streak: 1,
        exam_date: localStorage.getItem("lingua_exam_date") || null,
        target_languages: ["English", "Chinese"],
      };

      // Try inserting to cloud
      const { error: insertError } = await supabase.from("profiles").insert([initialProfile]);
      if (!insertError) {
        localStorage.setItem(`lingua_profile_${userId}`, JSON.stringify(initialProfile));
        return initialProfile;
      }
      return initialProfile;
    }
  } catch (err) {
    console.error("fetchProfile error:", err);
    return defaultProfile;
  }
}

/**
 * Update the user's profile in Supabase. Falls back to localStorage.
 */
export async function updateProfile(
  userId: string | null,
  updates: Partial<UserProfile>
): Promise<boolean> {
  if (!userId) {
    const local = localStorage.getItem("lingua_profile_guest");
    const current = local ? JSON.parse(local) : {
      display_name: "Học viên xuất sắc",
      avatar_index: 0,
      xp: 120,
      coins: 110,
      streak: 1,
      target_languages: ["English", "Chinese"],
    };
    const updated = { ...current, ...updates };
    localStorage.setItem("lingua_profile_guest", JSON.stringify(updated));
    // also sync to loose key values for compatibility
    if (updates.display_name !== undefined) localStorage.setItem("lingua_display_name", updates.display_name);
    if (updates.xp !== undefined) localStorage.setItem("lingua_user_xp", updates.xp.toString());
    if (updates.coins !== undefined) localStorage.setItem("lingua_user_coins", updates.coins.toString());
    if (updates.exam_date !== undefined) localStorage.setItem("lingua_exam_date", updates.exam_date || "");
    return true;
  }

  try {
    // Save locally first to be responsive
    const localKey = `lingua_profile_${userId}`;
    const local = localStorage.getItem(localKey);
    const current = local ? JSON.parse(local) : {
      display_name: "Học viên xuất sắc",
      avatar_index: 0,
      xp: 120,
      coins: 110,
      streak: 1,
      target_languages: ["English", "Chinese"],
    };
    const updated = { ...current, ...updates };
    localStorage.setItem(localKey, JSON.stringify(updated));

    // Update in loose local keys to ensure other react hooks behave
    if (updates.display_name !== undefined) localStorage.setItem("lingua_display_name", updates.display_name);
    if (updates.xp !== undefined) localStorage.setItem("lingua_user_xp", updates.xp.toString());
    if (updates.coins !== undefined) localStorage.setItem("lingua_user_coins", updates.coins.toString());
    if (updates.exam_date !== undefined) localStorage.setItem("lingua_exam_date", updates.exam_date || "");

    // Update in Supabase profiles
    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", userId);

    if (error) {
      console.warn("Supabase update profile failed, saved locally:", error.message);
      return true;
    }
    return true;
  } catch (err) {
    console.error("updateProfile error:", err);
    return false;
  }
}

