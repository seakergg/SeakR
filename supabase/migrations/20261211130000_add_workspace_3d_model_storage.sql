insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('seakr-workspace-models', 'seakr-workspace-models', false, 104857600, array['model/gltf-binary','application/octet-stream'])
on conflict (id) do update
set public = false,
    file_size_limit = 104857600,
    allowed_mime_types = array['model/gltf-binary','application/octet-stream'];

create policy "Workspace members read 3D models"
on storage.objects for select to authenticated
using (
  bucket_id = 'seakr-workspace-models'
  and seakr_private.is_shared_workspace_member(((storage.foldername(name))[1])::uuid)
);

create policy "Workspace editors upload 3D models"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'seakr-workspace-models'
  and seakr_private.can_edit_shared_workspace(((storage.foldername(name))[1])::uuid)
);

create policy "Workspace editors delete 3D models"
on storage.objects for delete to authenticated
using (
  bucket_id = 'seakr-workspace-models'
  and seakr_private.can_edit_shared_workspace(((storage.foldername(name))[1])::uuid)
);
