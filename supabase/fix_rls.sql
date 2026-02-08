-- =========================================
-- FIX v3: Complete RLS Policies
-- Run this in Supabase SQL Editor
-- =========================================

-- ===== MESSAGES TABLE POLICIES =====
DROP POLICY IF EXISTS "Room members can view messages" ON messages;
DROP POLICY IF EXISTS "Room members can send messages" ON messages;
DROP POLICY IF EXISTS "View messages" ON messages;
DROP POLICY IF EXISTS "Send messages" ON messages;

-- Users can view messages in rooms they are members of
CREATE POLICY "View messages"
    ON messages FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM room_members
            WHERE room_members.room_id = messages.room_id
            AND room_members.user_id = auth.uid()
        )
    );

-- Users can insert messages in rooms they are members of
CREATE POLICY "Send messages"
    ON messages FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND
        EXISTS (
            SELECT 1 FROM room_members
            WHERE room_members.room_id = messages.room_id
            AND room_members.user_id = auth.uid()
        )
    );

-- ===== ROOM_MEMBERS TABLE POLICIES =====
DROP POLICY IF EXISTS "Room members can view membership" ON room_members;
DROP POLICY IF EXISTS "Room creators can add members" ON room_members;
DROP POLICY IF EXISTS "View room members" ON room_members;
DROP POLICY IF EXISTS "Add room members" ON room_members;
DROP POLICY IF EXISTS "View own memberships" ON room_members;
DROP POLICY IF EXISTS "Insert memberships" ON room_members;

-- Simple policy: users can view their own memberships
CREATE POLICY "View own memberships"
    ON room_members FOR SELECT
    USING (user_id = auth.uid());

-- Allow any authenticated user to insert memberships
CREATE POLICY "Insert memberships"
    ON room_members FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

-- ===== ROOMS TABLE POLICIES =====
DROP POLICY IF EXISTS "Room members can view rooms" ON rooms;
DROP POLICY IF EXISTS "Authenticated users can create rooms" ON rooms;
DROP POLICY IF EXISTS "Users can view their rooms" ON rooms;
DROP POLICY IF EXISTS "View rooms" ON rooms;
DROP POLICY IF EXISTS "Create rooms" ON rooms;

-- View rooms you created or are member of
CREATE POLICY "View rooms"
    ON rooms FOR SELECT
    USING (
        created_by = auth.uid() 
        OR 
        EXISTS (
            SELECT 1 FROM room_members
            WHERE room_members.room_id = rooms.id
            AND room_members.user_id = auth.uid()
        )
    );

-- Create rooms
CREATE POLICY "Create rooms"
    ON rooms FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

-- =========================================
-- DONE! All RLS policies are now correct
-- =========================================
