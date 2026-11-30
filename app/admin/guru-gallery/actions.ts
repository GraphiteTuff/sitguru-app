"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/admin/access";
import { isAdminPathAllowedForModules } from "@/lib/admin/portal-areas";
import { GalleryError } from "@/lib/guru-gallery/http";
import { moderateGalleryItem } from "@/lib/guru-gallery/store";

const MODERATION_PATH = "/admin/guru-gallery";

function isNextRedirect(error: unknown) {
  return Boolean(
    error &&
      typeof error === "object" &&
      "digest" in error &&
      String((error as { digest?: string }).digest || "").startsWith("NEXT_REDIRECT"),
  );
}

function bounce(review: "approved" | "rejected" | "error", message: string): never {
  const params = new URLSearchParams({
    status: review === "error" ? "pending" : review,
    review,
    message,
  });
  redirect(`${MODERATION_PATH}?${params.toString()}`);
}

export async function moderateGuruGallery(formData: FormData) {
  const identity = await getAdminIdentity();
  if (!identity?.canAccessAdmin || !isAdminPathAllowedForModules(MODERATION_PATH, identity.modules)) {
    redirect("/admin/login");
  }

  const decision = formData.get("decision");
  if (decision !== "approved" && decision !== "rejected") {
    bounce("error", "Choose approve or reject.");
  }

  try {
    const result = await moderateGalleryItem({
      itemId: String(formData.get("id") || ""),
      adminId: identity.id,
      decision,
      note: formData.get("note"),
    });
    revalidatePath(MODERATION_PATH);
    if (result.slug) revalidatePath(`/guru/${result.slug}`);
    bounce(
      result.item.status === "approved" ? "approved" : "rejected",
      result.item.status === "approved"
        ? "Approved for the public profile."
        : "Sent back to the Guru with feedback.",
    );
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    const message = error instanceof GalleryError ? error.message : "We could not save that review.";
    bounce("error", message);
  }
}

export async function moderateGuruGalleryBulk(formData: FormData) {
  const identity = await getAdminIdentity();
  if (!identity?.canAccessAdmin || !isAdminPathAllowedForModules(MODERATION_PATH, identity.modules)) {
    redirect("/admin/login");
  }

  const ids = [...new Set(formData.getAll("ids").map((value) => String(value || "").trim()).filter(Boolean))].slice(0, 40);
  if (!ids.length) bounce("error", "Select pending media before approving a batch.");

  let approved = 0;
  try {
    for (const id of ids) {
      const result = await moderateGalleryItem({
        itemId: id,
        adminId: identity.id,
        decision: "approved",
        note: "Approved in a reviewed batch.",
        pendingOnly: true,
      });
      if (result.slug) revalidatePath(`/guru/${result.slug}`);
      approved += 1;
    }
    revalidatePath(MODERATION_PATH);
    bounce("approved", `Approved ${approved} pending ${approved === 1 ? "item" : "items"}.`);
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    revalidatePath(MODERATION_PATH);
    const message = error instanceof GalleryError ? error.message : "We could not approve that batch.";
    bounce("error", approved ? `${message} ${approved} already approved.` : message);
  }
}
