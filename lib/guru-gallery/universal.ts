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

export function getPublicGuruPhotoUrl(guru: {
  profile_photo_url?: string | null;
  photo_url?: string | null;
  avatar_url?: string | null;
  image_url?: string | null;
}) {
  const candidates = [guru.profile_photo_url, guru.photo_url, guru.avatar_url, guru.image_url];
  return candidates.find(isUsablePublicPhotoUrl)?.trim() || "";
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

export type UniversalSlotPhoto = {
  id: string;
  url?: string | null;
  status?: string | null;
  isCover?: boolean;
};

/**
 * Unique photo count for the universal gallery.
 * The primary occupies a slot. A featured gallery photo is the same slot when a
 * primary URL is already present. Legacy URLs that match the primary are skipped.
 */
export function countUniversalPhotoSlots(input: {
  primaryUrl?: string | null;
  galleryPhotos?: UniversalSlotPhoto[] | null;
  legacyUrls?: Array<string | null | undefined> | null;
}) {
  const seen = new Set<string>();
  const active = (input.galleryPhotos || []).filter((item) => item.status !== "rejected");
  const primaryUsable = isUsablePublicPhotoUrl(input.primaryUrl);

  if (primaryUsable) {
    seen.add(normalizePhotoIdentity(input.primaryUrl));
  }

  for (const item of active) {
    if (primaryUsable && item.isCover) continue;
    const key =
      item.url && isUsablePublicPhotoUrl(item.url)
        ? normalizePhotoIdentity(item.url)
        : `gallery:${item.id}`;
    seen.add(key);
  }

  for (const url of input.legacyUrls || []) {
    if (!isUsablePublicPhotoUrl(url)) continue;
    seen.add(normalizePhotoIdentity(url));
  }

  return {
    used: seen.size,
    atCap: seen.size >= UNIVERSAL_PUBLIC_PHOTO_LIMIT,
  };
}

/**
 * Build the ordered universal photo set for Find Care cards and public profiles.
 * Primary avatar is always included first when present, then approved gallery photos,
 * deduped by URL identity, capped at UNIVERSAL_PUBLIC_PHOTO_LIMIT.
 */
export function buildUniversalPhotoSlides(input: {
  primaryUrl?: string | null;
  galleryItems?: GalleryPhotoLike[] | null;
  legacyUrls?: Array<string | null | undefined> | null;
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

  const primaryUsable = isUsablePublicPhotoUrl(input.primaryUrl);
  if (primaryUsable) {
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
      // The featured gallery file is the same portrait as the synced primary URL.
      if (primaryUsable && item.isCover) return false;
      // Public API items are already approved; owner rows may include status.
      return !item.status || item.status === "approved";
    })
    .sort(comparePublicPhotos);

  for (const item of photos) {
    push({
      id: item.id,
      url: String(item.playbackUrl),
      caption: item.caption || "",
      isPrimary: Boolean(item.isCover) && !primaryUsable,
    });
  }

  for (const [index, url] of (input.legacyUrls || []).entries()) {
    if (!isUsablePublicPhotoUrl(url)) continue;
    push({
      id: `legacy-${index}`,
      url: String(url).trim(),
      caption: "",
    });
  }

  return slides;
}
