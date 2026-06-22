-- SQL Schema for luyentu.com (Supabase)
-- Target Database: PostgreSQL (Supabase Default)
-- This schema establishes the core architecture for gamification, learning path management, and dual-language vocabulary spaces.

-- Enabled extensions for secure UUID generation (if not enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

--------------------------------------------------------------------------------
-- 1. PROFILES TABLE: Manages global gamification state and user preferences
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    display_name TEXT DEFAULT 'Học viên xuất sắc',
    avatar_index INT DEFAULT 0,
    xp INTEGER DEFAULT 120,
    coins INTEGER DEFAULT 110,
    streak INTEGER DEFAULT 1,
    last_active DATE DEFAULT CURRENT_DATE,
    exam_date DATE,
    target_languages TEXT[] DEFAULT ARRAY['English', 'Chinese'],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Turn on Row-Level Security (RLS) for public.profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- CREATE RLS Policies: Ensure users can read/write only their own profiles
CREATE POLICY "Allow public read for testing or leaderboards" 
    ON public.profiles FOR SELECT 
    USING (true);

CREATE POLICY "Allow update for owners" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id);

CREATE POLICY "Allow insert for auth owners" 
    ON public.profiles FOR INSERT 
    WITH CHECK (auth.uid() = id);

--------------------------------------------------------------------------------
-- 2. DECKS TABLE: Custom structured cards collections for space partition
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.decks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    language TEXT NOT NULL CHECK (language IN ('English', 'Chinese')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Turn on Row-Level Security (RLS) for public.decks
ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY;

-- CREATE RLS Policies: Owners manage their own decks
CREATE POLICY "Allow users to read their own decks" 
    ON public.decks FOR SELECT 
    USING (auth.uid() = user_id OR user_id IS NULL); -- Allow reading global system decks (user_id is NULL)

CREATE POLICY "Allow users to insert their own decks" 
    ON public.decks FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow users to update their own decks" 
    ON public.decks FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Allow users to delete their own decks" 
    ON public.decks FOR DELETE 
    USING (auth.uid() = user_id);

--------------------------------------------------------------------------------
-- 3. VOCABULARY TABLE: Custom user-authored words or synced curriculum paths
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vocabulary (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    deck_id UUID REFERENCES public.decks(id) ON DELETE SET NULL,
    word TEXT NOT NULL,
    language TEXT NOT NULL CHECK (language IN ('English', 'Chinese')),
    meaning TEXT NOT NULL,
    pinyin TEXT DEFAULT '', -- Pronunciation assistance (Pinyin for Chinese, phonetics for English)
    word_type TEXT DEFAULT 'noun', -- grammatical type (noun, verb, adj, etc.)
    example TEXT DEFAULT '',
    example_meaning TEXT DEFAULT '',
    status TEXT DEFAULT 'easy'::text CHECK (status IN ('forgot', 'hard', 'easy')),
    level TEXT DEFAULT 'Beginner', -- HSK or CEFR level
    visual_keywords TEXT,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Turn on Row-Level Security (RLS) for public.vocabulary
ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;

-- CREATE RLS Policies: Lock vocabulary records strictly to active session owners
CREATE POLICY "Users can read their own vocabulary" 
    ON public.vocabulary FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own vocabulary" 
    ON public.vocabulary FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own vocabulary" 
    ON public.vocabulary FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own vocabulary" 
    ON public.vocabulary FOR DELETE 
    USING (auth.uid() = user_id);

--------------------------------------------------------------------------------
-- 4. DATABASE CO-WORK PERFORMANCE INDEXES
--------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_vocabulary_user_id ON public.vocabulary(user_id);
CREATE INDEX IF NOT EXISTS idx_vocabulary_language ON public.vocabulary(language);
CREATE INDEX IF NOT EXISTS idx_decks_user_id ON public.decks(user_id);

--------------------------------------------------------------------------------
-- 5. TRIGGER FOR NEW AUTH USERS SIGN-UP DYNAMICS
-- Automatically instantiates a profile whenever a user registers with Supabase Auth
--------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, display_name, avatar_index, xp, coins, streak)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'name', 'Học viên mới'),
        0,
        120, -- Seed standard baseline XP
        110, -- Seed starting coin budget
        1
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
