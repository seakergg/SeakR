-- Restrict privileged helper functions to trusted database roles.
REVOKE ALL ON FUNCTION public.seakr_create_profile() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seakr_create_profile() TO postgres, supabase_auth_admin;

-- Keep browser-facing table access limited to signed-in users.
REVOKE ALL ON TABLE public.seakr_profiles FROM anon;
REVOKE ALL ON TABLE public.seakr_messages FROM anon;
GRANT SELECT, UPDATE ON TABLE public.seakr_profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.seakr_messages TO authenticated;

-- Avoid per-row auth function evaluation in RLS policies.
DROP POLICY IF EXISTS "Users can update their own SeakR profile" ON public.seakr_profiles;
CREATE POLICY "Users can update their own SeakR profile"
ON public.seakr_profiles FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = id)
WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Users can read their own direct messages" ON public.seakr_messages;
CREATE POLICY "Users can read their own direct messages"
ON public.seakr_messages FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = sender_id OR (SELECT auth.uid()) = recipient_id);

DROP POLICY IF EXISTS "Users can send direct messages as themselves" ON public.seakr_messages;
CREATE POLICY "Users can send direct messages as themselves"
ON public.seakr_messages FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = sender_id AND sender_id <> recipient_id);

DROP POLICY IF EXISTS "Senders can delete their own messages" ON public.seakr_messages;
CREATE POLICY "Senders can delete their own messages"
ON public.seakr_messages FOR DELETE TO authenticated
USING ((SELECT auth.uid()) = sender_id);
