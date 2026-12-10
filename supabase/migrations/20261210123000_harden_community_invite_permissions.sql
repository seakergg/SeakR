-- Invitees may see the private community details while their invitation is pending.
drop policy if exists "Invitees can view invited private communities" on public.seakr_communities;
create policy "Invitees can view invited private communities"
on public.seakr_communities
for select to authenticated
using (
  exists (
    select 1
    from public.seakr_community_invites i
    where i.community_id = seakr_communities.id
      and i.invited_user_id = (select auth.uid())
      and i.status = 'pending'
  )
);

-- A recipient may change only the invitation status, never its owner, target,
-- community, timestamps, or identity.
revoke update on table public.seakr_community_invites from authenticated;
grant update (status) on table public.seakr_community_invites to authenticated;

-- Invite creators supply only the three required identity fields. The database
-- supplies the invitation ID, status, and timestamps.
revoke insert on table public.seakr_community_invites from authenticated;
grant insert (community_id, invited_user_id, invited_by)
on table public.seakr_community_invites to authenticated;
