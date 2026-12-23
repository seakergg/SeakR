create table if not exists public.selfhelp_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null default '' check (char_length(body) <= 180),
  category text not null default 'Saját idő' check (char_length(category) <= 40),
  due_at timestamptz not null,
  next_fire_at timestamptz not null,
  repeat_minutes integer not null default 180 check (repeat_minutes between 30 and 1440),
  daily_limit integer not null default 3 check (daily_limit between 1 and 5),
  sent_today integer not null default 0 check (sent_today between 0 and 5),
  sent_local_date date,
  quiet_start time not null default '22:00',
  quiet_end time not null default '07:00',
  timezone text not null default 'Europe/Budapest',
  status text not null default 'active' check (status in ('active','paused','acknowledged','completed')),
  acknowledged_at timestamptz,
  completed_at timestamptz,
  last_sent_at timestamptz,
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists selfhelp_reminders_due_idx
  on public.selfhelp_reminders(status,next_fire_at) where status='active';
create index if not exists selfhelp_reminders_user_idx on public.selfhelp_reminders(user_id,created_at desc);
alter table public.selfhelp_reminders enable row level security;
revoke all on public.selfhelp_reminders from anon;
grant select,insert,update,delete on public.selfhelp_reminders to authenticated;
drop policy if exists "SelfHelp users manage own reminders" on public.selfhelp_reminders;
create policy "SelfHelp users manage own reminders" on public.selfhelp_reminders
  for all to authenticated
  using ((select auth.uid())=user_id)
  with check ((select auth.uid())=user_id);

create or replace function seakr_private.dispatch_selfhelp_reminders()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_secret text;
begin
  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name='seakr_push_webhook_secret'
  limit 1;
  if v_secret is null then
    raise warning 'SelfHelp push scheduler secret is missing';
    return;
  end if;
  perform net.http_post(
    url:='https://byjgizbdkatasysihsgv.supabase.co/functions/v1/selfhelp-reminders',
    body:='{"action":"dispatch"}'::jsonb,
    headers:=jsonb_build_object(
      'Content-Type','application/json',
      'apikey','sb_publishable_5pwqYGZdwKcJYP2PsDrUKQ_D3nYRDcn',
      'x-selfhelp-cron-secret',v_secret
    ),
    timeout_milliseconds:=10000
  );
end;
$$;
revoke all on function seakr_private.dispatch_selfhelp_reminders() from public,anon,authenticated;
select cron.unschedule(jobid) from cron.job where jobname='selfhelp-reminders-every-minute';
select cron.schedule('selfhelp-reminders-every-minute','* * * * *',
  'select seakr_private.dispatch_selfhelp_reminders()');
