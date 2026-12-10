-- Link completed Seakk multiplayer games to each player's SeakR gaming history.
alter table public.seakr_chess_results
  add column if not exists game_id uuid references public.seakr_chess_games(id) on delete set null;
create unique index if not exists seakr_chess_results_game_user_uidx
  on public.seakr_chess_results(game_id,user_id) where game_id is not null;

create or replace function seakr_private.record_finished_seakk_game()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_white_name text;
  v_black_name text;
begin
  if new.status <> 'finished' or old.status = 'finished' or new.result not in ('white','black','draw') then
    return new;
  end if;

  select coalesce(nullif(p.display_name,''),nullif(p.username,''),'SeakR-játékos')
    into v_white_name from public.seakr_profiles p where p.id=new.white_id;
  select coalesce(nullif(p.display_name,''),nullif(p.username,''),'SeakR-játékos')
    into v_black_name from public.seakr_profiles p where p.id=new.black_id;

  insert into public.seakr_chess_results(user_id,opponent_name,result,time_control,pgn,played_at,game_id)
  values
    (new.white_id,v_black_name,case when new.result='white' then 'win' when new.result='draw' then 'draw' else 'loss' end,'SeakR multiplayer',null,coalesce(new.finished_at,now()),new.id),
    (new.black_id,v_white_name,case when new.result='black' then 'win' when new.result='draw' then 'draw' else 'loss' end,'SeakR multiplayer',null,coalesce(new.finished_at,now()),new.id)
  on conflict (game_id,user_id) where game_id is not null do nothing;

  return new;
end;
$$;

revoke all on function seakr_private.record_finished_seakk_game() from public,anon,authenticated;
drop trigger if exists seakr_record_finished_game on public.seakr_chess_games;
create trigger seakr_record_finished_game
after update of status on public.seakr_chess_games
for each row execute function seakr_private.record_finished_seakk_game();
