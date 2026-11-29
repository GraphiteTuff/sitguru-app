-- Keep the gallery guard trigger callable by signed-in Gurus and the service role only.

REVOKE ALL ON FUNCTION public.guru_gallery_enforce() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guru_gallery_enforce() TO authenticated, service_role;

DROP TRIGGER IF EXISTS guru_gallery_remove_storage_trigger ON public.guru_gallery_items;
DROP FUNCTION IF EXISTS private.guru_gallery_remove_storage();
DROP FUNCTION IF EXISTS public.guru_gallery_remove_storage();
