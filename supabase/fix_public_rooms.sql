-- =========================================
-- FIX v4: Allow viewing Public Rooms
-- Run this in Supabase SQL Editor
-- =========================================

-- Disable RLS on rooms temporarily to fix policy
ALTER TABLE rooms DISABLE ROW LEVEL SECURITY;

-- Drop restrictive policy
DROP POLICY IF EXISTS "View rooms" ON rooms;

-- Create inclusive policy (View own rooms OR any group room)
CREATE POLICY "View rooms"
    ON rooms FOR SELECT
    USING (
        -- User created the room
        created_by = auth.uid() 
        OR 
        -- User is a member
        EXISTS (
            SELECT 1 FROM room_members
            WHERE room_members.room_id = rooms.id
            AND room_members.user_id = auth.uid()
        )
        OR
        -- Room is a public group (allow everyone to see it to join)
        type = 'group'
    );

-- Re-enable RLS
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

-- =========================================
-- FIX: Online Status (Presence)
-- =========================================

-- Ensure real-time is enabled for rooms and room_members
begin;
  drop publication if exists supabase_realtime;
  create publication supabase_realtime;
commit;
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table rooms;
alter publication supabase_realtime add table room_members;
alter publication supabase_realtime add table profiles;
