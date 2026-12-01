import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminIdentity } from "@/lib/admin/access";
import { isAdminPathAllowedForModules } from "@/lib/admin/portal-areas";
import { galleryErrorResponse, galleryJson, galleryOptions, GalleryError } from "@/lib/guru-gallery/http";
import type { GalleryStatus } from "@/lib/guru-gallery/policy";
import { listGalleryForModeration, moderateGalleryItem } from "@/lib/guru-gallery/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MODERATION_PATH = "/admin/guru-gallery";

async function requireGalleryModerator() {
  const identity = await getAdminIdentity();
  if (!identity?.canAccessAdmin || !isAdminPathAllowedForModules(MODERATION_PATH, identity.modules)) {
    throw new GalleryError(403, "Admin access required.");
  }
  return identity;
}

function moderationStatus(value: string | null): GalleryStatus | "all" {
  if (value === "approved" || value === "rejected" || value === "all") return value;
  return "pending";
}

export function OPTIONS(request: NextRequest) {
  return galleryOptions(request);
}

export async function GET(request: NextRequest) {
  try {
    await requireGalleryModerator();
    const status = moderationStatus(request.nextUrl.searchParams.get("status"));
    const items = await listGalleryForModeration(status);
    return galleryJson(request, { items });
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const identity = await requireGalleryModerator();
    const body = (await request.json().catch(() => null)) as {
      id?: unknown;
      decision?: unknown;
      note?: unknown;
    } | null;
    const decision = body?.decision === "approved" || body?.decision === "rejected" ? body.decision : null;
    if (!decision) throw new GalleryError(400, "Choose approve or reject.");
    const result = await moderateGalleryItem({
      itemId: String(body?.id || ""),
      adminId: identity.id,
      decision,
      note: body?.note,
    });
    revalidatePath(MODERATION_PATH);
    if (result.slug) revalidatePath(`/guru/${result.slug}`);
    return galleryJson(request, result);
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}
