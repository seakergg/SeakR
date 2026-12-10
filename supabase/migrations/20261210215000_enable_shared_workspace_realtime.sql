do $$
begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='seakr_shared_workspace_items') then
  alter publication supabase_realtime add table public.seakr_shared_workspace_items;
 end if;
end $$;
