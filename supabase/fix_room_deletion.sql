-- Enable deletion for room owners
create policy "Users can delete their own rooms"
on rooms for delete
using (auth.uid() = created_by);

-- Ensure Foreign Keys delete dependent data (Cascade)
-- Note: This requires dropping and recreating the constraints if they were not created with CASCADE initially.

-- Fix FK for room_members
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'room_members_room_id_fkey') THEN
        ALTER TABLE room_members DROP CONSTRAINT room_members_room_id_fkey;
    END IF;
END $$;

ALTER TABLE room_members
ADD CONSTRAINT room_members_room_id_fkey
FOREIGN KEY (room_id) REFERENCES rooms(id)
ON DELETE CASCADE;

-- Fix FK for messages
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'messages_room_id_fkey') THEN
        ALTER TABLE messages DROP CONSTRAINT messages_room_id_fkey;
    END IF;
END $$;

ALTER TABLE messages
ADD CONSTRAINT messages_room_id_fkey
FOREIGN KEY (room_id) REFERENCES rooms(id)
ON DELETE CASCADE;
