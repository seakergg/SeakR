-- Improve the older chat/profile policies with init-plan evaluation.
ALTER POLICY "Users can update their own SeakR profile"
ON public.seakr_profiles
USING ((SELECT auth.uid()) = id)
WITH CHECK ((SELECT auth.uid()) = id);

ALTER POLICY "Users can read their own direct messages"
ON public.seakr_messages
USING ((SELECT auth.uid()) = sender_id OR (SELECT auth.uid()) = recipient_id);

ALTER POLICY "Users can send direct messages as themselves"
ON public.seakr_messages
WITH CHECK ((SELECT auth.uid()) = sender_id AND sender_id <> recipient_id);

ALTER POLICY "Senders can delete their own messages"
ON public.seakr_messages
USING ((SELECT auth.uid()) = sender_id);

-- Support efficient author-based comment lookups and user deletion cascades.
CREATE INDEX IF NOT EXISTS seakr_post_comments_author_idx
ON public.seakr_post_comments(author_id);
