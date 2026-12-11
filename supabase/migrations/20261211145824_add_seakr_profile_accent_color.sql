ALTER TABLE public.seakr_profiles
  ADD COLUMN IF NOT EXISTS profile_color text
  CHECK (profile_color IS NULL OR profile_color ~ '^#[0-9A-Fa-f]{6}$');
