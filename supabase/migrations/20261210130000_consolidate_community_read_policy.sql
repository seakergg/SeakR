drop policy if exists "Invitees can view invited private communities" on public.seakr_communities;
drop policy if exists "Read visible SeakR communities" on public.seakr_communities;
create policy "Read visible SeakR communities"
on public.seakr_communities
for select to authenticated
using (
  visibility = 'public'
  or owner_id = (select auth.uid())
  or seakr_private.is_community_member(id)
  or exists (
    select 1
    from public.seakr_community_invites i
    where i.community_id = seakr_communities.id
      and i.invited_user_id = (select auth.uid())
      and i.status = 'pending'
  )
);
