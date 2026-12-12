create schema if not exists seakr_private;
revoke all on schema seakr_private from public, anon, authenticated;
grant usage on schema seakr_private to service_role;

create table if not exists seakr_private.session_transfers (
  code_hash text primary key check (length(code_hash) = 64),
  user_id uuid not null references auth.users(id) on delete cascade,
  key_id text not null check (length(key_id) = 43),
  wrapped_key text not null,
  iv text not null,
  ciphertext text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  constraint session_transfers_expiry_check check (expires_at > created_at)
);

alter table seakr_private.session_transfers enable row level security;
revoke all on table seakr_private.session_transfers from public, anon, authenticated;
grant select, insert, update, delete on table seakr_private.session_transfers to service_role;

create index if not exists session_transfers_user_expiry_idx
  on seakr_private.session_transfers (user_id, expires_at);
