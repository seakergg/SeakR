-- Cover the remaining shared-workspace foreign keys flagged by the performance advisor.
create index if not exists seakr_shared_workspace_items_author_id_idx
  on public.seakr_shared_workspace_items(author_id);
create index if not exists seakr_shared_workspaces_owner_id_idx
  on public.seakr_shared_workspaces(owner_id);
