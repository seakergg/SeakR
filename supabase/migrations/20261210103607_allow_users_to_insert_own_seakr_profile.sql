-- Allow authenticated users to create only their own SeakR profile.
-- This also keeps older cached clients using upsert() compatible.
grant insert on table public.seakr_profiles to authenticated;

drop policy if exists "Users can insert their own SeakR profile" on public.seakr_profiles;
create policy "Users can insert their own SeakR profile"
  on public.seakr_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);
