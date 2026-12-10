CREATE TABLE IF NOT EXISTS public.seakr_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('follow','reaction','comment')),
  post_id uuid REFERENCES public.seakr_posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  CONSTRAINT seakr_notifications_not_self CHECK (recipient_id <> actor_id)
);
CREATE INDEX IF NOT EXISTS seakr_notifications_recipient_created_idx
ON public.seakr_notifications(recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS seakr_notifications_unread_idx
ON public.seakr_notifications(recipient_id, created_at DESC)
WHERE read_at IS NULL;

ALTER TABLE public.seakr_notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can read their own notifications" ON public.seakr_notifications;
CREATE POLICY "Users can read their own notifications"
ON public.seakr_notifications FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = recipient_id);
DROP POLICY IF EXISTS "Users can mark their own notifications as read" ON public.seakr_notifications;
CREATE POLICY "Users can mark their own notifications as read"
ON public.seakr_notifications FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = recipient_id)
WITH CHECK ((SELECT auth.uid()) = recipient_id);
REVOKE ALL ON public.seakr_notifications FROM anon;
GRANT SELECT, UPDATE ON public.seakr_notifications TO authenticated;

CREATE OR REPLACE FUNCTION public.seakr_notify_social_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  target_user uuid;
  source_user uuid;
  target_post uuid;
  event_kind text;
BEGIN
  IF TG_TABLE_NAME = 'seakr_follows' THEN
    target_user := NEW.followed_id;
    source_user := NEW.follower_id;
    target_post := NULL;
    event_kind := 'follow';
  ELSIF TG_TABLE_NAME = 'seakr_post_reactions' THEN
    source_user := NEW.user_id;
    target_post := NEW.post_id;
    event_kind := 'reaction';
    SELECT author_id INTO target_user FROM public.seakr_posts WHERE id = target_post;
  ELSIF TG_TABLE_NAME = 'seakr_post_comments' THEN
    source_user := NEW.author_id;
    target_post := NEW.post_id;
    event_kind := 'comment';
    SELECT author_id INTO target_user FROM public.seakr_posts WHERE id = target_post;
  ELSE
    RETURN NEW;
  END IF;

  IF target_user IS NOT NULL AND source_user IS NOT NULL AND target_user <> source_user THEN
    INSERT INTO public.seakr_notifications(recipient_id, actor_id, kind, post_id)
    VALUES (target_user, source_user, event_kind, target_post);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.seakr_notify_social_event() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS seakr_notify_follow ON public.seakr_follows;
CREATE TRIGGER seakr_notify_follow
AFTER INSERT ON public.seakr_follows
FOR EACH ROW EXECUTE FUNCTION public.seakr_notify_social_event();

DROP TRIGGER IF EXISTS seakr_notify_reaction ON public.seakr_post_reactions;
CREATE TRIGGER seakr_notify_reaction
AFTER INSERT ON public.seakr_post_reactions
FOR EACH ROW EXECUTE FUNCTION public.seakr_notify_social_event();

DROP TRIGGER IF EXISTS seakr_notify_comment ON public.seakr_post_comments;
CREATE TRIGGER seakr_notify_comment
AFTER INSERT ON public.seakr_post_comments
FOR EACH ROW EXECUTE FUNCTION public.seakr_notify_social_event();
