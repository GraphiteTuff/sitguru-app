import { UNIVERSAL_PUBLIC_PHOTO_LIMIT } from "@/lib/guru-gallery/policy";

export type UniversalPhotoSlide = {
  id: string;
  url: string;
  caption?: string;
  isPrimary?: boolean;
  lazy?: boolean;
};

const PLACEHOLDER_PATTERNS = [
  "sitguru-logo",
  "sitguru-admin-avatar",
  "sitguru-message-avatar",
  "/images/demo/",
  "placeholder",
];

/** Normalize URL for dedupe (strip query/hash, lowercase host). */
export function normalizePhotoIdentity(url: string | null | undefined) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return `${parsed.origin}${parsed.pathname}`.toLowerCase();
  } catch {
    return raw.split("?")[0].split("#")[0].toLowerCase();
  }
}

export function isUsablePublicPhotoUrl(url: string | null | undefined) {
  const value = String(url || "").trim();
  if (!value) return false;
  if (!/^https?:\/\//i.test(value) && !value.startsWith("/")) return false;
  const lower = value.toLowerCase();
  return !PLACEHOLDER_PATTERNS.some((pattern) => lower.includes(pattern));
}

/** Accepts owner rows or public API items (status may be omitted when already approved). */
export type GalleryPhotoLike = {
  id: string;
  mediaKind: "photo" | "video";
  playbackUrl?: string;
  caption?: string;
  isCover?: boolean;
  sortOrder?: number;
  createdAt?: string;
  status?: string;
};

function comparePublicPhotos(left: GalleryPhotoLike, right: GalleryPhotoLike) {
  const cover = Number(Boolean(right.isCover)) - Number(Boolean(left.isCover));
  if (cover) return cover;
  const leftOrder = Number(left.sortOrder || 0);
  const rightOrder = Number(right.sortOrder || 0);
  if (leftOrder !== rightOrder) return leftOrder - rightOrder;
  return String(left.createdAt || "").localeCompare(String(right.createdAt || ""));
}

/**
 * Build the ordered universal photo set for Find Care cards and public profiles.
 * Primary avatar is always included first when present, then approved gallery photos,
 * deduped by URL identity, capped at UNIVERSAL_PUBLIC_PHOTO_LIMIT.
 */
export function buildUniversalPhotoSlides(input: {
  primaryUrl?: string | null;
  galleryItems?: GalleryPhotoLike[] | null;
  limit?: number;
}): UniversalPhotoSlide[] {
  const limit = Math.max(1, Math.min(input.limit ?? UNIVERSAL_PUBLIC_PHOTO_LIMIT, UNIVERSAL_PUBLIC_PHOTO_LIMIT));
  const slides: UniversalPhotoSlide[] = [];
  const seen = new Set<string>();

  const push = (slide: UniversalPhotoSlide) => {
    if (slides.length >= limit) return;
    const key = normalizePhotoIdentity(slide.url);
    if (!key || seen.has(key) || !isUsablePublicPhotoUrl(slide.url)) return;
    seen.add(key);
    slides.push({
      ...slide,
      lazy: slides.length > 0,
    });
  };

  if (isUsablePublicPhotoUrl(input.primaryUrl)) {
    push({
      id: "primary",
      url: String(input.primaryUrl).trim(),
      isPrimary: true,
      caption: "Primary photo",
    });
  }

  const photos = (input.galleryItems || [])
    .filter((item) => {
      if (item.mediaKind !== "photo" || !item.playbackUrl) return false;
      // Public API items are already approved; owner rows may include status.
      return !item.status || item.status === "approved";
    })
    .sort(comparePublicPhotos);

  for (const item of photos) {
    push({
      id: item.id,
      url: String(item.playbackUrl),
      caption: item.caption || "",
      isPrimary: Boolean(item.isCover),
    });
  }

  return slides;
}
