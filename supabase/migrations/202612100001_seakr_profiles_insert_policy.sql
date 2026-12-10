-- Allow a signed-in user to create their own SeakR profile row.
-- Required by the profile editor's upsert() operation.
drop policy if exists "Users can insert their own SeakR profile" on public.seakr_profiles;
create policy "Users can insert their own SeakR profile"
  on public.seakr_profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

grant insert on public.seakr_profiles to authenticated;
