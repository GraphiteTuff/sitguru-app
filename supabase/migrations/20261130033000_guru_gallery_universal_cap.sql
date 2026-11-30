-- Life with Pets limits: 20 photographs and 5 videos on guru_gallery_items.
-- The Guru profile photograph is separate and is not counted.
-- Existing rows stay. Concurrent inserts share one transaction lock.
-- Approved rows are readable only for publicly eligible Guru profiles.

DROP FUNCTION IF EXISTS public.guru_universal_photo_slots(uuid, uuid);

DO $$
BEGIN
  IF to_regclass('public.profile_media') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS profile_media_photo_cap_trigger ON public.profile_media;
  END IF;
END $$;

DROP FUNCTION IF EXISTS public.profile_media_photo_cap();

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

  IF NEW.media_kind = 'video' AND NEW.file_size > 52428800 THEN
    RAISE EXCEPTION 'videos must be 50MB or smaller';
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
    PERFORM pg_advisory_xact_lock(hashtext(NEW.guru_id::text));

    SELECT count(*)
      INTO active_count
    FROM public.guru_gallery_items
    WHERE guru_id = NEW.guru_id
      AND media_kind = NEW.media_kind
      AND status <> 'rejected'
      AND id IS DISTINCT FROM NEW.id;

    IF NEW.media_kind = 'photo' AND coalesce(active_count, 0) >= 20 THEN
      RAISE EXCEPTION 'A Guru can keep up to 20 photos in Life with Pets';
    END IF;

    IF NEW.media_kind = 'video' AND coalesce(active_count, 0) >= 5 THEN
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

REVOKE ALL ON FUNCTION public.guru_gallery_enforce() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guru_gallery_enforce() TO authenticated, service_role;

COMMENT ON FUNCTION public.guru_gallery_enforce() IS
  'Enforces Life with Pets ownership, pending inserts, 20 photos, 5 videos, and one featured photograph. Profile photographs are not counted.';

CREATE INDEX IF NOT EXISTS guru_gallery_active_photo_idx
  ON public.guru_gallery_items (guru_id)
  WHERE media_kind = 'photo' AND status <> 'rejected';

CREATE INDEX IF NOT EXISTS guru_gallery_moderation_queue_idx
  ON public.guru_gallery_items (status, media_kind, created_at DESC);

CREATE OR REPLACE FUNCTION public.guru_gallery_profile_is_public(p_guru_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.gurus g
    WHERE g.id = p_guru_id
      AND g.is_active IS DISTINCT FROM false
      AND coalesce(g.public_status, '') NOT IN ('private', 'hidden')
      AND coalesce(g.status, '') NOT IN (
        'inactive', 'suspended', 'rejected', 'paused', 'deleted', 'archived', 'hidden', 'disabled'
      )
      AND coalesce(g.admin_status, '') NOT IN (
        'inactive', 'suspended', 'rejected', 'paused', 'deleted', 'archived', 'hidden', 'disabled'
      )
      AND (
        g.is_public IS DISTINCT FROM false
        OR g.is_public_visible IS TRUE
      )
  );
$$;

REVOKE ALL ON FUNCTION public.guru_gallery_profile_is_public(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guru_gallery_profile_is_public(uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS guru_gallery_public_read ON public.guru_gallery_items;
CREATE POLICY guru_gallery_public_read ON public.guru_gallery_items
  FOR SELECT TO anon
  USING (
    status = 'approved'
    AND public.guru_gallery_profile_is_public(guru_id)
  );

DROP POLICY IF EXISTS guru_gallery_member_read ON public.guru_gallery_items;
CREATE POLICY guru_gallery_member_read ON public.guru_gallery_items
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (
      status = 'approved'
      AND public.guru_gallery_profile_is_public(guru_id)
    )
  );
