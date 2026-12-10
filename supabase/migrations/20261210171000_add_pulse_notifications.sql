alter table public.seakr_notifications add column if not exists pulse_event_id uuid references public.seakr_pulse_events(id) on delete set null;
alter table public.seakr_notifications drop constraint if exists seakr_notifications_kind_check;
alter table public.seakr_notifications add constraint seakr_notifications_kind_check check(kind = any(array['follow','reaction','comment','community_invite','community_invite_accepted','community_invite_declined','community_role','pulse_invite','pulse_response']));
create index if not exists seakr_notifications_pulse_event_idx on public.seakr_notifications(pulse_event_id) where pulse_event_id is not null;
create or replace function seakr_private.notify_pulse_invite() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.user_id <> new.invited_by then
  insert into public.seakr_notifications(recipient_id,actor_id,kind,pulse_event_id)
  values(new.user_id,new.invited_by,'pulse_invite',new.event_id);
 end if;
 return new;
end;$$;
create or replace function seakr_private.notify_pulse_response() returns trigger language plpgsql security definer set search_path='' as $$
declare v_owner uuid;
begin
 if new.response is distinct from old.response and new.response in ('accepted','declined') then
  select owner_id into v_owner from public.seakr_pulse_events where id=new.event_id;
  if v_owner is not null and v_owner <> new.user_id then
   insert into public.seakr_notifications(recipient_id,actor_id,kind,pulse_event_id)
   values(v_owner,new.user_id,'pulse_response',new.event_id);
  end if;
 end if;
 return new;
end;$$;
drop trigger if exists seakr_pulse_invite_notification on public.seakr_pulse_participants;
create trigger seakr_pulse_invite_notification after insert on public.seakr_pulse_participants for each row execute function seakr_private.notify_pulse_invite();
drop trigger if exists seakr_pulse_response_notification on public.seakr_pulse_participants;
create trigger seakr_pulse_response_notification after update of response on public.seakr_pulse_participants for each row execute function seakr_private.notify_pulse_response();
revoke all on function seakr_private.notify_pulse_invite() from public,anon,authenticated;
revoke all on function seakr_private.notify_pulse_response() from public,anon,authenticated;
