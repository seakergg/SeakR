ALTER TABLE public.seakr_profiles
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS avatar_url text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seakr_profiles_bio_length_check') THEN
    ALTER TABLE public.seakr_profiles ADD CONSTRAINT seakr_profiles_bio_length_check CHECK (bio IS NULL OR char_length(bio) <= 500);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seakr_profiles_location_length_check') THEN
    ALTER TABLE public.seakr_profiles ADD CONSTRAINT seakr_profiles_location_length_check CHECK (location IS NULL OR char_length(location) <= 100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seakr_profiles_website_https_check') THEN
    ALTER TABLE public.seakr_profiles ADD CONSTRAINT seakr_profiles_website_https_check CHECK (website IS NULL OR website = '' OR website ~* '^https://');
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS seakr_follows_followed_id_idx ON public.seakr_follows(followed_id);
CREATE INDEX IF NOT EXISTS seakr_posts_author_created_idx ON public.seakr_posts(author_id, created_at DESC);
