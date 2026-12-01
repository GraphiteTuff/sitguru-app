import { NextRequest } from "next/server";
import {
  galleryErrorResponse,
  galleryJson,
  galleryOptions,
  requireGalleryActor,
} from "@/lib/guru-gallery/http";
import { createUploadTicket } from "@/lib/guru-gallery/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function OPTIONS(request: NextRequest) {
  return galleryOptions(request);
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireGalleryActor(request);
    const body = (await request.json().catch(() => null)) as {
      mimeType?: unknown;
      fileSize?: unknown;
      fileName?: unknown;
      replacingItemId?: unknown;
    } | null;
    const ticket = await createUploadTicket({
      userId: actor.userId,
      email: actor.email,
      mimeType: String(body?.mimeType || ""),
      fileSize: Number(body?.fileSize),
      fileName: typeof body?.fileName === "string" ? body.fileName : null,
      replacingItemId: typeof body?.replacingItemId === "string" ? body.replacingItemId : null,
    });
    return galleryJson(request, ticket);
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}
