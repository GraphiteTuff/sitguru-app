import { NextRequest } from "next/server";
import {
  galleryErrorResponse,
  galleryJson,
  galleryOptions,
  requireGalleryActor,
} from "@/lib/guru-gallery/http";
import { deleteGalleryItem, updateGalleryItem } from "@/lib/guru-gallery/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export function OPTIONS(request: NextRequest) {
  return galleryOptions(request);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const actor = await requireGalleryActor(request);
    const { id } = await context.params;
    const body = (await request.json().catch(() => null)) as {
      caption?: unknown;
      isCover?: unknown;
    } | null;
    const item = await updateGalleryItem({
      client: actor.client,
      userId: actor.userId,
      email: actor.email,
      itemId: id,
      caption: body && "caption" in body ? body.caption : undefined,
      isCover: typeof body?.isCover === "boolean" ? body.isCover : undefined,
    });
    return galleryJson(request, { item });
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const actor = await requireGalleryActor(request);
    const { id } = await context.params;
    const result = await deleteGalleryItem({
      client: actor.client,
      userId: actor.userId,
      email: actor.email,
      itemId: id,
    });
    return galleryJson(request, result);
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}
