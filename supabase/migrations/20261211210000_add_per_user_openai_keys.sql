-- Store each user's own OpenAI key in Supabase Vault.
create extension if not exists supabase_vault with schema vault;

-- The secret itself is encrypted by Vault; only service-role Edge Functions
-- can call the narrowly scoped RPC wrappers below.

create schema if not exists private;

create table if not exists private.user_provider_keys (
  user_id uuid primary key references auth.users(id) on delete cascade,
  provider text not null check (provider = 'openai'),
  secret_id uuid not null unique,
  updated_at timestamptz not null default now()
);

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;
revoke all on table private.user_provider_keys from public, anon, authenticated;
grant select, insert, update, delete on table private.user_provider_keys to service_role;

create or replace function private.set_user_openai_key(p_user_id uuid, p_api_key text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  existing_id uuid;
  created_id uuid;
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
    raise exception 'forbidden';
  end if;
  if p_user_id is null or p_api_key is null or length(p_api_key) < 20 or length(p_api_key) > 512 then
    raise exception 'invalid_key';
  end if;
  select secret_id into existing_id
  from private.user_provider_keys
  where user_id = p_user_id and provider = 'openai'
  for update;

  if existing_id is null then
    created_id := vault.create_secret(
      p_api_key,
      'seakr-openai-' || p_user_id::text,
      'User-owned OpenAI API key for SeakR'
    );
    insert into private.user_provider_keys(user_id, provider, secret_id, updated_at)
    values (p_user_id, 'openai', created_id, now())
    on conflict (user_id) do update
      set secret_id = excluded.secret_id, updated_at = now();
  else
    perform vault.update_secret(
      existing_id,
      p_api_key,
      'seakr-openai-' || p_user_id::text,
      'User-owned OpenAI API key for SeakR'
    );
    update private.user_provider_keys set updated_at = now()
      where user_id = p_user_id and provider = 'openai';
  end if;
end;
$$;

create or replace function private.get_user_openai_key(p_user_id uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  result text;
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
    raise exception 'forbidden';
  end if;
  select ds.decrypted_secret into result
  from private.user_provider_keys k
  join vault.decrypted_secrets ds on ds.id = k.secret_id
  where k.user_id = p_user_id and k.provider = 'openai';
  return result;
end;
$$;

create or replace function private.delete_user_openai_key(p_user_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  existing_id uuid;
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
    raise exception 'forbidden';
  end if;
  select secret_id into existing_id from private.user_provider_keys
    where user_id = p_user_id and provider = 'openai';
  delete from private.user_provider_keys where user_id = p_user_id and provider = 'openai';
  if existing_id is not null then
    delete from vault.secrets where id = existing_id;
  end if;
end;
$$;

create or replace function public.seakr_set_user_openai_key(p_user_id uuid, p_api_key text)
returns void language sql security definer set search_path = ''
as $$ select private.set_user_openai_key(p_user_id, p_api_key); $$;

create or replace function public.seakr_get_user_openai_key(p_user_id uuid)
returns text language sql security definer set search_path = ''
as $$ select private.get_user_openai_key(p_user_id); $$;

create or replace function public.seakr_delete_user_openai_key(p_user_id uuid)
returns void language sql security definer set search_path = ''
as $$ select private.delete_user_openai_key(p_user_id); $$;

revoke all on function private.set_user_openai_key(uuid, text) from public, anon, authenticated;
revoke all on function private.get_user_openai_key(uuid) from public, anon, authenticated;
revoke all on function private.delete_user_openai_key(uuid) from public, anon, authenticated;
revoke all on function public.seakr_set_user_openai_key(uuid, text) from public, anon, authenticated;
revoke all on function public.seakr_get_user_openai_key(uuid) from public, anon, authenticated;
revoke all on function public.seakr_delete_user_openai_key(uuid) from public, anon, authenticated;
grant execute on function private.set_user_openai_key(uuid, text) to service_role;
grant execute on function private.get_user_openai_key(uuid) to service_role;
grant execute on function private.delete_user_openai_key(uuid) to service_role;
grant execute on function public.seakr_set_user_openai_key(uuid, text) to service_role;
grant execute on function public.seakr_get_user_openai_key(uuid) to service_role;
grant execute on function public.seakr_delete_user_openai_key(uuid) to service_role;
