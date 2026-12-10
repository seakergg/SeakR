create table if not exists public.seakr_ai_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 600),
  category text not null default 'general' check (char_length(category) between 1 and 32),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists seakr_ai_memories_user_enabled_idx
  on public.seakr_ai_memories (user_id, enabled, created_at desc);
alter table public.seakr_ai_memories enable row level security;
drop policy if exists "Users manage own AI memories" on public.seakr_ai_memories;
create policy "Users manage own AI memories"
  on public.seakr_ai_memories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.seakr_ai_memories to authenticated;
revoke all on public.seakr_ai_memories from anon;