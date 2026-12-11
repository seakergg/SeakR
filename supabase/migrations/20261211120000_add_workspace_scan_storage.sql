-- Private scan archives shared only with members of the selected SeakR Workspace.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('seakr-workspace-scans', 'seakr-workspace-scans', false, 47185920, array['application/zip'])
on conflict (id) do update set public=false, file_size_limit=47185920, allowed_mime_types=array['application/zip'];

create policy "Workspace members read scan archives"
on storage.objects for select to authenticated
using (
  bucket_id = 'seakr-workspace-scans'
  and seakr_private.is_shared_workspace_member(((storage.foldername(name))[1])::uuid)
);

create policy "Workspace editors upload scan archives"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'seakr-workspace-scans'
  and seakr_private.can_edit_shared_workspace(((storage.foldername(name))[1])::uuid)
);

create policy "Workspace editors delete scan archives"
on storage.objects for delete to authenticated
using (
  bucket_id = 'seakr-workspace-scans'
  and seakr_private.can_edit_shared_workspace(((storage.foldername(name))[1])::uuid)
);
