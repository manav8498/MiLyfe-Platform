-- Quick posts need an optional image attachment on forum posts.
ALTER TABLE public.forum_posts
  ADD COLUMN IF NOT EXISTS media_url TEXT,
  ADD COLUMN IF NOT EXISTS media_type TEXT CHECK (media_type IS NULL OR media_type IN ('image'));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'forum-media',
  'forum-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'forum_media_select'
  ) THEN
    CREATE POLICY "forum_media_select"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'forum-media');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'forum_media_insert_own_folder'
  ) THEN
    CREATE POLICY "forum_media_insert_own_folder"
      ON storage.objects FOR INSERT
      WITH CHECK (
        bucket_id = 'forum-media'
        AND auth.uid()::TEXT = (storage.foldername(name))[1]
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'forum_media_update_own_folder'
  ) THEN
    CREATE POLICY "forum_media_update_own_folder"
      ON storage.objects FOR UPDATE
      USING (
        bucket_id = 'forum-media'
        AND auth.uid()::TEXT = (storage.foldername(name))[1]
      )
      WITH CHECK (
        bucket_id = 'forum-media'
        AND auth.uid()::TEXT = (storage.foldername(name))[1]
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'forum_media_delete_own_folder'
  ) THEN
    CREATE POLICY "forum_media_delete_own_folder"
      ON storage.objects FOR DELETE
      USING (
        bucket_id = 'forum-media'
        AND auth.uid()::TEXT = (storage.foldername(name))[1]
      );
  END IF;
END $$;
