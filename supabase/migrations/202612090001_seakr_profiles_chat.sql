-- SeakR profiles and private direct messages with recipe/chess sharing.
-- Run in Supabase Dashboard -> SQL Editor. All access is protected by RLS.
create extension if not exists pgcrypto;

create table if not exists public.seakr_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-zA-Z0-9_]{3,24}$'),
  display_name text not null default 'SeakR felhasználó' check (char_length(display_name) between 1 and 48),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.seakr_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  message_type text not null default 'text' check (message_type in ('text','recipe','chess')),
  body text not null default '' check (char_length(body) <= 5000),
  share_data jsonb not null default '{}'::jsonb check (pg_column_size(share_data) <= 20000),
  created_at timestamptz not null default now(),
  constraint seakr_no_self_message check (sender_id <> recipient_id)
);

create index if not exists seakr_messages_pair_created_idx
  on public.seakr_messages (sender_id, recipient_id, created_at desc);
create index if not exists seakr_messages_recipient_created_idx
  on public.seakr_messages (recipient_id, created_at desc);

create or replace function public.seakr_create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate text;
begin
  candidate := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'user_name', new.raw_user_meta_data->>'preferred_username', split_part(coalesce(new.email, 'user'), '@', 1)), '[^a-zA-Z0-9_]', '', 'g'));
  candidate := left(candidate, 12);
  if length(candidate) < 3 then candidate := 'user'; end if;
  candidate := candidate || '_' || substr(replace(new.id::text, '-', ''), 1, 8);
  insert into public.seakr_profiles (id, username, display_name)
  values (new.id, candidate, left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', candidate), 48))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists seakr_auth_user_profile on auth.users;
create trigger seakr_auth_user_profile
  after insert on auth.users
  for each row execute procedure public.seakr_create_profile();


-- Backfill profiles for users who already existed before this migration.
insert into public.seakr_profiles (id, username, display_name)
select u.id,
       left(coalesce(nullif(lower(regexp_replace(coalesce(u.raw_user_meta_data->>'user_name', u.raw_user_meta_data->>'preferred_username', split_part(coalesce(u.email, 'user'), '@', 1)), '[^a-zA-Z0-9_]', '', 'g')), ''), 'user'), 12)
         || '_' || substr(replace(u.id::text, '-', ''), 1, 8),
       left(coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', 'SeakR felhasználó'), 48)
from auth.users u
on conflict (id) do nothing;

alter table public.seakr_profiles enable row level security;
alter table public.seakr_messages enable row level security;

drop policy if exists "SeakR profiles visible to signed-in users" on public.seakr_profiles;
create policy "SeakR profiles visible to signed-in users"
  on public.seakr_profiles for select to authenticated using (true);

drop policy if exists "Users can update their own SeakR profile" on public.seakr_profiles;
create policy "Users can update their own SeakR profile"
  on public.seakr_profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users can read their own direct messages" on public.seakr_messages;
create policy "Users can read their own direct messages"
  on public.seakr_messages for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "Users can send direct messages as themselves" on public.seakr_messages;
create policy "Users can send direct messages as themselves"
  on public.seakr_messages for insert to authenticated
  with check (auth.uid() = sender_id and sender_id <> recipient_id);

drop policy if exists "Senders can delete their own messages" on public.seakr_messages;
create policy "Senders can delete their own messages"
  on public.seakr_messages for delete to authenticated using (auth.uid() = sender_id);

grant select, update on public.seakr_profiles to authenticated;
grant select, insert, delete on public.seakr_messages to authenticated;
