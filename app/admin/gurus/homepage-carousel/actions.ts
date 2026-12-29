"use server";

import { revalidatePath } from "next/cache";
import { getAdminIdentity } from "@/lib/admin/access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canManageHomepageCarousel } from "@/lib/gurus/homepage-carousel-admin";
import { isHomepageCarouselGuruEligible } from "@/lib/gurus/homepage-carousel";

export async function setHomepageGuruIncluded(guruId: string, included: boolean) {
  const identity = await getAdminIdentity();
  if (!identity || !canManageHomepageCarousel(identity)) {
    return { ok: false, error: "Admin access required." };
  }
  if (typeof guruId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(guruId) || typeof included !== "boolean") {
    return { ok: false, error: "Invalid Guru selection." };
  }
  const { data: guru, error: readError } = await supabaseAdmin.from("gurus").select("*").eq("id", guruId).maybeSingle();
  if (readError || !guru) return { ok: false, error: "Guru not found." };
  if (included && !isHomepageCarouselGuruEligible(guru)) {
    return { ok: false, error: "Only active, public Gurus with a real profile photo can appear." };
  }
  const { error } = await supabaseAdmin.from("homepage_guru_carousel_overrides").upsert({
    guru_id: guruId,
    included,
    updated_at: new Date().toISOString(),
    updated_by: identity.id,
  }, { onConflict: "guru_id" });
  if (error) {
    console.error("Homepage carousel selection failed:", error.code);
    return { ok: false, error: "Unable to save selection. Please try again." };
  }
  revalidatePath("/");
  revalidatePath("/admin/gurus/homepage-carousel");
  return { ok: true, included };
}
