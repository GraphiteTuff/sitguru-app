import { NextRequest } from "next/server";
import {
  galleryErrorResponse,
  galleryJson,
  galleryOptions,
  requireGalleryActor,
} from "@/lib/guru-gallery/http";
import { reorderGallery } from "@/lib/guru-gallery/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function OPTIONS(request: NextRequest) {
  return galleryOptions(request);
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireGalleryActor(request);
    const body = (await request.json().catch(() => null)) as { orderedIds?: unknown } | null;
    const orderedIds = Array.isArray(body?.orderedIds)
      ? body.orderedIds.map((id) => String(id || ""))
      : [];
    const gallery = await reorderGallery({
      client: actor.client,
      userId: actor.userId,
      email: actor.email,
      orderedIds,
    });
    return galleryJson(request, gallery);
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}
