alter table public.seakr_notifications
  add column if not exists community_id uuid references public.seakr_communities(id) on delete cascade;

alter table public.seakr_notifications
  drop constraint if exists seakr_notifications_kind_check;

alter table public.seakr_notifications
  add constraint seakr_notifications_kind_check
  check (kind = any (array[
    'follow','reaction','comment',
    'community_invite','community_invite_accepted','community_invite_declined',
    'community_role'
  ]::text[]));

create index if not exists seakr_notifications_community_id_idx
  on public.seakr_notifications(community_id, created_at desc)
  where community_id is not null;

create or replace function seakr_private.notify_community_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recipient uuid;
  v_actor uuid;
  v_kind text;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending' or new.invited_by = new.invited_user_id then
      return new;
    end if;
    v_recipient := new.invited_user_id;
    v_actor := new.invited_by;
    v_kind := 'community_invite';
  else
    if old.status is not distinct from new.status then
      return new;
    end if;
    if new.status not in ('accepted','declined') then
      return new;
    end if;
    v_recipient := new.invited_by;
    v_actor := new.invited_user_id;
    v_kind := case when new.status='accepted'
      then 'community_invite_accepted'
      else 'community_invite_declined'
    end;
  end if;

  if v_recipient is not null and v_actor is not null and v_recipient <> v_actor then
    insert into public.seakr_notifications(recipient_id,actor_id,kind,community_id)
    values(v_recipient,v_actor,v_kind,new.community_id);
  end if;
  return new;
end;
$$;

revoke all on function seakr_private.notify_community_invitation() from public,anon,authenticated;

drop trigger if exists seakr_notify_community_invite_created on public.seakr_community_invites;
create trigger seakr_notify_community_invite_created
after insert on public.seakr_community_invites
for each row execute function seakr_private.notify_community_invitation();

drop trigger if exists seakr_notify_community_invite_response on public.seakr_community_invites;
create trigger seakr_notify_community_invite_response
after update of status on public.seakr_community_invites
for each row
when (old.status is distinct from new.status)
execute function seakr_private.notify_community_invitation();

create or replace function seakr_private.notify_community_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
begin
  v_actor := auth.uid();
  if new.role is distinct from old.role
     and new.user_id is not null
     and v_actor is not null
     and new.user_id <> v_actor then
    insert into public.seakr_notifications(recipient_id,actor_id,kind,community_id)
    values(new.user_id,v_actor,'community_role',new.community_id);
  end if;
  return new;
end;
$$;

revoke all on function seakr_private.notify_community_role_change() from public,anon,authenticated;

drop trigger if exists seakr_notify_community_role_change on public.seakr_community_members;
create trigger seakr_notify_community_role_change
after update of role on public.seakr_community_members
for each row
when (old.role is distinct from new.role)
execute function seakr_private.notify_community_role_change();

alter publication supabase_realtime add table public.seakr_notifications;
