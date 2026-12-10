create or replace function seakr_private.set_community_member_role(
  p_community_id uuid,
  p_user_id uuid,
  p_role text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_role text;
  v_target_role text;
begin
  if auth.uid() is null then
    raise exception 'Bejelentkezés szükséges.';
  end if;
  if p_role not in ('member','moderator','admin') then
    raise exception 'Érvénytelen szerepkör.';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'A saját szerepkörödet nem módosíthatod.';
  end if;

  select m.role into v_actor_role
  from public.seakr_community_members m
  where m.community_id=p_community_id and m.user_id=auth.uid();

  if v_actor_role not in ('owner','admin') then
    raise exception 'Nincs jogosultságod a tagsági szerepkörök kezeléséhez.';
  end if;

  select m.role into v_target_role
  from public.seakr_community_members m
  where m.community_id=p_community_id and m.user_id=p_user_id;

  if v_target_role is null then
    raise exception 'A felhasználó nem tagja ennek a közösségnek.';
  end if;
  if v_target_role='owner' then
    raise exception 'A közösség tulajdonosának szerepköre nem módosítható.';
  end if;
  if v_actor_role='admin' and (v_target_role='admin' or p_role='admin') then
    raise exception 'Admin szerepkört csak a tulajdonos kezelhet.';
  end if;

  update public.seakr_community_members
     set role=p_role
   where community_id=p_community_id and user_id=p_user_id;
  return found;
end;
$$;
revoke all on function seakr_private.set_community_member_role(uuid,uuid,text) from public,anon,authenticated;
grant execute on function seakr_private.set_community_member_role(uuid,uuid,text) to authenticated;
grant usage on schema seakr_private to authenticated;

create or replace function public.seakr_manage_community_member(
  p_community_id uuid,
  p_user_id uuid,
  p_role text
)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select seakr_private.set_community_member_role(p_community_id,p_user_id,p_role);
$$;
revoke all on function public.seakr_manage_community_member(uuid,uuid,text) from public,anon;
grant execute on function public.seakr_manage_community_member(uuid,uuid,text) to authenticated;

drop policy if exists "Leave or moderate community memberships" on public.seakr_community_members;
create policy "Leave or moderate community memberships"
on public.seakr_community_members
for delete to authenticated
using (
  (user_id=(select auth.uid()) and role<>'owner')
  or (
    role<>'owner'
    and (
      seakr_private.has_community_role(community_id,array['owner']::text[])
      or (
        role<>'admin'
        and seakr_private.has_community_role(community_id,array['admin']::text[])
      )
    )
  )
);
revoke update on table public.seakr_community_members from authenticated;
