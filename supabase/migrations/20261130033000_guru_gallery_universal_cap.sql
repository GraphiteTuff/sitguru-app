-- Universal Guru Photo Gallery: 10 photos including the primary.
-- Existing rows stay. New gallery photos and legacy profile_media photos are
-- blocked once the combined set is at the cap. Concurrent adds share one lock.

CREATE OR REPLACE FUNCTION public.guru_universal_photo_slots(
  p_guru_id uuid,
  p_user_id uuid
)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role text := coalesce(auth.jwt() ->> 'role', '');
  primary_url text;
  gallery_count integer := 0;
  has_cover boolean := false;
  legacy_count integer := 0;
BEGIN
  IF p_guru_id IS NULL OR p_user_id IS NULL THEN
    RETURN 0;
  END IF;

  IF jwt_role IS DISTINCT FROM 'service_role' AND auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'gallery owner mismatch';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.gurus g
    WHERE g.id = p_guru_id
      AND (g.user_id = p_user_id OR g.id = p_user_id)
  ) THEN
    RAISE EXCEPTION 'gallery owner mismatch';
  END IF;

  SELECT btrim(coalesce(
    nullif(btrim(g.profile_photo_url), ''),
    nullif(btrim(g.photo_url), ''),
    nullif(btrim(g.avatar_url), '')
  ))
    INTO primary_url
  FROM public.gurus g
  WHERE g.id = p_guru_id;

  IF primary_url IS NULL
     OR primary_url ILIKE '%sitguru-logo%'
     OR primary_url ILIKE '%sitguru-admin-avatar%'
     OR primary_url ILIKE '%sitguru-message-avatar%'
     OR primary_url ILIKE '%/images/demo/%'
     OR primary_url ILIKE '%placeholder%'
  THEN
    primary_url := NULL;
  END IF;

  SELECT count(*), bool_or(is_cover)
    INTO gallery_count, has_cover
  FROM public.guru_gallery_items
  WHERE guru_id = p_guru_id
    AND media_kind = 'photo'
    AND status <> 'rejected';

  SELECT count(*)
    INTO legacy_count
  FROM public.profile_media pm
  WHERE pm.user_id = p_user_id
    AND pm.kind IN ('gallery', 'cover')
    AND (
      primary_url IS NULL
      OR lower(split_part(split_part(pm.file_url, '?', 1), '#', 1))
         IS DISTINCT FROM lower(split_part(split_part(primary_url, '?', 1), '#', 1))
    );

  RETURN coalesce(gallery_count, 0)
    + CASE WHEN primary_url IS NOT NULL AND NOT coalesce(has_cover, false) THEN 1 ELSE 0 END
    + coalesce(legacy_count, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.guru_universal_photo_slots(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guru_universal_photo_slots(uuid, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guru_gallery_enforce()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  jwt_role text := coalesce(auth.jwt() ->> 'role', '');
  active_count integer;
  photo_slots integer;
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
    PERFORM pg_advisory_xact_lock(hashtext(NEW.guru_id::text));

    IF NEW.media_kind = 'photo' THEN
      SELECT public.guru_universal_photo_slots(NEW.guru_id, NEW.user_id)
        INTO photo_slots;
      IF coalesce(photo_slots, 0) >= 10 THEN
        RAISE EXCEPTION 'A Guru can keep up to 10 photos in the Photo Gallery';
      END IF;
    ELSE
      SELECT count(*)
        INTO active_count
      FROM public.guru_gallery_items
      WHERE guru_id = NEW.guru_id
        AND media_kind = 'video'
        AND status <> 'rejected'
        AND id IS DISTINCT FROM NEW.id;

      IF coalesce(active_count, 0) >= 5 THEN
        RAISE EXCEPTION 'A Guru can keep up to 5 videos in Life with Pets';
      END IF;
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
  'Enforces Photo Gallery ownership, pending inserts, a 10-photo universal cap, 5 videos, and one primary.';

CREATE OR REPLACE FUNCTION public.profile_media_photo_cap()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  guru_id uuid;
  photo_slots integer;
BEGIN
  IF NEW.kind IS DISTINCT FROM 'gallery' AND NEW.kind IS DISTINCT FROM 'cover' THEN
    RETURN NEW;
  END IF;

  SELECT g.id
    INTO guru_id
  FROM public.gurus g
  WHERE g.user_id = NEW.user_id
     OR g.id = NEW.user_id
  ORDER BY CASE WHEN g.user_id = NEW.user_id THEN 0 ELSE 1 END
  LIMIT 1;

  IF guru_id IS NULL THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(guru_id::text));
  SELECT public.guru_universal_photo_slots(guru_id, NEW.user_id)
    INTO photo_slots;

  IF coalesce(photo_slots, 0) >= 10 THEN
    RAISE EXCEPTION 'A Guru can keep up to 10 photos in the Photo Gallery';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.profile_media_photo_cap() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.profile_media_photo_cap() TO authenticated, service_role;

DO $$
BEGIN
  IF to_regclass('public.profile_media') IS NULL THEN
    RETURN;
  END IF;

  DROP TRIGGER IF EXISTS profile_media_photo_cap_trigger ON public.profile_media;
  CREATE TRIGGER profile_media_photo_cap_trigger
    BEFORE INSERT ON public.profile_media
    FOR EACH ROW
    EXECUTE FUNCTION public.profile_media_photo_cap();
END $$;

CREATE INDEX IF NOT EXISTS guru_gallery_active_photo_idx
  ON public.guru_gallery_items (guru_id)
  WHERE media_kind = 'photo' AND status <> 'rejected';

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
