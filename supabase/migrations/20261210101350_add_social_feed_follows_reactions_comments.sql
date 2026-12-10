-- Social feed foundation: posts, reactions, comments and follows.
create table if not exists public.seakr_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists seakr_posts_created_idx on public.seakr_posts(created_at desc);
create index if not exists seakr_posts_author_created_idx on public.seakr_posts(author_id, created_at desc);

create table if not exists public.seakr_post_reactions (
  post_id uuid not null references public.seakr_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null default 'like' check (reaction in ('like','love','idea')),
  created_at timestamptz not null default now(),
  primary key (post_id,user_id)
);
create index if not exists seakr_post_reactions_user_idx on public.seakr_post_reactions(user_id);

create table if not exists public.seakr_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.seakr_posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists seakr_post_comments_post_created_idx on public.seakr_post_comments(post_id,created_at);
create index if not exists seakr_post_comments_author_idx on public.seakr_post_comments(author_id);

create table if not exists public.seakr_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  followed_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id,followed_id),
  constraint seakr_follows_no_self check (follower_id <> followed_id)
);
create index if not exists seakr_follows_followed_idx on public.seakr_follows(followed_id);

alter table public.seakr_posts enable row level security;
alter table public.seakr_post_reactions enable row level security;
alter table public.seakr_post_comments enable row level security;
alter table public.seakr_follows enable row level security;

drop policy if exists "Signed-in users can read SeakR posts" on public.seakr_posts;
create policy "Signed-in users can read SeakR posts" on public.seakr_posts for select to authenticated using (true);
drop policy if exists "Users can create their own SeakR posts" on public.seakr_posts;
create policy "Users can create their own SeakR posts" on public.seakr_posts for insert to authenticated with check ((select auth.uid()) = author_id);
drop policy if exists "Users can update their own SeakR posts" on public.seakr_posts;
create policy "Users can update their own SeakR posts" on public.seakr_posts for update to authenticated using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);
drop policy if exists "Users can delete their own SeakR posts" on public.seakr_posts;
create policy "Users can delete their own SeakR posts" on public.seakr_posts for delete to authenticated using ((select auth.uid()) = author_id);

drop policy if exists "Signed-in users can read post reactions" on public.seakr_post_reactions;
create policy "Signed-in users can read post reactions" on public.seakr_post_reactions for select to authenticated using (true);
drop policy if exists "Users can react as themselves" on public.seakr_post_reactions;
create policy "Users can react as themselves" on public.seakr_post_reactions for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can remove their own reactions" on public.seakr_post_reactions;
create policy "Users can remove their own reactions" on public.seakr_post_reactions for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Signed-in users can read post comments" on public.seakr_post_comments;
create policy "Signed-in users can read post comments" on public.seakr_post_comments for select to authenticated using (true);
drop policy if exists "Users can comment as themselves" on public.seakr_post_comments;
create policy "Users can comment as themselves" on public.seakr_post_comments for insert to authenticated with check ((select auth.uid()) = author_id);
drop policy if exists "Users can update their own comments" on public.seakr_post_comments;
create policy "Users can update their own comments" on public.seakr_post_comments for update to authenticated using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);
drop policy if exists "Users can delete their own comments" on public.seakr_post_comments;
create policy "Users can delete their own comments" on public.seakr_post_comments for delete to authenticated using ((select auth.uid()) = author_id);

drop policy if exists "Signed-in users can read follows" on public.seakr_follows;
create policy "Signed-in users can read follows" on public.seakr_follows for select to authenticated using (true);
drop policy if exists "Users can follow from their own account" on public.seakr_follows;
create policy "Users can follow from their own account" on public.seakr_follows for insert to authenticated with check ((select auth.uid()) = follower_id and follower_id <> followed_id);
drop policy if exists "Users can unfollow from their own account" on public.seakr_follows;
create policy "Users can unfollow from their own account" on public.seakr_follows for delete to authenticated using ((select auth.uid()) = follower_id);

revoke all on public.seakr_posts, public.seakr_post_reactions, public.seakr_post_comments, public.seakr_follows from anon;
grant select,insert,update,delete on public.seakr_posts to authenticated;
grant select,insert,delete on public.seakr_post_reactions to authenticated;
grant select,insert,update,delete on public.seakr_post_comments to authenticated;
grant select,insert,delete on public.seakr_follows to authenticated;
