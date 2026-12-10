CREATE SCHEMA IF NOT EXISTS seakr_private;
REVOKE ALL ON SCHEMA seakr_private FROM PUBLIC,anon;
GRANT USAGE ON SCHEMA seakr_private TO authenticated;

CREATE OR REPLACE FUNCTION seakr_private.is_community_member(p_community_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM public.seakr_community_members m WHERE m.community_id=p_community_id AND m.user_id=(select auth.uid())) $$;
CREATE OR REPLACE FUNCTION seakr_private.has_community_role(p_community_id uuid,p_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM public.seakr_community_members m WHERE m.community_id=p_community_id AND m.user_id=(select auth.uid()) AND m.role=ANY(p_roles)) $$;
REVOKE ALL ON FUNCTION seakr_private.is_community_member(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION seakr_private.has_community_role(uuid,text[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION seakr_private.is_community_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION seakr_private.has_community_role(uuid,text[]) TO authenticated;

DROP POLICY IF EXISTS "Read visible SeakR communities" ON public.seakr_communities;
CREATE POLICY "Read visible SeakR communities" ON public.seakr_communities FOR SELECT TO authenticated USING (visibility='public' OR owner_id=(select auth.uid()) OR seakr_private.is_community_member(id));
DROP POLICY IF EXISTS "Create own SeakR communities" ON public.seakr_communities;
CREATE POLICY "Create own SeakR communities" ON public.seakr_communities FOR INSERT TO authenticated WITH CHECK (owner_id=(select auth.uid()));
DROP POLICY IF EXISTS "Owners update SeakR communities" ON public.seakr_communities;
CREATE POLICY "Owners update SeakR communities" ON public.seakr_communities FOR UPDATE TO authenticated USING (owner_id=(select auth.uid())) WITH CHECK (owner_id=(select auth.uid()));
DROP POLICY IF EXISTS "Owners delete SeakR communities" ON public.seakr_communities;
CREATE POLICY "Owners delete SeakR communities" ON public.seakr_communities FOR DELETE TO authenticated USING (owner_id=(select auth.uid()));

DROP POLICY IF EXISTS "Read community memberships" ON public.seakr_community_members;
CREATE POLICY "Read community memberships" ON public.seakr_community_members FOR SELECT TO authenticated USING (user_id=(select auth.uid()) OR seakr_private.is_community_member(community_id) OR EXISTS(SELECT 1 FROM public.seakr_communities c WHERE c.id=community_id AND c.visibility='public'));
DROP POLICY IF EXISTS "Join public SeakR communities" ON public.seakr_community_members;
CREATE POLICY "Join public SeakR communities" ON public.seakr_community_members FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()) AND role='member' AND EXISTS(SELECT 1 FROM public.seakr_communities c WHERE c.id=community_id AND c.visibility='public'));
DROP POLICY IF EXISTS "Leave or moderate community memberships" ON public.seakr_community_members;
CREATE POLICY "Leave or moderate community memberships" ON public.seakr_community_members FOR DELETE TO authenticated USING ((user_id=(select auth.uid()) AND role<>'owner') OR seakr_private.has_community_role(community_id,ARRAY['owner','admin']));

DROP POLICY IF EXISTS "Read accessible community channels" ON public.seakr_community_channels;
CREATE POLICY "Read accessible community channels" ON public.seakr_community_channels FOR SELECT TO authenticated USING (seakr_private.is_community_member(community_id) OR EXISTS(SELECT 1 FROM public.seakr_communities c WHERE c.id=community_id AND c.visibility='public'));
DROP POLICY IF EXISTS "Manage community channels" ON public.seakr_community_channels;
CREATE POLICY "Create community channels" ON public.seakr_community_channels FOR INSERT TO authenticated WITH CHECK (seakr_private.has_community_role(community_id,ARRAY['owner','admin','moderator']));
CREATE POLICY "Update community channels" ON public.seakr_community_channels FOR UPDATE TO authenticated USING (seakr_private.has_community_role(community_id,ARRAY['owner','admin','moderator'])) WITH CHECK (seakr_private.has_community_role(community_id,ARRAY['owner','admin','moderator']));
CREATE POLICY "Delete community channels" ON public.seakr_community_channels FOR DELETE TO authenticated USING (seakr_private.has_community_role(community_id,ARRAY['owner','admin','moderator']));

DROP POLICY IF EXISTS "Users manage own workspace items" ON public.seakr_workspace_items;
CREATE POLICY "Users manage own workspace items" ON public.seakr_workspace_items FOR ALL TO authenticated USING (owner_id=(select auth.uid())) WITH CHECK (owner_id=(select auth.uid()));
DROP POLICY IF EXISTS "Read public or own recipes" ON public.seakr_recipes;
CREATE POLICY "Read public or own recipes" ON public.seakr_recipes FOR SELECT TO authenticated USING (visibility='public' OR author_id=(select auth.uid()));
DROP POLICY IF EXISTS "Users create own recipes" ON public.seakr_recipes;
CREATE POLICY "Users create own recipes" ON public.seakr_recipes FOR INSERT TO authenticated WITH CHECK (author_id=(select auth.uid()));
DROP POLICY IF EXISTS "Users update own recipes" ON public.seakr_recipes;
CREATE POLICY "Users update own recipes" ON public.seakr_recipes FOR UPDATE TO authenticated USING (author_id=(select auth.uid())) WITH CHECK (author_id=(select auth.uid()));
DROP POLICY IF EXISTS "Users delete own recipes" ON public.seakr_recipes;
CREATE POLICY "Users delete own recipes" ON public.seakr_recipes FOR DELETE TO authenticated USING (author_id=(select auth.uid()));
DROP POLICY IF EXISTS "Users manage own chess results" ON public.seakr_chess_results;
CREATE POLICY "Users manage own chess results" ON public.seakr_chess_results FOR ALL TO authenticated USING (user_id=(select auth.uid())) WITH CHECK (user_id=(select auth.uid()));
DROP POLICY IF EXISTS "Users manage own AI threads" ON public.seakr_ai_threads;
CREATE POLICY "Users manage own AI threads" ON public.seakr_ai_threads FOR ALL TO authenticated USING (user_id=(select auth.uid())) WITH CHECK (user_id=(select auth.uid()));
DROP POLICY IF EXISTS "Users manage messages in own AI threads" ON public.seakr_ai_messages;
CREATE POLICY "Users manage messages in own AI threads" ON public.seakr_ai_messages FOR ALL TO authenticated USING (EXISTS(SELECT 1 FROM public.seakr_ai_threads t WHERE t.id=thread_id AND t.user_id=(select auth.uid()))) WITH CHECK (EXISTS(SELECT 1 FROM public.seakr_ai_threads t WHERE t.id=thread_id AND t.user_id=(select auth.uid()))));

DROP FUNCTION IF EXISTS public.seakr_is_community_member(uuid);
DROP FUNCTION IF EXISTS public.seakr_has_community_role(uuid,text[]);