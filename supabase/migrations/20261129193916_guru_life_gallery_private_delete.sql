-- Supabase blocks direct DELETE on storage.objects.
-- Gallery files are removed through the Storage API after the row is deleted.

DROP TRIGGER IF EXISTS guru_gallery_remove_storage_trigger ON public.guru_gallery_items;
DROP FUNCTION IF EXISTS private.guru_gallery_remove_storage();
DROP FUNCTION IF EXISTS public.guru_gallery_remove_storage();

REVOKE ALL ON FUNCTION public.guru_gallery_enforce() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guru_gallery_enforce() TO authenticated, service_role;
