-- =========================================
-- SETUP: Supabase Storage for Profiles
-- Run this in Supabase SQL Editor
-- =========================================

-- 1. Create a public bucket for avatars
-- Note: 'avatars' is the standard bucket name for this
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true);

-- 2. Allow public access to view avatars
create policy "Avatar Public View"
  on storage.objects for select
  using ( bucket_id = 'avatars' );

-- 3. Allow authenticated users to upload their own avatar
-- Defines that filename must start with the user's folder (uuid)
create policy "Avatar User Upload"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars' 
    and auth.uid() = (storage.foldername(name))[1]::uuid
  );

-- 4. Allow users to update their own avatar
create policy "Avatar User Update"
  on storage.objects for update
  using (
    bucket_id = 'avatars' 
    and auth.uid() = (storage.foldername(name))[1]::uuid
  );
