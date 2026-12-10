create table if not exists public.seakr_cloud_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google_drive','onedrive')),
  account_email text,
  token_ciphertext text not null,
  token_expires_at timestamptz,
  scopes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);
create index if not exists seakr_cloud_connections_user_idx
  on public.seakr_cloud_connections(user_id);

create table if not exists public.seakr_cloud_oauth_states (
  state text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google_drive','onedrive')),
  code_verifier text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists seakr_cloud_oauth_states_expiry_idx
  on public.seakr_cloud_oauth_states(expires_at);

alter table public.seakr_cloud_connections enable row level security;
alter table public.seakr_cloud_oauth_states enable row level security;
revoke all on public.seakr_cloud_connections from anon, authenticated;
revoke all on public.seakr_cloud_oauth_states from anon, authenticated;
grant all on public.seakr_cloud_connections to service_role;
grant all on public.seakr_cloud_oauth_states to service_role;
