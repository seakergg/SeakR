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

  v_white_name := coalesce(v_white_name,'SeakR-játékos');
  v_black_name := coalesce(v_black_name,'SeakR-játékos');

  insert into public.seakr_chess_results(user_id,opponent_name,result,time_control,pgn,played_at,game_id)
  values
    (new.white_id,v_black_name,case when new.result='white' then 'win' when new.result='draw' then 'draw' else 'loss' end,'SeakR multiplayer',null,coalesce(new.finished_at,now()),new.id),
    (new.black_id,v_white_name,case when new.result='black' then 'win' when new.result='draw' then 'draw' else 'loss' end,'SeakR multiplayer',null,coalesce(new.finished_at,now()),new.id)
  on conflict (game_id,user_id) where game_id is not null do nothing;

  return new;
end;
$$;
revoke all on function seakr_private.record_finished_seakk_game() from public,anon,authenticated;