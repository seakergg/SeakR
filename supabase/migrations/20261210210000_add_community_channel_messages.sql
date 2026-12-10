-- Community channel messages with member-aware row security and realtime delivery.
create table if not exists public.seakr_community_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.seakr_community_channels(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists seakr_community_messages_channel_created_idx on public.seakr_community_messages(channel_id,created_at desc);
create index if not exists seakr_community_messages_author_idx on public.seakr_community_messages(author_id);
alter table public.seakr_community_messages enable row level security;
grant select,insert,update,delete on public.seakr_community_messages to authenticated;
create policy "Read accessible community channel messages" on public.seakr_community_messages for select to authenticated using (
 exists (select 1 from public.seakr_community_channels ch join public.seakr_communities c on c.id=ch.community_id where ch.id=channel_id and (c.visibility='public' or seakr_private.is_community_member(c.id)))
);
create policy "Members send community channel messages" on public.seakr_community_messages for insert to authenticated with check (
 author_id=(select auth.uid()) and exists(select 1 from public.seakr_community_channels ch where ch.id=channel_id and seakr_private.is_community_member(ch.community_id))
);
create policy "Authors edit own community channel messages" on public.seakr_community_messages for update to authenticated using (author_id=(select auth.uid())) with check (
 author_id=(select auth.uid()) and exists(select 1 from public.seakr_community_channels ch where ch.id=channel_id and seakr_private.is_community_member(ch.community_id))
);
create policy "Authors or moderators delete community channel messages" on public.seakr_community_messages for delete to authenticated using (
 author_id=(select auth.uid()) or exists(select 1 from public.seakr_community_channels ch where ch.id=channel_id and seakr_private.has_community_role(ch.community_id,array['owner','admin','moderator']::text[]))
);
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='seakr_community_messages') then
  alter publication supabase_realtime add table public.seakr_community_messages;
 end if;
end $$;
