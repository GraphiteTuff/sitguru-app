-- Gallery clients use authenticated API routes and service-issued upload tokens.
-- Keep the object bytes and moderation state behind those validation steps.
REVOKE ALL ON TABLE public.guru_gallery_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.guru_gallery_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.guru_gallery_items TO service_role;

DROP POLICY IF EXISTS guru_gallery_owner_insert ON public.guru_gallery_items;
DROP POLICY IF EXISTS guru_gallery_owner_update ON public.guru_gallery_items;
DROP POLICY IF EXISTS guru_gallery_owner_delete ON public.guru_gallery_items;
DROP POLICY IF EXISTS guru_gallery_public_read ON public.guru_gallery_items;
DROP POLICY IF EXISTS guru_gallery_member_read ON public.guru_gallery_items;

CREATE POLICY guru_gallery_member_read ON public.guru_gallery_items
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE EXECUTE ON FUNCTION public.guru_gallery_profile_is_public(uuid)
  FROM PUBLIC, anon, authenticated;

-- Signed uploads are limited to a new object selected by the server. In particular,
-- owners must not be able to overwrite the bytes of an already approved item.
DROP POLICY IF EXISTS guru_life_gallery_owner_insert ON storage.objects;
DROP POLICY IF EXISTS guru_life_gallery_owner_update ON storage.objects;
DROP POLICY IF EXISTS guru_life_gallery_owner_delete ON storage.objects;

NOTIFY pgrst, 'reload schema';
