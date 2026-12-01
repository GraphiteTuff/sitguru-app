import { NextRequest } from "next/server";
import { galleryErrorResponse, galleryJson, galleryOptions } from "@/lib/guru-gallery/http";
import { isUuid } from "@/lib/guru-gallery/policy";
import { listApprovedGuruGallery, listApprovedGuruGalleryBySlug } from "@/lib/guru-gallery/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function OPTIONS(request: NextRequest) {
  return galleryOptions(request);
}

export async function GET(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get("slug") || "";
    const guruId = request.nextUrl.searchParams.get("guruId") || "";
    if (slug) {
      const result = await listApprovedGuruGalleryBySlug(slug);
      return galleryJson(request, result);
    }
    if (isUuid(guruId)) {
      const items = await listApprovedGuruGallery(guruId);
      return galleryJson(request, { items });
    }
    return galleryJson(request, { error: "A Guru profile is required." }, 400);
  } catch (error) {
    return galleryErrorResponse(request, error);
  }
}
