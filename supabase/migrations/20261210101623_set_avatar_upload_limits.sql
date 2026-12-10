-- Enforce the same avatar restrictions on the server as in the client UI.
UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/png','image/jpeg','image/webp']
WHERE id = 'avatars';
