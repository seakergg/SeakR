create table if not exists public.selfhelp_devices (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null check (char_length(token_hash)=64),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
alter table public.selfhelp_devices enable row level security;
revoke all on public.selfhelp_devices from anon, authenticated;
grant all on public.selfhelp_devices to service_role;

create table if not exists public.selfhelp_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.selfhelp_devices(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 20 and 2048 and endpoint like 'https://%'),
  p256dh text not null check (char_length(p256dh) between 20 and 256),
  auth text not null check (char_length(auth) between 10 and 128),
  expiration_time bigint,
  user_agent text not null default '' check (char_length(user_agent)<=500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists selfhelp_push_subscriptions_device_idx
  on public.selfhelp_push_subscriptions(device_id);
alter table public.selfhelp_push_subscriptions enable row level security;
revoke all on public.selfhelp_push_subscriptions from anon, authenticated;
grant all on public.selfhelp_push_subscriptions to service_role;

alter table public.selfhelp_reminders alter column user_id drop not null;
alter table public.selfhelp_reminders
  add column if not exists device_id uuid references public.selfhelp_devices(id) on delete cascade;
alter table public.selfhelp_reminders
  add constraint selfhelp_reminders_owner_required
  check (user_id is not null or device_id is not null);
create index if not exists selfhelp_reminders_device_due_idx
  on public.selfhelp_reminders(device_id,status,next_fire_at)
  where status='active';
grant all on public.selfhelp_reminders to service_role;
