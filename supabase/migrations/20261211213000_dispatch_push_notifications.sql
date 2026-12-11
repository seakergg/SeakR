create schema if not exists extensions;
create extension if not exists pg_net with schema extensions;

do $$
begin
  if not exists (select 1 from vault.decrypted_secrets where name = 'seakr_push_webhook_secret') then
    perform vault.create_secret(gen_random_uuid()::text, 'seakr_push_webhook_secret', 'Internal authentication for the SeakR notification push webhook');
  end if;
end;
$$;

create or replace function public.seakr_get_push_webhook_secret()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare v_secret text;
begin
  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name = 'seakr_push_webhook_secret'
  limit 1;
  return v_secret;
end;
$$;
revoke all on function public.seakr_get_push_webhook_secret() from public, anon, authenticated;
grant execute on function public.seakr_get_push_webhook_secret() to service_role;

create or replace function seakr_private.dispatch_push_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_secret text;
begin
  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name = 'seakr_push_webhook_secret'
  limit 1;
  if v_secret is null then
    raise warning 'SeakR push webhook secret is not configured';
    return new;
  end if;
  perform net.http_post(
    url := 'https://byjgizbdkatasysihsgv.supabase.co/functions/v1/seakr-push',
    body := jsonb_build_object(
      'type', 'INSERT',
      'schema', 'public',
      'table', 'seakr_notifications',
      'record', to_jsonb(new)
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'sb_publishable_5pwqYGZdwKcJYP2PsDrUKQ_D3nYRDcn',
      'x-seakr-hook-secret', v_secret
    ),
    timeout_milliseconds := 10000
  );
  return new;
end;
$$;

drop trigger if exists seakr_push_notification_dispatch on public.seakr_notifications;
create trigger seakr_push_notification_dispatch
after insert on public.seakr_notifications
for each row execute function seakr_private.dispatch_push_notification();

comment on function seakr_private.dispatch_push_notification() is
  'Dispatches newly created SeakR notifications asynchronously to the push Edge Function using a Vault-held secret.';


create or replace function public.seakr_get_vapid_config()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'publicKey', (select decrypted_secret from vault.decrypted_secrets where name='seakr_vapid_public' limit 1),
    'privateKey', (select decrypted_secret from vault.decrypted_secrets where name='seakr_vapid_private' limit 1),
    'subject', (select decrypted_secret from vault.decrypted_secrets where name='seakr_vapid_subject' limit 1)
  );
$$;
revoke all on function public.seakr_get_vapid_config() from public, anon, authenticated;
grant execute on function public.seakr_get_vapid_config() to service_role;
