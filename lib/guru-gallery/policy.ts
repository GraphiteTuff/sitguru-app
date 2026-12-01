import {
  isPubliclyVisibleGuruProfile,
  type GuruPublicVisibilityFields,
} from "@/lib/gurus/public-visibility";
import { isRemovedGuruAccount } from "@/lib/gurus/removed-account";

export const GALLERY_BUCKET = "guru-life-gallery";
/** Life with Pets photograph cap. The profile photo is separate and is not counted. */
export const MAX_GALLERY_PHOTOS = 20;
/** Find Care cards show a focused subset. The public Life with Pets section shows every approved item. */
export const UNIVERSAL_PUBLIC_PHOTO_LIMIT = 10;

export const PHOTO_CAP_MESSAGE = `Life with Pets holds up to ${MAX_GALLERY_PHOTOS} photos. Delete one to add another.`;
export const MAX_GALLERY_VIDEOS = 5;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_CAPTION_LENGTH = 180;
export const MAX_MODERATION_NOTE_LENGTH = 500;
export const SIGNED_URL_SECONDS = 60 * 60 * 6;
export const PRIMARY_PUBLIC_BUCKET = "profile-photos";

const PHOTO_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);
const VIDEO_MIME = new Set(["video/mp4", "video/quicktime", "video/webm"]);

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

export type GalleryKind = "photo" | "video";
export type GalleryStatus = "pending" | "approved" | "rejected";

const PUBLISHED_PROFILE_STATUSES = new Set(["public", "visible", "visible_setup_in_progress"]);

export function isPublishedGuruGalleryProfile(profile: GuruPublicVisibilityFields) {
  const publicStatus = String(profile.public_status || "").trim().toLowerCase();
  return (
    !isRemovedGuruAccount(profile) &&
    publicStatus !== "suppressed" &&
    profile.is_public !== false &&
    profile.is_public_visible !== false &&
    isPubliclyVisibleGuruProfile(profile) &&
    (profile.is_public === true ||
      profile.is_public_visible === true ||
      PUBLISHED_PROFILE_STATUSES.has(publicStatus))
  );
}

export type GallerySortable = {
  id: string;
  mediaKind: GalleryKind;
  status: GalleryStatus;
  isCover: boolean;
  sortOrder: number;
  createdAt: string;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}

export function normalizeMimeType(value: unknown) {
  return String(value || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
}

export function kindForMime(mimeType: string): GalleryKind | null {
  if (PHOTO_MIME.has(mimeType)) return "photo";
  if (VIDEO_MIME.has(mimeType)) return "video";
  return null;
}

export function extensionForMime(mimeType: string) {
  return EXTENSION_BY_MIME[mimeType] || null;
}

export function mimeFromExtension(extension: string) {
  const normalized = extension.toLowerCase();
  const match = Object.entries(EXTENSION_BY_MIME).find(([, value]) => value === normalized);
  return match?.[0] || null;
}

export function maxBytesForKind(kind: GalleryKind) {
  return kind === "photo" ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES;
}

export function sanitizeCaption(value: unknown) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_CAPTION_LENGTH);
}

export function sanitizeModerationNote(value: unknown) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_MODERATION_NOTE_LENGTH);
}

export function galleryStoragePath(userId: string, mimeType: string) {
  const extension = extensionForMime(mimeType);
  if (!isUuid(userId) || !extension) return null;
  return `${userId}/${crypto.randomUUID()}.${extension}`;
}

export function isOwnerStoragePath(userId: string, storagePath: string, mimeType: string) {
  const extension = extensionForMime(mimeType);
  if (!extension || !isUuid(userId)) return false;
  if (storagePath.includes("..") || storagePath.includes("\\")) return false;
  const [folder, file] = storagePath.split("/");
  if (!file || storagePath.split("/").length !== 2) return false;
  if (folder !== userId) return false;
  const match = new RegExp(`^([0-9a-f-]{36})\\.${extension}$`, "i").exec(file);
  return Boolean(match && isUuid(match[1]));
}

export function activeCount(items: GallerySortable[], kind: GalleryKind) {
  return items.filter((item) => item.mediaKind === kind && item.status !== "rejected").length;
}

export function additionError(items: GallerySortable[], kind: GalleryKind) {
  const used = activeCount(items, kind);
  const max = kind === "photo" ? MAX_GALLERY_PHOTOS : MAX_GALLERY_VIDEOS;
  if (used >= max) {
    return kind === "photo"
      ? PHOTO_CAP_MESSAGE
      : "Life with Pets holds up to 5 videos. Delete one to add another.";
  }
  return null;
}

export function compareGalleryItems(left: GallerySortable, right: GallerySortable) {
  const cover = Number(right.isCover && right.mediaKind === "photo") - Number(left.isCover && left.mediaKind === "photo");
  if (cover) return cover;
  if (left.sortOrder !== right.sortOrder) return left.sortOrder - right.sortOrder;
  return left.createdAt.localeCompare(right.createdAt);
}

export function visiblePublicItems<T extends GallerySortable>(items: T[]) {
  return items.filter((item) => item.status === "approved").sort(compareGalleryItems);
}

/** Approved photos only, cover first, capped for universal public surfaces. */
export function universalPublicPhotos<T extends GallerySortable>(items: T[]) {
  return visiblePublicItems(items)
    .filter((item) => item.mediaKind === "photo")
    .slice(0, UNIVERSAL_PUBLIC_PHOTO_LIMIT);
}

export function assignSortOrders(currentIds: string[], orderedIds: string[]) {
  if (orderedIds.length !== currentIds.length) return null;
  if (new Set(orderedIds).size !== orderedIds.length) return null;
  const current = new Set(currentIds);
  if (!orderedIds.every((id) => current.has(id))) return null;
  return orderedIds.map((id, sortOrder) => ({ id, sortOrder }));
}

export function friendlyGalleryError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || "");
  if (message.includes("20 photos") || message.includes("10 photos") || /up to \d+ photos/i.test(message)) {
    return PHOTO_CAP_MESSAGE;
  }
  if (message.includes("5 videos")) {
    return "Life with Pets holds up to 5 videos. Delete one to add another.";
  }
  if (message.includes("8MB")) return "Photos must be 8MB or smaller.";
  if (message.includes("starts as pending")) {
    return "New photos and videos stay pending until SitGuru approves them.";
  }
  if (message.includes("only caption, order, and cover")) {
    return "You can edit the caption, order, and featured photograph.";
  }
  return "";
}
