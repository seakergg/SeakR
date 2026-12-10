create table if not exists public.seakr_community_invites (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.seakr_communities(id) on delete cascade,
  invited_user_id uuid not null references auth.users(id) on delete cascade,
  invited_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','revoked')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint seakr_community_invites_not_self check (invited_user_id <> invited_by)
);
create unique index if not exists seakr_community_invites_pending_uidx
  on public.seakr_community_invites(community_id,invited_user_id) where status='pending';
create index if not exists seakr_community_invites_inbox_idx
  on public.seakr_community_invites(invited_user_id,status,created_at desc);
alter table public.seakr_community_invites enable row level security;
grant select,insert,update on public.seakr_community_invites to authenticated;

drop policy if exists "Read own community invitations" on public.seakr_community_invites;
create policy "Read own community invitations" on public.seakr_community_invites
for select to authenticated
using (
  invited_user_id=(select auth.uid())
  or invited_by=(select auth.uid())
  or seakr_private.has_community_role(community_id,array['owner','admin','moderator']::text[])
);
drop policy if exists "Community managers invite members" on public.seakr_community_invites;
create policy "Community managers invite members" on public.seakr_community_invites
for insert to authenticated
with check (
  invited_by=(select auth.uid())
  and invited_user_id<>(select auth.uid())
  and status='pending'
  and seakr_private.has_community_role(community_id,array['owner','admin','moderator']::text[])
);
drop policy if exists "Invitees respond to invitations" on public.seakr_community_invites;
create policy "Invitees respond to invitations" on public.seakr_community_invites
for update to authenticated
using (invited_user_id=(select auth.uid()) and status='pending')
with check (invited_user_id=(select auth.uid()) and status in ('accepted','declined') and invited_by is not null);

create or replace function seakr_private.accept_community_invitation()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if old.status='pending' and new.status='accepted' then
    insert into public.seakr_community_members(community_id,user_id,role)
    values(new.community_id,new.invited_user_id,'member')
    on conflict (community_id,user_id) do nothing;
    new.responded_at:=now();
  elsif old.status='pending' and new.status='declined' then
    new.responded_at:=now();
  end if;
  return new;
end;
$$;
revoke all on function seakr_private.accept_community_invitation() from public,anon,authenticated;
drop trigger if exists seakr_accept_community_invitation on public.seakr_community_invites;
create trigger seakr_accept_community_invitation
before update of status on public.seakr_community_invites
for each row execute function seakr_private.accept_community_invitation();
