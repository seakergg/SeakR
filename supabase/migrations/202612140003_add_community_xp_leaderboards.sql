-- Community-aware XP: each member's XP contributes to a community only while they are a member.
-- Personal XP remains canonical and is never duplicated by community membership.
alter table public.seakr_communities
  add column if not exists game_key text;

alter table public.seakr_communities
  drop constraint if exists seakr_communities_game_key_check;

alter table public.seakr_communities
  add constraint seakr_communities_game_key_check
  check (game_key is null or game_key in (
    'block','mahjong','wordle','wow','2048','snake','mines','memory','tictactoe',
    'simon','lights','hangman','connect','rps','reaction','math','color','breakout','whack','guess'
  ));

create index if not exists seakr_communities_game_key_idx
  on public.seakr_communities(game_key, created_at desc);

create or replace function public.seakr_get_community_leaderboard(
  p_community_id uuid,
  p_limit integer default 50
)
returns table(
  user_id uuid,
  username text,
  display_name text,
  total_xp bigint,
  games_xp bigint,
  programming_xp bigint,
  completed_activities bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_game_key text;
  v_visibility text;
begin
  if v_uid is null then raise exception 'Bejelentkezés szükséges.' using errcode = '28000'; end if;
  select c.game_key,c.visibility into v_game_key,v_visibility
  from public.seakr_communities c where c.id=p_community_id;
  if not found then raise exception 'A közösség nem található.' using errcode = 'P0002'; end if;
  if v_visibility <> 'public' and not exists (
    select 1 from public.seakr_community_members m
    where m.community_id=p_community_id and m.user_id=v_uid
  ) then raise exception 'Ehhez a privát közösséghez nincs hozzáférésed.' using errcode = '42501'; end if;

  return query
  select p.id,p.username,p.display_name,
    coalesce(sum(e.points),0)::bigint,
    coalesce(sum(e.points) filter (where e.category='games'),0)::bigint,
    coalesce(sum(e.points) filter (where e.category='programming'),0)::bigint,
    count(e.id)::bigint
  from public.seakr_community_members m
  join public.seakr_profiles p on p.id=m.user_id
  left join public.seakr_xp_events e
    on e.user_id=m.user_id
   and e.created_at >= m.joined_at
   and (v_game_key is null or (e.category='games' and e.activity_key=v_game_key))
  where m.community_id=p_community_id
  group by p.id,p.username,p.display_name
  order by coalesce(sum(e.points),0) desc,count(e.id) desc,p.username asc
  limit greatest(1,least(coalesce(p_limit,50),100));
end;
$$;

create or replace function public.seakr_get_community_rankings(p_game_key text default null)
returns table(
  community_id uuid,
  slug text,
  name text,
  description text,
  game_key text,
  visibility text,
  member_count bigint,
  total_xp bigint,
  active_members bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Bejelentkezés szükséges.' using errcode = '28000'; end if;
  if p_game_key is not null and p_game_key not in (
    'block','mahjong','wordle','wow','2048','snake','mines','memory','tictactoe',
    'simon','lights','hangman','connect','rps','reaction','math','color','breakout','whack','guess'
  ) then raise exception 'Ismeretlen játék.' using errcode = '22023'; end if;

  return query
  select c.id,c.slug,c.name,c.description,c.game_key,c.visibility,
    count(distinct m.user_id)::bigint,
    coalesce(sum(x.user_xp),0)::bigint,
    count(distinct m.user_id) filter (where coalesce(x.user_xp,0)>0)::bigint
  from public.seakr_communities c
  left join public.seakr_community_members m on m.community_id=c.id
  left join lateral (
    select sum(e.points)::bigint as user_xp
    from public.seakr_xp_events e
    where e.user_id=m.user_id
      and e.created_at >= m.joined_at
      and (c.game_key is null or (e.category='games' and e.activity_key=c.game_key))
  ) x on true
  where (c.visibility='public' or exists (
      select 1 from public.seakr_community_members mine
      where mine.community_id=c.id and mine.user_id=v_uid
    ))
    and (p_game_key is null or c.game_key=p_game_key)
  group by c.id,c.slug,c.name,c.description,c.game_key,c.visibility
  order by coalesce(sum(x.user_xp),0) desc,count(distinct m.user_id) desc,c.name asc
  limit 100;
end;
$$;

revoke all on function public.seakr_get_community_leaderboard(uuid,integer) from public,anon;
revoke all on function public.seakr_get_community_rankings(text) from public,anon;
grant execute on function public.seakr_get_community_leaderboard(uuid,integer) to authenticated;
grant execute on function public.seakr_get_community_rankings(text) to authenticated;
