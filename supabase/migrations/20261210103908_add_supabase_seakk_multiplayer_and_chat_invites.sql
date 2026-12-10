-- Supabase-backed Seakk multiplayer and SeakR Chat invitations.
create table if not exists public.seakr_chess_invites (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  variant text not null default 'standard' check (variant in ('standard')),
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','expired')),
  game_id uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  responded_at timestamptz,
  constraint seakr_chess_invite_no_self check (sender_id <> recipient_id)
);
create index if not exists seakr_chess_invites_recipient_idx on public.seakr_chess_invites(recipient_id,status,created_at desc);
create index if not exists seakr_chess_invites_sender_idx on public.seakr_chess_invites(sender_id,status,created_at desc);

create table if not exists public.seakr_chess_games (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid unique references public.seakr_chess_invites(id) on delete set null,
  white_id uuid not null references auth.users(id) on delete cascade,
  black_id uuid not null references auth.users(id) on delete cascade,
  host_id uuid not null references auth.users(id) on delete cascade,
  variant text not null default 'standard' check (variant in ('standard')),
  status text not null default 'waiting' check (status in ('waiting','active','finished','abandoned')),
  ply integer not null default 0 check (ply >= 0),
  moves text[] not null default '{}',
  last_move_by uuid references auth.users(id) on delete set null,
  result text check (result in ('white','black','draw','aborted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  constraint seakr_chess_game_distinct_players check (white_id <> black_id),
  constraint seakr_chess_ply_matches_moves check (ply = cardinality(moves))
);
alter table public.seakr_chess_invites drop constraint if exists seakr_chess_invites_game_id_fkey;
alter table public.seakr_chess_invites add constraint seakr_chess_invites_game_id_fkey foreign key (game_id) references public.seakr_chess_games(id) on delete set null;

alter table public.seakr_chess_invites enable row level security;
alter table public.seakr_chess_games enable row level security;
drop policy if exists "Players can read their own chess invitations" on public.seakr_chess_invites;
create policy "Players can read their own chess invitations" on public.seakr_chess_invites for select to authenticated using ((select auth.uid()) in (sender_id,recipient_id));
drop policy if exists "Players can read their own chess games" on public.seakr_chess_games;
create policy "Players can read their own chess games" on public.seakr_chess_games for select to authenticated using ((select auth.uid()) in (white_id,black_id));
grant select on public.seakr_chess_invites,public.seakr_chess_games to authenticated;
revoke insert,update,delete on public.seakr_chess_invites,public.seakr_chess_games from anon,authenticated;

create or replace function public.seakr_create_chess_invite(p_recipient_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Bejelentkezés szükséges.'; end if;
  if p_recipient_id is null or p_recipient_id = auth.uid() then raise exception 'Érvénytelen játékos.'; end if;
  if not exists(select 1 from public.seakr_profiles where id=p_recipient_id) then raise exception 'A játékos SeakR-profilja nem található.'; end if;
  if exists(select 1 from public.seakr_chess_invites where sender_id=auth.uid() and recipient_id=p_recipient_id and status='pending' and expires_at>now()) then raise exception 'Már küldtél függőben lévő meghívót ennek a játékosnak.'; end if;
  insert into public.seakr_chess_invites(sender_id,recipient_id) values(auth.uid(),p_recipient_id) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.seakr_accept_chess_invite(p_invite_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_inv public.seakr_chess_invites%rowtype; v_game uuid;
begin
  if auth.uid() is null then raise exception 'Bejelentkezés szükséges.'; end if;
  select * into v_inv from public.seakr_chess_invites where id=p_invite_id for update;
  if not found or v_inv.recipient_id<>auth.uid() then raise exception 'A meghívó nem található vagy nem neked szól.'; end if;
  if v_inv.status<>'pending' or v_inv.expires_at<=now() then raise exception 'A meghívó már nem érvényes.'; end if;
  insert into public.seakr_chess_games(invite_id,white_id,black_id,host_id,variant,status) values(v_inv.id,v_inv.sender_id,v_inv.recipient_id,v_inv.sender_id,v_inv.variant,'waiting') returning id into v_game;
  update public.seakr_chess_invites set status='accepted',game_id=v_game,responded_at=now() where id=v_inv.id;
  return v_game;
end;
$$;

create or replace function public.seakr_decline_chess_invite(p_invite_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Bejelentkezés szükséges.'; end if;
  update public.seakr_chess_invites set status='declined',responded_at=now() where id=p_invite_id and recipient_id=auth.uid() and status='pending' and expires_at>now();
  return found;
end;
$$;

create or replace function public.seakr_start_chess_game(p_game_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Bejelentkezés szükséges.'; end if;
  update public.seakr_chess_games set status='active',started_at=coalesce(started_at,now()),updated_at=now() where id=p_game_id and host_id=auth.uid() and status='waiting';
  return found;
end;
$$;

create or replace function public.seakr_submit_chess_move(p_game_id uuid,p_expected_ply integer,p_move_uci text)
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_game public.seakr_chess_games%rowtype; v_side uuid;
begin
  if auth.uid() is null then raise exception 'Bejelentkezés szükséges.'; end if;
  if p_move_uci is null or p_move_uci !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then raise exception 'Érvénytelen lépésformátum.'; end if;
  select * into v_game from public.seakr_chess_games where id=p_game_id for update;
  if not found or v_game.status<>'active' then raise exception 'A játszma nem aktív.'; end if;
  if auth.uid() not in (v_game.white_id,v_game.black_id) then raise exception 'Nem vagy résztvevője ennek a játszmának.'; end if;
  if v_game.ply<>p_expected_ply then raise exception 'A játszma közben változott. Frissítsd az állást.'; end if;
  v_side:=case when v_game.ply % 2=0 then v_game.white_id else v_game.black_id end;
  if auth.uid()<>v_side then raise exception 'Most nem te következel.'; end if;
  update public.seakr_chess_games set moves=array_append(moves,p_move_uci),ply=ply+1,last_move_by=auth.uid(),updated_at=now() where id=p_game_id;
  return v_game.ply+1;
end;
$$;

create or replace function public.seakr_finish_chess_game(p_game_id uuid,p_result text)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Bejelentkezés szükséges.'; end if;
  if p_result not in ('white','black','draw','aborted') then raise exception 'Érvénytelen eredmény.'; end if;
  update public.seakr_chess_games set status=case when p_result='aborted' then 'abandoned' else 'finished' end,result=p_result,finished_at=now(),updated_at=now()
   where id=p_game_id and status='active' and auth.uid() in (white_id,black_id);
  return found;
end;
$$;

revoke all on function public.seakr_create_chess_invite(uuid) from public,anon;
revoke all on function public.seakr_accept_chess_invite(uuid) from public,anon;
revoke all on function public.seakr_decline_chess_invite(uuid) from public,anon;
revoke all on function public.seakr_start_chess_game(uuid) from public,anon;
revoke all on function public.seakr_submit_chess_move(uuid,integer,text) from public,anon;
revoke all on function public.seakr_finish_chess_game(uuid,text) from public,anon;
grant execute on function public.seakr_create_chess_invite(uuid) to authenticated;
grant execute on function public.seakr_accept_chess_invite(uuid) to authenticated;
grant execute on function public.seakr_decline_chess_invite(uuid) to authenticated;
grant execute on function public.seakr_start_chess_game(uuid) to authenticated;
grant execute on function public.seakr_submit_chess_move(uuid,integer,text) to authenticated;
grant execute on function public.seakr_finish_chess_game(uuid,text) to authenticated;

drop policy if exists "Seakk participants can receive private game broadcasts" on realtime.messages;
create policy "Seakk participants can receive private game broadcasts" on realtime.messages for select to authenticated
using (extension in ('broadcast','presence') and exists (select 1 from public.seakr_chess_games g where (select realtime.topic())='seakk:game:'||g.id::text and (select auth.uid()) in (g.white_id,g.black_id)));
drop policy if exists "Seakk participants can send private game broadcasts" on realtime.messages;
create policy "Seakk participants can send private game broadcasts" on realtime.messages for insert to authenticated
with check (extension in ('broadcast','presence') and exists (select 1 from public.seakr_chess_games g where (select realtime.topic())='seakk:game:'||g.id::text and (select auth.uid()) in (g.white_id,g.black_id)));

alter table public.seakr_messages drop constraint if exists seakr_messages_message_type_check;
alter table public.seakr_messages add constraint seakr_messages_message_type_check check (message_type in ('text','recipe','chess','chess_invite'));
grant select,insert,delete on public.seakr_messages to authenticated;

do $$
begin
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='seakr_chess_invites') then alter publication supabase_realtime add table public.seakr_chess_invites; end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='seakr_chess_games') then alter publication supabase_realtime add table public.seakr_chess_games; end if;
end $$;
