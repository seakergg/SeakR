create table if not exists public.seakr_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 20 and 2048 and endpoint like 'https://%'),
  p256dh text not null check (char_length(p256dh) between 20 and 256),
  auth text not null check (char_length(auth) between 10 and 128),
  expiration_time bigint,
  user_agent text not null default '' check (char_length(user_agent) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists seakr_push_subscriptions_user_id_idx on public.seakr_push_subscriptions(user_id);
alter table public.seakr_push_subscriptions enable row level security;
revoke all on public.seakr_push_subscriptions from anon;
revoke all on public.seakr_push_subscriptions from authenticated;
grant select, insert, update, delete on public.seakr_push_subscriptions to authenticated;
drop policy if exists "Users read own push subscriptions" on public.seakr_push_subscriptions;
create policy "Users read own push subscriptions" on public.seakr_push_subscriptions for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users add own push subscriptions" on public.seakr_push_subscriptions;
create policy "Users add own push subscriptions" on public.seakr_push_subscriptions for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own push subscriptions" on public.seakr_push_subscriptions;
create policy "Users update own push subscriptions" on public.seakr_push_subscriptions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own push subscriptions" on public.seakr_push_subscriptions;
create policy "Users delete own push subscriptions" on public.seakr_push_subscriptions for delete to authenticated using ((select auth.uid()) = user_id);
comment on table public.seakr_push_subscriptions is 'Per-user browser push endpoints. Subscription keys are readable only by the owning user and server-side push function.';
