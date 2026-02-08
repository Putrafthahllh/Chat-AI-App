-- =========================================
-- Supabase Database Schema for Chat AI App
-- Run this in Supabase SQL Editor
-- =========================================

-- =====================
-- STEP 1: CREATE ALL TABLES FIRST
-- =====================

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    username TEXT UNIQUE,
    avatar_url TEXT,
    status TEXT DEFAULT 'Hey, I am using Chat AI!',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ROOMS TABLE
CREATE TABLE IF NOT EXISTS rooms (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT,
    type TEXT CHECK (type IN ('direct', 'group')) DEFAULT 'direct',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users ON DELETE SET NULL
);

-- 3. ROOM_MEMBERS TABLE
CREATE TABLE IF NOT EXISTS room_members (
    room_id UUID REFERENCES rooms ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    is_admin BOOLEAN DEFAULT FALSE,
    PRIMARY KEY (room_id, user_id)
);

-- 4. MESSAGES TABLE
CREATE TABLE IF NOT EXISTS messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    room_id UUID REFERENCES rooms ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE,
    content TEXT NOT NULL,
    type TEXT DEFAULT 'text' CHECK (type IN ('text', 'image', 'file', 'ai')),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);


-- =====================
-- STEP 2: ENABLE RLS ON ALL TABLES
-- =====================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;


-- =====================
-- STEP 3: CREATE POLICIES (after all tables exist)
-- =====================

-- PROFILES Policies
CREATE POLICY "Public profiles are viewable by everyone"
    ON profiles FOR SELECT
    USING (true);

CREATE POLICY "Users can update their own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- ROOMS Policies
CREATE POLICY "Room members can view rooms"
    ON rooms FOR SELECT
    USING (
        id IN (
            SELECT room_id FROM room_members
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Authenticated users can create rooms"
    ON rooms FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

-- ROOM_MEMBERS Policies
CREATE POLICY "Room members can view membership"
    ON room_members FOR SELECT
    USING (
        room_id IN (
            SELECT room_id FROM room_members
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Room creators can add members"
    ON room_members FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

-- MESSAGES Policies
CREATE POLICY "Room members can read messages"
    ON messages FOR SELECT
    USING (
        room_id IN (
            SELECT room_id FROM room_members
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Room members can send messages"
    ON messages FOR INSERT
    WITH CHECK (
        room_id IN (
            SELECT room_id FROM room_members
            WHERE user_id = auth.uid()
        )
    );


-- =====================
-- STEP 4: AUTO-CREATE PROFILE TRIGGER
-- =====================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, username)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- =====================
-- STEP 5: ENABLE REALTIME FOR MESSAGES
-- =====================
ALTER PUBLICATION supabase_realtime ADD TABLE messages;


-- =====================
-- STEP 6: INDEXES FOR PERFORMANCE
-- =====================
CREATE INDEX IF NOT EXISTS idx_messages_room_id ON messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_room_members_user_id ON room_members(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);


-- =========================================
-- DONE! Your database is ready.
-- =========================================
