import { redirect } from "next/navigation";
import GuruLifeGalleryManager from "@/components/guru/GuruLifeGalleryManager";
import { GalleryError } from "@/lib/guru-gallery/http";
import { listOwnerGallery } from "@/lib/guru-gallery/store";
import type { OwnerGalleryResponse } from "@/lib/guru-gallery/types";
import { loadGuruProfileForUser } from "@/lib/gurus/load-guru-profile-for-user";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function GuruLifeGalleryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/guru/login");

  const guru = await loadGuruProfileForUser(user.id, user.email);
  if (!guru?.id) {
    redirect("/become-a-sitter?from=guru-dashboard&reason=missing-profile");
  }

  const displayName = String(guru.full_name || guru.display_name || guru.name || "Guru");
  const emptyGallery: OwnerGalleryResponse = {
    items: [],
    limits: {
      photos: { used: 0, max: 20 },
      videos: { used: 0, max: 5 },
    },
  };
  let initialGallery = emptyGallery;
  let initialError = "";
  try {
    initialGallery = await listOwnerGallery(user.id, user.email);
  } catch (error) {
    initialError = error instanceof GalleryError ? error.message : "We could not load your Life with Pets gallery.";
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <GuruLifeGalleryManager
        displayName={displayName}
        initialError={initialError}
        initialGallery={initialGallery}
        publicSlug={String(guru.slug || "")}
      />
    </div>
  );
}
