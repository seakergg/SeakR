-- Unified SeakR XP ledger: games and verified programming challenges share one point scale.
create table if not exists public.seakr_xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('games','programming')),
  activity_key text not null check (char_length(activity_key) between 2 and 64),
  points integer not null default 10 check (points = 10),
  activity_day date not null default (now() at time zone 'utc')::date,
  created_at timestamptz not null default now()
);

create unique index if not exists seakr_xp_game_daily_uidx
  on public.seakr_xp_events(user_id, activity_key, activity_day)
  where category = 'games';
create unique index if not exists seakr_xp_programming_once_uidx
  on public.seakr_xp_events(user_id, activity_key)
  where category = 'programming';
create index if not exists seakr_xp_leaderboard_idx
  on public.seakr_xp_events(user_id, created_at desc);

alter table public.seakr_xp_events enable row level security;
drop policy if exists "Authenticated users can read SeakR XP ledger" on public.seakr_xp_events;
create policy "Authenticated users can read SeakR XP ledger"
  on public.seakr_xp_events for select to authenticated using (true);
revoke all on public.seakr_xp_events from anon, authenticated;
grant select on public.seakr_xp_events to authenticated;

create or replace function public.seakr_award_xp(p_category text, p_activity_key text)
returns table(awarded boolean, points_awarded integer, total_xp bigint, reason text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_day date := (now() at time zone 'utc')::date;
  v_count integer;
  v_allowed text[];
  v_total bigint;
  v_inserted integer := 0;
begin
  if v_uid is null then raise exception 'Bejelentkezés szükséges.' using errcode = '28000'; end if;
  if p_category = 'games' then
    v_allowed := array['block','mahjong','wordle','wow','2048','snake','mines','memory','tictactoe','simon','lights','hangman','connect','rps','reaction','math','color','breakout','whack','guess'];
  elsif p_category = 'programming' then
    v_allowed := array['sum-two','reverse-string','is-even','count-vowels','max-number'];
  else
    raise exception 'Ismeretlen XP-kategória.' using errcode = '22023';
  end if;
  if not (p_activity_key = any(v_allowed)) then
    raise exception 'Ismeretlen vagy nem engedélyezett kihívás.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_uid::text), hashtext(p_category));

  if p_category = 'programming' and exists (
    select 1 from public.seakr_xp_events e
    where e.user_id = v_uid and e.category = p_category and e.activity_key = p_activity_key
  ) then
    select coalesce(sum(e.points),0) into v_total from public.seakr_xp_events e where e.user_id=v_uid;
    return query select false, 0, v_total, 'Ezt a programozási feladatot már teljesítetted.';
    return;
  end if;

  if p_category = 'games' and exists (
    select 1 from public.seakr_xp_events e
    where e.user_id=v_uid and e.category=p_category and e.activity_key=p_activity_key and e.activity_day=v_day
  ) then
    select coalesce(sum(e.points),0) into v_total from public.seakr_xp_events e where e.user_id=v_uid;
    return query select false, 0, v_total, 'Ezt a játékot ma már elszámoltuk.';
    return;
  end if;

  select count(*) into v_count from public.seakr_xp_events e
  where e.user_id=v_uid and e.category=p_category and e.activity_day=v_day;
  if v_count >= 5 then
    select coalesce(sum(e.points),0) into v_total from public.seakr_xp_events e where e.user_id=v_uid;
    return query select false, 0, v_total, 'Elérted a napi kategórialimitet.';
    return;
  end if;

  insert into public.seakr_xp_events(user_id,category,activity_key,points,activity_day)
  values(v_uid,p_category,p_activity_key,10,v_day)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;

  select coalesce(sum(e.points),0) into v_total from public.seakr_xp_events e where e.user_id=v_uid;
  return query select v_inserted > 0, case when v_inserted > 0 then 10 else 0 end, v_total,
    case when v_inserted > 0 then '10 XP jóváírva.' else 'Ezt a teljesítményt már elszámoltuk.' end;
end;
$$;

revoke all on function public.seakr_award_xp(text,text) from public, anon;
grant execute on function public.seakr_award_xp(text,text) to authenticated;

create or replace function public.seakr_get_leaderboard()
returns table(
  user_id uuid,
  username text,
  display_name text,
  total_xp bigint,
  games_xp bigint,
  programming_xp bigint,
  completed_activities bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.id, p.username, p.display_name,
    coalesce(sum(e.points),0)::bigint as total_xp,
    coalesce(sum(e.points) filter (where e.category='games'),0)::bigint as games_xp,
    coalesce(sum(e.points) filter (where e.category='programming'),0)::bigint as programming_xp,
    count(e.id)::bigint as completed_activities
  from public.seakr_profiles p
  left join public.seakr_xp_events e on e.user_id=p.id
  group by p.id,p.username,p.display_name
  order by total_xp desc, completed_activities desc, p.username asc
  limit 100;
$$;
revoke all on function public.seakr_get_leaderboard() from public, anon;
grant execute on function public.seakr_get_leaderboard() to authenticated;
