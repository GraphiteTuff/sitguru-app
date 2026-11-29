import { NextRequest } from "next/server";
import {
  galleryErrorResponse,
  galleryJson,
  galleryOptions,
  requireGalleryActor,
} from "@/lib/guru-gallery/http";
import { listOwnerGallery, registerGalleryUpload } from "@/lib/guru-gallery/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function OPTIONS(request: NextRequest) {
  return galleryOptions(request);
}

export async function GET(request: NextRequest) {
  try {
    const actor = await requireGalleryActor(request);
    const gallery = await listOwnerGallery(actor.userId, actor.email);
    return galleryJson(request, gallery);
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireGalleryActor(request);
    const body = (await request.json().catch(() => null)) as {
      storagePath?: unknown;
      caption?: unknown;
    } | null;
    const storagePath = String(body?.storagePath || "").trim();
    const item = await registerGalleryUpload({
      client: actor.client,
      userId: actor.userId,
      email: actor.email,
      storagePath,
      caption: body?.caption,
    });
    return galleryJson(request, { item }, 201);
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}
