-- Add indexes for foreign keys flagged by the Supabase performance advisor.
-- Keep the existing seakr_follows_followed_id_idx and remove its exact duplicate.
CREATE INDEX IF NOT EXISTS seakr_chess_games_black_id_idx
  ON public.seakr_chess_games (black_id);
CREATE INDEX IF NOT EXISTS seakr_chess_games_host_id_idx
  ON public.seakr_chess_games (host_id);
CREATE INDEX IF NOT EXISTS seakr_chess_games_last_move_by_idx
  ON public.seakr_chess_games (last_move_by);
CREATE INDEX IF NOT EXISTS seakr_chess_games_white_id_idx
  ON public.seakr_chess_games (white_id);
CREATE INDEX IF NOT EXISTS seakr_chess_invites_game_id_idx
  ON public.seakr_chess_invites (game_id);
CREATE INDEX IF NOT EXISTS seakr_communities_owner_id_idx
  ON public.seakr_communities (owner_id);
CREATE INDEX IF NOT EXISTS seakr_community_invites_invited_by_idx
  ON public.seakr_community_invites (invited_by);
CREATE INDEX IF NOT EXISTS seakr_notifications_actor_id_idx
  ON public.seakr_notifications (actor_id);
CREATE INDEX IF NOT EXISTS seakr_notifications_post_id_idx
  ON public.seakr_notifications (post_id);
CREATE INDEX IF NOT EXISTS seakr_post_comments_author_id_idx
  ON public.seakr_post_comments (author_id);
CREATE INDEX IF NOT EXISTS seakr_pulse_participants_invited_by_idx
  ON public.seakr_pulse_participants (invited_by);
DROP INDEX IF EXISTS public.seakr_follows_followed_idx;