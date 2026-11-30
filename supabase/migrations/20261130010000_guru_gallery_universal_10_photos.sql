-- Universal Guru Photo Gallery: enforce a 10-photo cap for new active photos.
-- Existing galleries with more than 10 photos remain readable for management;
-- further inserts are blocked until the active (non-rejected) count is below 10.
-- Videos stay at 5. RLS, private storage, and pending-on-insert rules are unchanged.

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

    IF NEW.media_kind = 'photo' AND active_count >= 10 THEN
      RAISE EXCEPTION 'A Guru can keep up to 10 photos in the Photo Gallery';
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

REVOKE ALL ON FUNCTION public.guru_gallery_enforce() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guru_gallery_enforce() TO authenticated, service_role;

COMMENT ON FUNCTION public.guru_gallery_enforce() IS
  'Enforces Life with Pets / Photo Gallery ownership, pending inserts, 10-photo and 5-video caps, and single cover.';
