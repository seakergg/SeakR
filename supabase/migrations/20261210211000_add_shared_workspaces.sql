create table if not exists public.seakr_shared_workspaces (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 2 and 100),
 description text not null default '' check(char_length(description)<=500),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.seakr_shared_workspace_members (
 workspace_id uuid not null references public.seakr_shared_workspaces(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'editor' check(role in ('owner','editor','viewer')),
 joined_at timestamptz not null default now(),
 primary key(workspace_id,user_id)
);
create table if not exists public.seakr_shared_workspace_items (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.seakr_shared_workspaces(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 kind text not null default 'note' check(kind in ('note','document','task')),
 title text not null check(char_length(btrim(title)) between 1 and 180),
 content text not null default '' check(char_length(content)<=30000),
 is_completed boolean not null default false,
 due_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists seakr_shared_workspace_members_user_idx on public.seakr_shared_workspace_members(user_id);
create index if not exists seakr_shared_workspace_items_workspace_updated_idx on public.seakr_shared_workspace_items(workspace_id,updated_at desc);
create or replace function seakr_private.is_shared_workspace_member(p_workspace_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.seakr_shared_workspace_members m where m.workspace_id=p_workspace_id and m.user_id=(select auth.uid())); $$;
create or replace function seakr_private.can_edit_shared_workspace(p_workspace_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.seakr_shared_workspace_members m where m.workspace_id=p_workspace_id and m.user_id=(select auth.uid()) and m.role in ('owner','editor')); $$;
alter table public.seakr_shared_workspaces enable row level security;
alter table public.seakr_shared_workspace_members enable row level security;
alter table public.seakr_shared_workspace_items enable row level security;
grant select,insert,update,delete on public.seakr_shared_workspaces to authenticated;
grant select,insert,update,delete on public.seakr_shared_workspace_members to authenticated;
grant select,insert,update,delete on public.seakr_shared_workspace_items to authenticated;
create policy "Members read shared workspaces" on public.seakr_shared_workspaces for select to authenticated using(seakr_private.is_shared_workspace_member(id));
create policy "Users create shared workspaces" on public.seakr_shared_workspaces for insert to authenticated with check(owner_id=(select auth.uid()));
create policy "Owners update shared workspaces" on public.seakr_shared_workspaces for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy "Owners delete shared workspaces" on public.seakr_shared_workspaces for delete to authenticated using(owner_id=(select auth.uid()));
create policy "Members read shared workspace memberships" on public.seakr_shared_workspace_members for select to authenticated using(seakr_private.is_shared_workspace_member(workspace_id));
create policy "Owners add shared workspace members" on public.seakr_shared_workspace_members for insert to authenticated with check(exists(select 1 from public.seakr_shared_workspaces w where w.id=workspace_id and w.owner_id=(select auth.uid())) and role in ('owner','editor','viewer'));
create policy "Owners update shared workspace members" on public.seakr_shared_workspace_members for update to authenticated using(exists(select 1 from public.seakr_shared_workspaces w where w.id=workspace_id and w.owner_id=(select auth.uid()))) with check(exists(select 1 from public.seakr_shared_workspaces w where w.id=workspace_id and w.owner_id=(select auth.uid())) and role in ('editor','viewer'));
create policy "Owners remove shared workspace members" on public.seakr_shared_workspace_members for delete to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.seakr_shared_workspaces w where w.id=workspace_id and w.owner_id=(select auth.uid())));
create policy "Members read shared workspace items" on public.seakr_shared_workspace_items for select to authenticated using(seakr_private.is_shared_workspace_member(workspace_id));
create policy "Editors create shared workspace items" on public.seakr_shared_workspace_items for insert to authenticated with check(author_id=(select auth.uid()) and seakr_private.can_edit_shared_workspace(workspace_id));
create policy "Editors update shared workspace items" on public.seakr_shared_workspace_items for update to authenticated using(seakr_private.can_edit_shared_workspace(workspace_id)) with check(seakr_private.can_edit_shared_workspace(workspace_id));
create policy "Editors delete shared workspace items" on public.seakr_shared_workspace_items for delete to authenticated using(seakr_private.can_edit_shared_workspace(workspace_id));
