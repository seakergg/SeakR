create table if not exists public.seakr_workspace_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  language text not null default 'javascript' check (language in ('javascript','python')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.seakr_workspace_project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.seakr_workspace_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  path text not null check (char_length(path) between 1 and 180),
  content text not null default '' check (char_length(content) <= 100000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, path)
);

create index if not exists seakr_workspace_projects_owner_updated_idx
  on public.seakr_workspace_projects(owner_id, updated_at desc);
create index if not exists seakr_workspace_project_files_project_idx
  on public.seakr_workspace_project_files(project_id, path);
create index if not exists seakr_workspace_project_files_owner_idx
  on public.seakr_workspace_project_files(owner_id);

alter table public.seakr_workspace_projects enable row level security;
alter table public.seakr_workspace_project_files enable row level security;

drop policy if exists "Users manage own workspace code projects" on public.seakr_workspace_projects;
create policy "Users manage own workspace code projects"
on public.seakr_workspace_projects
for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "Users manage own workspace project files" on public.seakr_workspace_project_files;
create policy "Users manage own workspace project files"
on public.seakr_workspace_project_files
for all to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.seakr_workspace_projects p
    where p.id = project_id and p.owner_id = (select auth.uid())
  )
)
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.seakr_workspace_projects p
    where p.id = project_id and p.owner_id = (select auth.uid())
  )
);

grant select, insert, update, delete on public.seakr_workspace_projects to authenticated;
grant select, insert, update, delete on public.seakr_workspace_project_files to authenticated;