import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { loadGuruProfileForUser } from "@/lib/gurus/load-guru-profile-for-user";
import { getGuruProfilePhotoUrl } from "@/lib/gurus/profile-photo";
import {
  isPubliclyVisibleGuruProfile,
  type GuruPublicVisibilityFields,
} from "@/lib/gurus/public-visibility";
import { GalleryError } from "@/lib/guru-gallery/http";
import {
  GALLERY_BUCKET,
  MAX_GALLERY_PHOTOS,
  MAX_GALLERY_VIDEOS,
  PHOTO_CAP_MESSAGE,
  PRIMARY_PUBLIC_BUCKET,
  SIGNED_URL_SECONDS,
  activeCount,
  additionError,
  assignSortOrders,
  compareGalleryItems,
  extensionForMime,
  friendlyGalleryError,
  galleryStoragePath,
  isOwnerStoragePath,
  isUuid,
  kindForMime,
  maxBytesForKind,
  mimeFromExtension,
  normalizeMimeType,
  sanitizeCaption,
  sanitizeModerationNote,
  visiblePublicItems,
  type GalleryKind,
  type GalleryStatus,
} from "@/lib/guru-gallery/policy";
import {
  buildUniversalPhotoSlides,
  countUniversalPhotoSlots,
  type UniversalPhotoSlide,
} from "@/lib/guru-gallery/universal";
import { sanitizeGalleryPhoto } from "@/lib/guru-gallery/image-sanitize";
import type { GalleryItem, PublicGalleryItem } from "@/lib/guru-gallery/types";

type GalleryRow = {
  id: string;
  guru_id: string;
  user_id: string;
  media_kind: GalleryKind;
  caption: string | null;
  storage_bucket: string;
  storage_path: string;
  mime_type: string;
  file_name: string | null;
  file_size: number;
  sort_order: number;
  is_cover: boolean;
  status: GalleryStatus;
  moderation_note: string | null;
  moderated_at: string | null;
  created_at: string;
};

const GALLERY_COLUMNS =
  "id,guru_id,user_id,media_kind,caption,storage_bucket,storage_path,mime_type,file_name,file_size,sort_order,is_cover,status,moderation_note,moderated_at,created_at";

function asRow(value: unknown): GalleryRow | null {
  if (!value || typeof value !== "object") return null;
  const row = value as GalleryRow;
  if (!row.id || !row.storage_path || !row.media_kind) return null;
  return row;
}

function sortable(row: GalleryRow) {
  return {
    id: row.id,
    mediaKind: row.media_kind,
    status: row.status,
    isCover: row.is_cover,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

async function signPaths(paths: string[]) {
  const urls = new Map<string, string>();
  if (!paths.length) return urls;
  const { data, error } = await supabaseAdmin.storage
    .from(GALLERY_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (error || !data) return urls;
  data.forEach((entry, index) => {
    if (!entry.signedUrl) return;
    urls.set(paths[index], entry.signedUrl);
    if (entry.path) urls.set(entry.path, entry.signedUrl);
  });
  return urls;
}

function toItem(row: GalleryRow, playbackUrl: string): GalleryItem {
  return {
    id: row.id,
    guruId: row.guru_id,
    userId: row.user_id,
    mediaKind: row.media_kind,
    caption: row.caption || "",
    mimeType: row.mime_type,
    fileName: row.file_name,
    fileSize: row.file_size,
    sortOrder: row.sort_order,
    isCover: row.is_cover,
    status: row.status,
    moderationNote: row.moderation_note || "",
    moderatedAt: row.moderated_at,
    createdAt: row.created_at,
    playbackUrl,
  };
}

function toPublicItem(item: GalleryItem): PublicGalleryItem {
  return {
    id: item.id,
    mediaKind: item.mediaKind,
    caption: item.caption,
    isCover: item.isCover,
    sortOrder: item.sortOrder,
    playbackUrl: item.playbackUrl,
    mimeType: item.mimeType,
  };
}

async function hydrate(rows: GalleryRow[]) {
  const urls = await signPaths(rows.map((row) => row.storage_path));
  return rows
    .map((row) => toItem(row, urls.get(row.storage_path) || ""))
    .sort(compareGalleryItems);
}

function throwGalleryWriteError(error: { message?: string } | null): never {
  const friendly = friendlyGalleryError(error?.message || "");
  throw new GalleryError(400, friendly || "We could not save that Life with Pets update.");
}

export async function ownedGuru(userId: string, email?: string | null) {
  const guru = await loadGuruProfileForUser(userId, email);
  const guruId = String(guru?.id || "");
  if (!isUuid(guruId)) {
    throw new GalleryError(403, "Finish your Guru profile before adding Life with Pets media.");
  }
  return {
    id: guruId,
    slug: String(guru?.slug || ""),
    name: String(guru?.full_name || guru?.display_name || guru?.name || "Guru"),
  };
}

async function listRowsForUser(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("guru_gallery_items")
    .select(GALLERY_COLUMNS)
    .eq("user_id", userId)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Life with Pets owner query failed", error);
    throw new GalleryError(500, "We could not load your Life with Pets gallery.");
  }
  return (data || []).map(asRow).filter((row): row is GalleryRow => Boolean(row));
}

async function loadLegacyPhotoUrls(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("profile_media")
    .select("file_url,kind")
    .eq("user_id", userId)
    .in("kind", ["gallery", "cover"]);
  if (error) {
    console.error("Legacy profile photo query failed", error);
    return [] as string[];
  }
  return (data || [])
    .map((row) => String(row.file_url || "").trim())
    .filter(Boolean);
}

async function loadUniversalSlots(userId: string, guruId: string, rows?: GalleryRow[]) {
  const galleryRows = rows || (await listRowsForUser(userId));
  const [guruResult, legacyUrls] = await Promise.all([
    supabaseAdmin
      .from("gurus")
      .select("profile_photo_url,photo_url,avatar_url,image_url")
      .eq("id", guruId)
      .maybeSingle(),
    loadLegacyPhotoUrls(userId),
  ]);
  const guru = guruResult.error
    ? (
        await supabaseAdmin
          .from("gurus")
          .select("profile_photo_url,photo_url,avatar_url")
          .eq("id", guruId)
          .maybeSingle()
      ).data
    : guruResult.data;
  return countUniversalPhotoSlots({
    primaryUrl: getGuruProfilePhotoUrl(guru),
    galleryPhotos: galleryRows
      .filter((row) => row.media_kind === "photo")
      .map((row) => ({
        id: row.id,
        status: row.status,
        isCover: row.is_cover,
      })),
    legacyUrls,
  });
}

export async function listOwnerGallery(userId: string, email?: string | null) {
  const guru = await ownedGuru(userId, email);
  const rows = await listRowsForUser(userId);
  const items = await hydrate(rows);
  const slots = await loadUniversalSlots(userId, guru.id, rows);
  return {
    items,
    limits: {
      photos: { used: slots.used, max: MAX_GALLERY_PHOTOS },
      videos: { used: activeCount(items, "video"), max: MAX_GALLERY_VIDEOS },
    },
  };
}

async function readStoredObjectOnce(storagePath: string) {
  const [folder, name] = storagePath.split("/");
  const { data, error } = await supabaseAdmin.storage.from(GALLERY_BUCKET).list(folder, {
    limit: 1000,
    search: name,
  });
  if (error) return null;
  const match = (data || []).find((entry) => entry.name === name);
  if (!match) return null;
  const metadata = (match.metadata || {}) as { size?: number; mimetype?: string; contentLength?: number };
  const extension = name.split(".").pop() || "";
  const mime =
    kindForMime(normalizeMimeType(metadata.mimetype))
      ? normalizeMimeType(metadata.mimetype)
      : mimeFromExtension(extension);
  return {
    size: Number(metadata.size || metadata.contentLength || 0),
    mime: mime || "",
  };
}

async function readStoredObject(storagePath: string) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const stored = await readStoredObjectOnce(storagePath);
    if (stored?.size && stored.mime) return stored;
    await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
  }
  return readStoredObjectOnce(storagePath);
}

export async function createUploadTicket(input: {
  userId: string;
  email?: string | null;
  mimeType: string;
  fileSize: number;
  fileName?: string | null;
  replacingItemId?: string | null;
}) {
  const guru = await ownedGuru(input.userId, input.email);
  const mimeType = normalizeMimeType(input.mimeType);
  const kind = kindForMime(mimeType);
  const fileSize = Number(input.fileSize);
  if (!kind || !extensionForMime(mimeType)) {
    throw new GalleryError(
      400,
      "Use a JPG, PNG, WEBP, or HEIC photo or an MP4, MOV, or WEBM video.",
    );
  }
  if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > maxBytesForKind(kind)) {
    throw new GalleryError(
      400,
      kind === "photo" ? "Photos must be 8MB or smaller." : "Videos must be 50MB or smaller.",
    );
  }
  const rows = await listRowsForUser(input.userId);
  const replacingId = String(input.replacingItemId || "").trim();
  if (replacingId) {
    const target = rows.find((row) => row.id === replacingId);
    if (!target || target.media_kind !== "photo" || kind !== "photo") {
      throw new GalleryError(404, "Choose a gallery photo to replace.");
    }
  } else if (kind === "photo") {
    const slots = await loadUniversalSlots(input.userId, guru.id, rows);
    if (slots.atCap) throw new GalleryError(400, PHOTO_CAP_MESSAGE);
  } else {
    const limitError = additionError(rows.map(sortable), kind);
    if (limitError) throw new GalleryError(400, limitError);
  }

  const storagePath = galleryStoragePath(input.userId, mimeType);
  if (!storagePath) throw new GalleryError(400, "We could not prepare that upload.");
  const { data, error } = await supabaseAdmin.storage.from(GALLERY_BUCKET).createSignedUploadUrl(storagePath);
  if (error || !data?.token) {
    console.error("Life with Pets upload ticket failed", error);
    throw new GalleryError(500, "We could not start that upload.");
  }
  return {
    bucket: GALLERY_BUCKET,
    path: storagePath,
    token: data.token,
    mediaKind: kind,
    guruId: guru.id,
    fileName: String(input.fileName || "").slice(0, 180),
  };
}

export async function registerGalleryUpload(input: {
  client: SupabaseClient;
  userId: string;
  email?: string | null;
  storagePath: string;
  caption?: unknown;
}) {
  const guru = await ownedGuru(input.userId, input.email);
  const existing = await listRowsForUser(input.userId);
  const already = existing.find((row) => row.storage_path === input.storagePath);
  if (already) {
    const [item] = await hydrate([already]);
    return item;
  }

  const stored = await readStoredObject(input.storagePath);
  const mimeType = stored?.mime || "";
  const kind = kindForMime(mimeType);
  if (!stored || !kind || !isOwnerStoragePath(input.userId, input.storagePath, mimeType)) {
    throw new GalleryError(400, "That file is not ready to add. Upload it again.");
  }
  if (stored.size <= 0 || stored.size > maxBytesForKind(kind)) {
    await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
    throw new GalleryError(
      400,
      kind === "photo" ? "Photos must be 8MB or smaller." : "Videos must be 50MB or smaller.",
    );
  }
  if (kind === "photo") {
    const slots = await loadUniversalSlots(input.userId, guru.id, existing);
    if (slots.atCap) {
      await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
      throw new GalleryError(400, PHOTO_CAP_MESSAGE);
    }
  } else {
    const limitError = additionError(existing.map(sortable), kind);
    if (limitError) {
      await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
      throw new GalleryError(400, limitError);
    }
  }

  let finalPath = input.storagePath;
  let finalMime = mimeType;
  let finalSize = stored.size;

  // Re-validate and optimize photos: decode, strip EXIF/GPS, convert HEIC when possible.
  if (kind === "photo") {
    const { data: blob, error: downloadError } = await supabaseAdmin.storage
      .from(GALLERY_BUCKET)
      .download(input.storagePath);
    if (downloadError || !blob) {
      await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
      throw new GalleryError(400, "That photo is not ready to add. Upload it again.");
    }
    try {
      const sanitized = await sanitizeGalleryPhoto(new Uint8Array(await blob.arrayBuffer()));
      const optimizedPath = `${input.userId}/${crypto.randomUUID()}.${sanitized.extension}`;
      const { error: rewriteError } = await supabaseAdmin.storage
        .from(GALLERY_BUCKET)
        .upload(optimizedPath, sanitized.bytes, {
          contentType: sanitized.mime,
          upsert: false,
        });
      if (rewriteError) {
        await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
        throw new GalleryError(400, "We could not optimize that photo. Try a JPG or PNG.");
      }
      await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
      finalPath = optimizedPath;
      finalMime = sanitized.mime;
      finalSize = sanitized.bytes.byteLength;
    } catch (sanitizeError) {
      await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
      const message =
        sanitizeError instanceof Error ? sanitizeError.message : "That file is not a valid photo.";
      throw new GalleryError(400, message);
    }
  }

  const sortOrder = existing.reduce((max, row) => Math.max(max, row.sort_order), -1) + 1;
  const makePrimary = kind === "photo" && activeCount(existing.map(sortable), "photo") === 0;
  const { data, error } = await input.client
    .from("guru_gallery_items")
    .insert({
      guru_id: guru.id,
      user_id: input.userId,
      media_kind: kind,
      caption: sanitizeCaption(input.caption),
      storage_bucket: GALLERY_BUCKET,
      storage_path: finalPath,
      mime_type: finalMime,
      file_name: finalPath.split("/").pop() || null,
      file_size: finalSize,
      sort_order: sortOrder,
      is_cover: makePrimary,
      status: "pending",
    })
    .select(GALLERY_COLUMNS)
    .single();

  if (error || !data) {
    await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([finalPath]);
    throwGalleryWriteError(error);
  }
  const [item] = await hydrate([asRow(data)!]);
  return item;
}

/**
 * Swap the file behind an existing photo. The row id, caption, and order stay.
 * Content returns to pending review. The previous object is removed only after
 * the row points at the optimized replacement.
 */
export async function replaceGalleryUpload(input: {
  userId: string;
  email?: string | null;
  itemId: string;
  storagePath: string;
}) {
  await ownedGuru(input.userId, input.email);
  const { row } = await ownedRow(input.userId, input.itemId);
  if (row.media_kind !== "photo") {
    throw new GalleryError(400, "Replace a photo, or delete the video and add a new one.");
  }
  if (row.storage_path === input.storagePath) {
    const [item] = await hydrate([row]);
    return item;
  }

  const stored = await readStoredObject(input.storagePath);
  const mimeType = stored?.mime || "";
  if (!stored || kindForMime(mimeType) !== "photo" || !isOwnerStoragePath(input.userId, input.storagePath, mimeType)) {
    throw new GalleryError(400, "That replacement is not ready. Upload it again.");
  }

  const { data: blob, error: downloadError } = await supabaseAdmin.storage
    .from(GALLERY_BUCKET)
    .download(input.storagePath);
  if (downloadError || !blob) {
    await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
    throw new GalleryError(400, "That replacement is not ready. Upload it again.");
  }

  let optimizedPath = "";
  let sanitized;
  try {
    sanitized = await sanitizeGalleryPhoto(new Uint8Array(await blob.arrayBuffer()));
  } catch (error) {
    await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
    const message = error instanceof Error ? error.message : "That file is not a valid photo.";
    throw new GalleryError(400, message);
  }

  optimizedPath = `${input.userId}/${crypto.randomUUID()}.${sanitized.extension}`;
  const { error: rewriteError } = await supabaseAdmin.storage
    .from(GALLERY_BUCKET)
    .upload(optimizedPath, sanitized.bytes, {
      contentType: sanitized.mime,
      upsert: false,
    });
  if (rewriteError) {
    await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([input.storagePath]);
    throw new GalleryError(400, "We could not optimize that photo. Try a JPG or PNG.");
  }

  const { data, error } = await supabaseAdmin
    .from("guru_gallery_items")
    .update({
      storage_path: optimizedPath,
      mime_type: sanitized.mime,
      file_name: optimizedPath.split("/").pop() || null,
      file_size: sanitized.bytes.byteLength,
      status: "pending",
      moderation_note: "",
      moderated_by: null,
      moderated_at: null,
    })
    .eq("id", row.id)
    .eq("user_id", input.userId)
    .select(GALLERY_COLUMNS)
    .single();
  if (error || !data) {
    await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([optimizedPath, input.storagePath]);
    throwGalleryWriteError(error);
  }

  await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([row.storage_path, input.storagePath]);
  const updated = asRow(data)!;
  const [item] = await hydrate([updated]);
  return item;
}

async function ownedRow(userId: string, itemId: string) {
  if (!isUuid(itemId)) throw new GalleryError(404, "That gallery item was not found.");
  const rows = await listRowsForUser(userId);
  const row = rows.find((item) => item.id === itemId);
  if (!row) throw new GalleryError(404, "That gallery item was not found.");
  return { row, rows };
}

/**
 * Copy an approved gallery photo into the public profile-photos bucket and
 * sync gurus + profiles avatar fields so Find Care / booking / dashboards update.
 */
async function syncPrimaryProfilePhoto(row: GalleryRow) {
  if (row.media_kind !== "photo") return null;
  const { data: blob, error: downloadError } = await supabaseAdmin.storage
    .from(GALLERY_BUCKET)
    .download(row.storage_path);
  if (downloadError || !blob) {
    console.error("Primary photo download failed", downloadError);
    return null;
  }
  const input = new Uint8Array(await blob.arrayBuffer());
  let sanitized;
  try {
    sanitized = await sanitizeGalleryPhoto(input);
  } catch (error) {
    console.error("Primary photo sanitize failed", error);
    return null;
  }
  const publicPath = `${row.user_id}/primary-${row.id}.${sanitized.extension}`;
  const { error: uploadError } = await supabaseAdmin.storage
    .from(PRIMARY_PUBLIC_BUCKET)
    .upload(publicPath, sanitized.bytes, {
      contentType: sanitized.mime,
      upsert: true,
      cacheControl: "3600",
    });
  if (uploadError) {
    // Fallback bucket used by older profile uploads.
    const fallback = await supabaseAdmin.storage.from("guru-photos").upload(publicPath, sanitized.bytes, {
      contentType: sanitized.mime,
      upsert: true,
      cacheControl: "3600",
    });
    if (fallback.error) {
      console.error("Primary photo public upload failed", uploadError, fallback.error);
      return null;
    }
    const { data: publicData } = supabaseAdmin.storage.from("guru-photos").getPublicUrl(publicPath);
    await applyPrimaryPhotoFields(row, publicData.publicUrl);
    return publicData.publicUrl;
  }
  const { data: publicData } = supabaseAdmin.storage
    .from(PRIMARY_PUBLIC_BUCKET)
    .getPublicUrl(publicPath);
  await applyPrimaryPhotoFields(row, publicData.publicUrl);
  return publicData.publicUrl;
}

async function applyPrimaryPhotoFields(row: GalleryRow, publicUrl: string) {
  const timestamp = new Date().toISOString();
  const guruPatch = {
    profile_photo_url: publicUrl,
    photo_url: publicUrl,
    avatar_url: publicUrl,
    image_url: publicUrl,
    updated_at: timestamp,
  };
  const { error: guruError } = await supabaseAdmin
    .from("gurus")
    .update(guruPatch)
    .eq("id", row.guru_id);
  if (guruError) console.error("Primary guru photo sync failed", guruError);

  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .update({
      avatar_url: publicUrl,
      profile_photo_url: publicUrl,
      updated_at: timestamp,
    })
    .eq("id", row.user_id);
  if (profileError) {
    // Some deployments use user_id instead of id on profiles.
    await supabaseAdmin
      .from("profiles")
      .update({
        avatar_url: publicUrl,
        profile_photo_url: publicUrl,
        updated_at: timestamp,
      })
      .eq("user_id", row.user_id);
  }
}

export async function updateGalleryItem(input: {
  client: SupabaseClient;
  userId: string;
  email?: string | null;
  itemId: string;
  caption?: unknown;
  isCover?: boolean;
}) {
  await ownedGuru(input.userId, input.email);
  const { row } = await ownedRow(input.userId, input.itemId);
  const patch: { caption?: string; is_cover?: boolean } = {};
  if (input.caption !== undefined) patch.caption = sanitizeCaption(input.caption);
  if (input.isCover !== undefined) {
    if (input.isCover && row.media_kind !== "photo") {
      throw new GalleryError(400, "Choose a photo as the primary.");
    }
    if (input.isCover && row.status === "rejected") {
      throw new GalleryError(400, "Replace a rejected photo before making it the primary.");
    }
    patch.is_cover = input.isCover;
  }
  if (!Object.keys(patch).length) {
    const [item] = await hydrate([row]);
    return item;
  }

  const captionChanged =
    patch.caption !== undefined && patch.caption !== (row.caption || "");
  // Caption edits on approved media return to pending for SitGuru re-review.
  // Owners cannot change status themselves — use the service role for that reset only.
  if (captionChanged && row.status === "approved") {
    const { data, error } = await supabaseAdmin
      .from("guru_gallery_items")
      .update({
        ...patch,
        status: "pending",
        moderation_note: "",
        moderated_by: null,
        moderated_at: null,
      })
      .eq("id", row.id)
      .eq("user_id", input.userId)
      .select(GALLERY_COLUMNS)
      .single();
    if (error || !data) throwGalleryWriteError(error);
    const updated = asRow(data)!;
    if (patch.is_cover) {
      // Featured flag can stay; public sync waits until re-approval.
    }
    const [item] = await hydrate([updated]);
    return item;
  }

  const { data, error } = await input.client
    .from("guru_gallery_items")
    .update(patch)
    .eq("id", row.id)
    .eq("user_id", input.userId)
    .select(GALLERY_COLUMNS)
    .single();
  if (error || !data) throwGalleryWriteError(error);
  const updated = asRow(data)!;
  if (patch.is_cover && updated.status === "approved") {
    await syncPrimaryProfilePhoto(updated);
  }
  const [item] = await hydrate([updated]);
  return item;
}

async function clearSyncedPrimaryIfNeeded(row: GalleryRow) {
  if (row.media_kind !== "photo" || !row.is_cover) return;
  const publicPath = `${row.user_id}/primary-${row.id}.webp`;
  const publicPathJpg = `${row.user_id}/primary-${row.id}.jpg`;
  await supabaseAdmin.storage.from(PRIMARY_PUBLIC_BUCKET).remove([publicPath, publicPathJpg]);
  await supabaseAdmin.storage.from("guru-photos").remove([publicPath, publicPathJpg]);

  // Prefer the next approved featured/first photo; otherwise clear avatar fields.
  const { data: nextCover } = await supabaseAdmin
    .from("guru_gallery_items")
    .select(GALLERY_COLUMNS)
    .eq("guru_id", row.guru_id)
    .eq("media_kind", "photo")
    .eq("status", "approved")
    .neq("id", row.id)
    .order("is_cover", { ascending: false })
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();
  const next = asRow(nextCover);
  if (next) {
    await syncPrimaryProfilePhoto(next);
    return;
  }
  const cleared = {
    profile_photo_url: null,
    photo_url: null,
    avatar_url: null,
    image_url: null,
    updated_at: new Date().toISOString(),
  };
  await supabaseAdmin.from("gurus").update(cleared).eq("id", row.guru_id);
  await supabaseAdmin.from("profiles").update({
    avatar_url: null,
    profile_photo_url: null,
    updated_at: cleared.updated_at,
  }).eq("id", row.user_id);
}

export async function deleteGalleryItem(input: {
  client: SupabaseClient;
  userId: string;
  email?: string | null;
  itemId: string;
}) {
  await ownedGuru(input.userId, input.email);
  const { row } = await ownedRow(input.userId, input.itemId);
  const { error } = await input.client
    .from("guru_gallery_items")
    .delete()
    .eq("id", row.id)
    .eq("user_id", input.userId);
  if (error) throwGalleryWriteError(error);
  await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([row.storage_path]);
  await clearSyncedPrimaryIfNeeded(row);
  return { id: row.id };
}

export async function reorderGallery(input: {
  client: SupabaseClient;
  userId: string;
  email?: string | null;
  orderedIds: string[];
}) {
  await ownedGuru(input.userId, input.email);
  const rows = await listRowsForUser(input.userId);
  const plan = assignSortOrders(
    rows.map((row) => row.id),
    input.orderedIds,
  );
  if (!plan) throw new GalleryError(400, "Refresh the gallery and try the new order again.");
  for (const step of plan) {
    const { error } = await input.client
      .from("guru_gallery_items")
      .update({ sort_order: step.sortOrder })
      .eq("id", step.id)
      .eq("user_id", input.userId);
    if (error) throwGalleryWriteError(error);
  }
  return listOwnerGallery(input.userId, input.email);
}

async function loadPublicGuruRow(guruId: string) {
  const { data, error } = await supabaseAdmin.from("gurus").select("*").eq("id", guruId).maybeSingle();
  if (error || !data?.id) return null;
  return data as Record<string, unknown>;
}

export async function listPublicGalleryBundle(guruId: string): Promise<{
  items: PublicGalleryItem[];
  photos: UniversalPhotoSlide[];
}> {
  if (!isUuid(guruId)) return { items: [], photos: [] };
  const guru = await loadPublicGuruRow(guruId);
  if (!guru || !isPubliclyVisibleGuruProfile(guru as GuruPublicVisibilityFields)) {
    return { items: [], photos: [] };
  }

  const { data, error } = await supabaseAdmin
    .from("guru_gallery_items")
    .select(GALLERY_COLUMNS)
    .eq("guru_id", guruId)
    .eq("status", "approved")
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Life with Pets public query failed", error);
    return { items: [], photos: [] };
  }
  const approved = visiblePublicItems(
    await hydrate((data || []).map(asRow).filter((row): row is GalleryRow => Boolean(row))),
  ).filter((item) => item.playbackUrl);
  const userId = String(guru.user_id || "");
  const legacyUrls = isUuid(userId) ? await loadLegacyPhotoUrls(userId) : [];
  const primaryUrl = getGuruProfilePhotoUrl(guru as {
    profile_photo_url?: string | null;
    photo_url?: string | null;
    avatar_url?: string | null;
    image_url?: string | null;
  });
  const photos = buildUniversalPhotoSlides({
    primaryUrl,
    galleryItems: approved,
    legacyUrls,
  });
  const photoItems: PublicGalleryItem[] = photos.map((slide, index) => ({
    id: slide.id,
    mediaKind: "photo",
    caption: slide.id === "primary" ? "" : slide.caption || "",
    isCover: index === 0,
    sortOrder: index,
    playbackUrl: slide.url,
    mimeType: "image/webp",
  }));
  const videos = approved.filter((item) => item.mediaKind === "video").map(toPublicItem);
  return { items: [...photoItems, ...videos], photos };
}

export async function listApprovedGuruGallery(guruId: string): Promise<PublicGalleryItem[]> {
  const bundle = await listPublicGalleryBundle(guruId);
  return bundle.items;
}

export async function listApprovedGuruGalleryBySlug(slug: string) {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || cleanSlug.length > 180) {
    return { guru: null, items: [] as PublicGalleryItem[], photos: [] as UniversalPhotoSlide[] };
  }
  const { data, error } = await supabaseAdmin
    .from("gurus")
    .select("id,slug,full_name,display_name")
    .eq("slug", cleanSlug)
    .maybeSingle();
  if (error || !data?.id) {
    return { guru: null, items: [] as PublicGalleryItem[], photos: [] as UniversalPhotoSlide[] };
  }
  const bundle = await listPublicGalleryBundle(String(data.id));
  if (!bundle.items.length && !bundle.photos.length) {
    const visible = await loadPublicGuruRow(String(data.id));
    if (!visible || !isPubliclyVisibleGuruProfile(visible as GuruPublicVisibilityFields)) {
      return { guru: null, items: [] as PublicGalleryItem[], photos: [] as UniversalPhotoSlide[] };
    }
  }
  return {
    guru: {
      id: String(data.id),
      slug: String(data.slug || cleanSlug),
      name: String(data.full_name || data.display_name || "Guru"),
    },
    items: bundle.items,
    photos: bundle.photos,
  };
}

export type ModerationGalleryItem = GalleryItem & {
  guruName: string;
  guruSlug: string;
};

export async function listGalleryForModeration(status: GalleryStatus | "all") {
  let query = supabaseAdmin
    .from("guru_gallery_items")
    .select(GALLERY_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(150);
  if (status !== "all") query = query.eq("status", status);
  const { data, error } = await query;
  if (error) {
    console.error("Life with Pets moderation query failed", error);
    throw new GalleryError(500, "We could not load gallery submissions.");
  }
  const rows = (data || []).map(asRow).filter((row): row is GalleryRow => Boolean(row));
  const items = await hydrate(rows);
  const guruIds = [...new Set(items.map((item) => item.guruId))];
  const { data: gurus } = guruIds.length
    ? await supabaseAdmin.from("gurus").select("id,slug,full_name,display_name").in("id", guruIds)
    : { data: [] };
  const names = new Map(
    (gurus || []).map((guru) => [
      String(guru.id),
      {
        name: String(guru.full_name || guru.display_name || "Guru"),
        slug: String(guru.slug || ""),
      },
    ]),
  );
  return items.map((item) => ({
    ...item,
    guruName: names.get(item.guruId)?.name || "Guru",
    guruSlug: names.get(item.guruId)?.slug || "",
  }));
}

export async function moderateGalleryItem(input: {
  itemId: string;
  adminId: string;
  decision: "approved" | "rejected";
  note: unknown;
}) {
  if (!isUuid(input.itemId) || !isUuid(input.adminId)) {
    throw new GalleryError(400, "That submission could not be reviewed.");
  }
  const note = sanitizeModerationNote(input.note);
  if (input.decision === "rejected" && note.length < 3) {
    throw new GalleryError(400, "Add a short note so the Guru knows what to change.");
  }
  const { data: existing, error: readError } = await supabaseAdmin
    .from("guru_gallery_items")
    .select(GALLERY_COLUMNS)
    .eq("id", input.itemId)
    .maybeSingle();
  const row = asRow(existing);
  if (readError || !row) throw new GalleryError(404, "That submission was not found.");
  const { data, error } = await supabaseAdmin
    .from("guru_gallery_items")
    .update({
      status: input.decision,
      moderation_note: note,
      moderated_by: input.adminId,
      moderated_at: new Date().toISOString(),
      is_cover: input.decision === "approved" ? row.is_cover : false,
    })
    .eq("id", row.id)
    .select(GALLERY_COLUMNS)
    .single();
  if (error || !data) throwGalleryWriteError(error);
  const updated = asRow(data)!;
  if (input.decision === "approved" && updated.is_cover && updated.media_kind === "photo") {
    await syncPrimaryProfilePhoto(updated);
  }
  if (input.decision === "rejected" && row.is_cover && row.media_kind === "photo") {
    await clearSyncedPrimaryIfNeeded({ ...row, is_cover: true });
  }
  const [item] = await hydrate([updated]);
  const { data: guru } = await supabaseAdmin
    .from("gurus")
    .select("slug,full_name,display_name")
    .eq("id", row.guru_id)
    .maybeSingle();

  const { error: auditError } = await supabaseAdmin.from("admin_audit_logs").insert({
    actor_id: input.adminId,
    action: `guru_gallery_${input.decision}`,
    area: "guru_gallery",
    target_type: "guru_gallery_item",
    target_id: row.id,
    metadata: {
      guru_id: row.guru_id,
      media_kind: row.media_kind,
      decision: input.decision,
      note: note || null,
      is_cover: updated.is_cover,
    },
  });
  if (auditError) console.error("Gallery moderation audit failed", auditError);

  return {
    item,
    slug: String(guru?.slug || ""),
    guruName: String(guru?.full_name || guru?.display_name || "Guru"),
  };
}

/** Admin overview: photo counts per Guru for incomplete gallery identification. */
export async function listGuruGalleryCompleteness() {
  const { data: gurus, error: guruError } = await supabaseAdmin
    .from("gurus")
    .select("id,slug,full_name,display_name,profile_photo_url,photo_url,avatar_url,is_active,status")
    .neq("status", "deleted")
    .limit(500);
  if (guruError) {
    console.error("Gallery completeness guru query failed", guruError);
    return [];
  }
  const guruIds = (gurus || []).map((guru) => String(guru.id)).filter(Boolean);
  const { data, error } = guruIds.length
    ? await supabaseAdmin
        .from("guru_gallery_items")
        .select("guru_id,media_kind,status,is_cover")
        .in("guru_id", guruIds)
        .neq("status", "rejected")
    : { data: [], error: null };
  if (error) {
    console.error("Gallery completeness query failed", error);
    return [];
  }
  const byGuru = new Map<
    string,
    { photos: number; videos: number; approvedPhotos: number; hasPrimary: boolean }
  >();
  for (const row of data || []) {
    const guruId = String(row.guru_id || "");
    if (!guruId) continue;
    const entry = byGuru.get(guruId) || {
      photos: 0,
      videos: 0,
      approvedPhotos: 0,
      hasPrimary: false,
    };
    if (row.media_kind === "photo") {
      entry.photos += 1;
      if (row.status === "approved") entry.approvedPhotos += 1;
      if (row.is_cover) entry.hasPrimary = true;
    } else if (row.media_kind === "video") {
      entry.videos += 1;
    }
    byGuru.set(guruId, entry);
  }
  return (gurus || []).map((guru) => {
    const stats = byGuru.get(String(guru.id)) || {
      photos: 0,
      videos: 0,
      approvedPhotos: 0,
      hasPrimary: false,
    };
    const hasAvatar = Boolean(guru.profile_photo_url || guru.photo_url || guru.avatar_url);
    return {
      guruId: String(guru.id),
      slug: String(guru.slug || ""),
      name: String(guru.full_name || guru.display_name || "Guru"),
      photoCount: stats.photos,
      approvedPhotoCount: stats.approvedPhotos,
      videoCount: stats.videos,
      hasPrimary: stats.hasPrimary || hasAvatar,
      incomplete: stats.approvedPhotos < 3 || (!stats.hasPrimary && !hasAvatar),
      atCap: stats.photos >= MAX_GALLERY_PHOTOS,
      maxPhotos: MAX_GALLERY_PHOTOS,
    };
  });
}
