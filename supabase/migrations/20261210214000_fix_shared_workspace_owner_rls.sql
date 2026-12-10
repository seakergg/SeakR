create or replace function seakr_private.is_shared_workspace_owner(p_workspace_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.seakr_shared_workspaces w where w.id=p_workspace_id and w.owner_id=(select auth.uid())); $$;
revoke all on function seakr_private.is_shared_workspace_owner(uuid) from public;
grant execute on function seakr_private.is_shared_workspace_owner(uuid) to authenticated;
grant execute on function seakr_private.is_shared_workspace_member(uuid) to authenticated;
grant execute on function seakr_private.can_edit_shared_workspace(uuid) to authenticated;
drop policy if exists "Members read shared workspaces" on public.seakr_shared_workspaces;
create policy "Members read shared workspaces" on public.seakr_shared_workspaces for select to authenticated using(owner_id=(select auth.uid()) or seakr_private.is_shared_workspace_member(id));
drop policy if exists "Owners add shared workspace members" on public.seakr_shared_workspace_members;
create policy "Owners add shared workspace members" on public.seakr_shared_workspace_members for insert to authenticated with check(seakr_private.is_shared_workspace_owner(workspace_id) and role in ('owner','editor','viewer'));
drop policy if exists "Owners update shared workspace members" on public.seakr_shared_workspace_members;
create policy "Owners update shared workspace members" on public.seakr_shared_workspace_members for update to authenticated using(seakr_private.is_shared_workspace_owner(workspace_id)) with check(seakr_private.is_shared_workspace_owner(workspace_id) and role in ('editor','viewer'));
drop policy if exists "Owners remove shared workspace members" on public.seakr_shared_workspace_members;
create policy "Owners remove shared workspace members" on public.seakr_shared_workspace_members for delete to authenticated using(user_id=(select auth.uid()) or seakr_private.is_shared_workspace_owner(workspace_id));
