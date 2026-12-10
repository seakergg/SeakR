CREATE TABLE IF NOT EXISTS public.seakr_communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{2,39}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private')),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.seakr_community_members (
  community_id uuid NOT NULL REFERENCES public.seakr_communities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','moderator','member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (community_id,user_id)
);
CREATE TABLE IF NOT EXISTS public.seakr_community_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.seakr_communities(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 50),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (community_id,name)
);
CREATE TABLE IF NOT EXISTS public.seakr_workspace_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('note','document','task')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 180),
  content text NOT NULL DEFAULT '',
  is_completed boolean NOT NULL DEFAULT false,
  due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.seakr_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1500),
  ingredients jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(ingredients) = 'array'),
  instructions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(instructions) = 'array'),
  source_url text,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','public')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.seakr_chess_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opponent_name text NOT NULL DEFAULT '' CHECK (char_length(opponent_name) <= 80),
  result text NOT NULL CHECK (result IN ('win','draw','loss')),
  time_control text NOT NULL DEFAULT '' CHECK (char_length(time_control) <= 40),
  pgn text,
  played_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.seakr_ai_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Új beszélgetés' CHECK (char_length(title) <= 180),
  provider text NOT NULL DEFAULT 'default' CHECK (char_length(provider) <= 40),
  model text NOT NULL DEFAULT '' CHECK (char_length(model) <= 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.seakr_ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES public.seakr_ai_threads(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant','system')),
  content text NOT NULL CHECK (char_length(content) <= 100000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS seakr_community_members_user_idx ON public.seakr_community_members(user_id,joined_at DESC);
CREATE INDEX IF NOT EXISTS seakr_community_channels_order_idx ON public.seakr_community_channels(community_id,position);
CREATE INDEX IF NOT EXISTS seakr_workspace_owner_updated_idx ON public.seakr_workspace_items(owner_id,updated_at DESC);
CREATE INDEX IF NOT EXISTS seakr_recipes_author_created_idx ON public.seakr_recipes(author_id,created_at DESC);
CREATE INDEX IF NOT EXISTS seakr_recipes_public_created_idx ON public.seakr_recipes(created_at DESC) WHERE visibility='public';
CREATE INDEX IF NOT EXISTS seakr_chess_user_played_idx ON public.seakr_chess_results(user_id,played_at DESC);
CREATE INDEX IF NOT EXISTS seakr_ai_threads_user_updated_idx ON public.seakr_ai_threads(user_id,updated_at DESC);
CREATE INDEX IF NOT EXISTS seakr_ai_messages_thread_created_idx ON public.seakr_ai_messages(thread_id,created_at);
CREATE OR REPLACE FUNCTION public.seakr_is_community_member(p_community_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM public.seakr_community_members m WHERE m.community_id=p_community_id AND m.user_id=auth.uid()) $$;
CREATE OR REPLACE FUNCTION public.seakr_has_community_role(p_community_id uuid,p_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM public.seakr_community_members m WHERE m.community_id=p_community_id AND m.user_id=auth.uid() AND m.role=ANY(p_roles)) $$;
CREATE OR REPLACE FUNCTION public.seakr_add_community_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $$ BEGIN INSERT INTO public.seakr_community_members(community_id,user_id,role) VALUES(NEW.id,NEW.owner_id,'owner') ON CONFLICT DO NOTHING; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS seakr_community_owner_membership ON public.seakr_communities;
CREATE TRIGGER seakr_community_owner_membership AFTER INSERT ON public.seakr_communities FOR EACH ROW EXECUTE FUNCTION public.seakr_add_community_owner();
ALTER TABLE public.seakr_communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seakr_community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seakr_community_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seakr_workspace_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seakr_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seakr_chess_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seakr_ai_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seakr_ai_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Read visible SeakR communities" ON public.seakr_communities;
CREATE POLICY "Read visible SeakR communities" ON public.seakr_communities FOR SELECT TO authenticated USING (visibility='public' OR owner_id=auth.uid() OR public.seakr_is_community_member(id));
DROP POLICY IF EXISTS "Create own SeakR communities" ON public.seakr_communities;
CREATE POLICY "Create own SeakR communities" ON public.seakr_communities FOR INSERT TO authenticated WITH CHECK (owner_id=auth.uid());
DROP POLICY IF EXISTS "Owners update SeakR communities" ON public.seakr_communities;
CREATE POLICY "Owners update SeakR communities" ON public.seakr_communities FOR UPDATE TO authenticated USING (owner_id=auth.uid()) WITH CHECK (owner_id=auth.uid());
DROP POLICY IF EXISTS "Owners delete SeakR communities" ON public.seakr_communities;
CREATE POLICY "Owners delete SeakR communities" ON public.seakr_communities FOR DELETE TO authenticated USING (owner_id=auth.uid());
DROP POLICY IF EXISTS "Read community memberships" ON public.seakr_community_members;
CREATE POLICY "Read community memberships" ON public.seakr_community_members FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.seakr_is_community_member(community_id) OR EXISTS(SELECT 1 FROM public.seakr_communities c WHERE c.id=community_id AND c.visibility='public'));
DROP POLICY IF EXISTS "Join public SeakR communities" ON public.seakr_community_members;
CREATE POLICY "Join public SeakR communities" ON public.seakr_community_members FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid() AND role='member' AND EXISTS(SELECT 1 FROM public.seakr_communities c WHERE c.id=community_id AND c.visibility='public'));
DROP POLICY IF EXISTS "Leave or moderate community memberships" ON public.seakr_community_members;
CREATE POLICY "Leave or moderate community memberships" ON public.seakr_community_members FOR DELETE TO authenticated USING ((user_id=auth.uid() AND role<>'owner') OR public.seakr_has_community_role(community_id,ARRAY['owner','admin']));
DROP POLICY IF EXISTS "Read accessible community channels" ON public.seakr_community_channels;
CREATE POLICY "Read accessible community channels" ON public.seakr_community_channels FOR SELECT TO authenticated USING (public.seakr_is_community_member(community_id) OR EXISTS(SELECT 1 FROM public.seakr_communities c WHERE c.id=community_id AND c.visibility='public'));
DROP POLICY IF EXISTS "Manage community channels" ON public.seakr_community_channels;
CREATE POLICY "Manage community channels" ON public.seakr_community_channels FOR ALL TO authenticated USING (public.seakr_has_community_role(community_id,ARRAY['owner','admin','moderator'])) WITH CHECK (public.seakr_has_community_role(community_id,ARRAY['owner','admin','moderator']));
DROP POLICY IF EXISTS "Users manage own workspace items" ON public.seakr_workspace_items;
CREATE POLICY "Users manage own workspace items" ON public.seakr_workspace_items FOR ALL TO authenticated USING (owner_id=auth.uid()) WITH CHECK (owner_id=auth.uid());
DROP POLICY IF EXISTS "Read public or own recipes" ON public.seakr_recipes;
CREATE POLICY "Read public or own recipes" ON public.seakr_recipes FOR SELECT TO authenticated USING (visibility='public' OR author_id=auth.uid());
DROP POLICY IF EXISTS "Users create own recipes" ON public.seakr_recipes;
CREATE POLICY "Users create own recipes" ON public.seakr_recipes FOR INSERT TO authenticated WITH CHECK (author_id=auth.uid());
DROP POLICY IF EXISTS "Users update own recipes" ON public.seakr_recipes;
CREATE POLICY "Users update own recipes" ON public.seakr_recipes FOR UPDATE TO authenticated USING (author_id=auth.uid()) WITH CHECK (author_id=auth.uid());
DROP POLICY IF EXISTS "Users delete own recipes" ON public.seakr_recipes;
CREATE POLICY "Users delete own recipes" ON public.seakr_recipes FOR DELETE TO authenticated USING (author_id=auth.uid());
DROP POLICY IF EXISTS "Users manage own chess results" ON public.seakr_chess_results;
CREATE POLICY "Users manage own chess results" ON public.seakr_chess_results FOR ALL TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
DROP POLICY IF EXISTS "Users manage own AI threads" ON public.seakr_ai_threads;
CREATE POLICY "Users manage own AI threads" ON public.seakr_ai_threads FOR ALL TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
DROP POLICY IF EXISTS "Users manage messages in own AI threads" ON public.seakr_ai_messages;
CREATE POLICY "Users manage messages in own AI threads" ON public.seakr_ai_messages FOR ALL TO authenticated USING (EXISTS(SELECT 1 FROM public.seakr_ai_threads t WHERE t.id=thread_id AND t.user_id=auth.uid())) WITH CHECK (EXISTS(SELECT 1 FROM public.seakr_ai_threads t WHERE t.id=thread_id AND t.user_id=auth.uid()));
GRANT SELECT,INSERT,UPDATE,DELETE ON public.seakr_communities,public.seakr_community_members,public.seakr_community_channels,public.seakr_workspace_items,public.seakr_recipes,public.seakr_chess_results,public.seakr_ai_threads,public.seakr_ai_messages TO authenticated;
REVOKE ALL ON FUNCTION public.seakr_add_community_owner() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.seakr_is_community_member(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.seakr_has_community_role(uuid,text[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.seakr_is_community_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.seakr_has_community_role(uuid,text[]) TO authenticated;
