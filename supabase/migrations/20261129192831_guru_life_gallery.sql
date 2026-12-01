-- Life with Pets: moderated Guru photos and videos.
-- Profile avatars stay on gurus/profiles. This table never replaces them.
-- New rows always start pending. Only the service role can approve or reject.
-- The bucket is private. Public pages receive signed URLs for approved rows only.

CREATE TABLE IF NOT EXISTS public.guru_gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guru_id uuid NOT NULL REFERENCES public.gurus (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  media_kind text NOT NULL CHECK (media_kind IN ('photo', 'video')),
  caption text NOT NULL DEFAULT '' CHECK (char_length(caption) <= 180),
  storage_bucket text NOT NULL DEFAULT 'guru-life-gallery',
  storage_path text NOT NULL,
  mime_type text NOT NULL,
  file_name text,
  file_size integer NOT NULL CHECK (file_size > 0 AND file_size <= 52428800),
  sort_order integer NOT NULL DEFAULT 0,
  is_cover boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  moderation_note text NOT NULL DEFAULT '' CHECK (char_length(moderation_note) <= 500),
  moderated_by uuid,
  moderated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT guru_gallery_items_bucket_check CHECK (storage_bucket = 'guru-life-gallery'),
  CONSTRAINT guru_gallery_items_mime_check CHECK (
    mime_type IN (
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/quicktime',
      'video/webm'
    )
  ),
  CONSTRAINT guru_gallery_items_kind_mime_check CHECK (
    (media_kind = 'photo' AND mime_type IN ('image/jpeg', 'image/jpg', 'image/png', 'image/webp'))
    OR (media_kind = 'video' AND mime_type IN ('video/mp4', 'video/quicktime', 'video/webm'))
  ),
  CONSTRAINT guru_gallery_items_cover_photo_check CHECK (is_cover = false OR media_kind = 'photo')
);

CREATE UNIQUE INDEX IF NOT EXISTS guru_gallery_object_uidx
  ON public.guru_gallery_items (storage_bucket, storage_path);

CREATE UNIQUE INDEX IF NOT EXISTS guru_gallery_one_cover_uidx
  ON public.guru_gallery_items (guru_id)
  WHERE is_cover;

CREATE INDEX IF NOT EXISTS guru_gallery_owner_idx
  ON public.guru_gallery_items (user_id, status, sort_order);

CREATE INDEX IF NOT EXISTS guru_gallery_approved_idx
  ON public.guru_gallery_items (guru_id, sort_order)
  WHERE status = 'approved';

CREATE OR REPLACE FUNCTION public.guru_gallery_enforce()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  jwt_role text := coalesce(auth.jwt() ->> 'role', '');
  active_count integer;
BEGIN
  IF NEW.media_kind = 'video' THEN
    NEW.is_cover := false;
  END IF;

  NEW.caption := left(btrim(coalesce(NEW.caption, '')), 180);
  NEW.moderation_note := left(btrim(coalesce(NEW.moderation_note, '')), 500);
  NEW.updated_at := now();

  IF NEW.media_kind = 'photo' AND NEW.file_size > 8388608 THEN
    RAISE EXCEPTION 'photos must be 8MB or smaller';
  END IF;

  IF TG_OP = 'INSERT' AND NEW.status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'new gallery media starts as pending';
  END IF;

  IF jwt_role IS DISTINCT FROM 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.user_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'gallery owner mismatch';
      END IF;
      IF split_part(NEW.storage_path, '/', 1) IS DISTINCT FROM auth.uid()::text THEN
        RAISE EXCEPTION 'gallery storage path must stay in your folder';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.user_id IS DISTINCT FROM OLD.user_id
         OR NEW.guru_id IS DISTINCT FROM OLD.guru_id
         OR NEW.media_kind IS DISTINCT FROM OLD.media_kind
         OR NEW.storage_bucket IS DISTINCT FROM OLD.storage_bucket
         OR NEW.storage_path IS DISTINCT FROM OLD.storage_path
         OR NEW.mime_type IS DISTINCT FROM OLD.mime_type
         OR NEW.file_name IS DISTINCT FROM OLD.file_name
         OR NEW.file_size IS DISTINCT FROM OLD.file_size
         OR NEW.status IS DISTINCT FROM OLD.status
         OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note
         OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by
         OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at
         OR NEW.created_at IS DISTINCT FROM OLD.created_at
      THEN
        RAISE EXCEPTION 'only caption, order, and cover can be edited';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'INSERT'
     OR (TG_OP = 'UPDATE' AND OLD.status = 'rejected' AND NEW.status IS DISTINCT FROM 'rejected')
  THEN
    SELECT count(*)
      INTO active_count
    FROM public.guru_gallery_items
    WHERE guru_id = NEW.guru_id
      AND media_kind = NEW.media_kind
      AND status <> 'rejected'
      AND id IS DISTINCT FROM NEW.id;

    IF NEW.media_kind = 'photo' AND active_count >= 20 THEN
      RAISE EXCEPTION 'A Guru can keep up to 20 photos in Life with Pets';
    END IF;

    IF NEW.media_kind = 'video' AND active_count >= 5 THEN
      RAISE EXCEPTION 'A Guru can keep up to 5 videos in Life with Pets';
    END IF;
  END IF;

  IF NEW.is_cover AND pg_trigger_depth() = 1 THEN
    UPDATE public.guru_gallery_items
    SET is_cover = false
    WHERE guru_id = NEW.guru_id
      AND id IS DISTINCT FROM NEW.id
      AND is_cover;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guru_gallery_enforce_trigger ON public.guru_gallery_items;
CREATE TRIGGER guru_gallery_enforce_trigger
  BEFORE INSERT OR UPDATE ON public.guru_gallery_items
  FOR EACH ROW
  EXECUTE FUNCTION public.guru_gallery_enforce();

REVOKE ALL ON FUNCTION public.guru_gallery_enforce() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guru_gallery_enforce() TO authenticated, service_role;

ALTER TABLE public.guru_gallery_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.guru_gallery_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.guru_gallery_items TO authenticated;

DROP POLICY IF EXISTS guru_gallery_public_read ON public.guru_gallery_items;
CREATE POLICY guru_gallery_public_read ON public.guru_gallery_items
  FOR SELECT TO anon
  USING (status = 'approved');

DROP POLICY IF EXISTS guru_gallery_member_read ON public.guru_gallery_items;
CREATE POLICY guru_gallery_member_read ON public.guru_gallery_items
  FOR SELECT TO authenticated
  USING (
    status = 'approved'
    OR user_id = (SELECT auth.uid())
  );

DROP POLICY IF EXISTS guru_gallery_owner_insert ON public.guru_gallery_items;
CREATE POLICY guru_gallery_owner_insert ON public.guru_gallery_items
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'pending'
    AND storage_bucket = 'guru-life-gallery'
    AND split_part(storage_path, '/', 1) = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS guru_gallery_owner_update ON public.guru_gallery_items;
CREATE POLICY guru_gallery_owner_update ON public.guru_gallery_items
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS guru_gallery_owner_delete ON public.guru_gallery_items;
CREATE POLICY guru_gallery_owner_delete ON public.guru_gallery_items
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'guru-life-gallery',
  'guru-life-gallery',
  false,
  52428800,
  ARRAY[
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/quicktime',
    'video/webm'
  ]::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS guru_life_gallery_owner_insert ON storage.objects;
CREATE POLICY guru_life_gallery_owner_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'guru-life-gallery'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS guru_life_gallery_owner_select ON storage.objects;
CREATE POLICY guru_life_gallery_owner_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'guru-life-gallery'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS guru_life_gallery_owner_update ON storage.objects;
CREATE POLICY guru_life_gallery_owner_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'guru-life-gallery'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'guru-life-gallery'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS guru_life_gallery_owner_delete ON storage.objects;
CREATE POLICY guru_life_gallery_owner_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'guru-life-gallery'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

NOTIFY pgrst, 'reload schema';
