drop policy if exists "Editors update shared workspace items" on public.seakr_shared_workspace_items;
create policy "Editors update shared workspace items"
on public.seakr_shared_workspace_items
for update to authenticated
using (seakr_private.can_edit_shared_workspace(workspace_id))
with check (
  seakr_private.can_edit_shared_workspace(workspace_id)
  and author_id is not null
);