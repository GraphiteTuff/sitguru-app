import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  additionError,
  assignSortOrders,
  galleryStoragePath,
  isOwnerStoragePath,
  isPublishedGuruGalleryProfile,
  kindForMime,
  sanitizeCaption,
  sanitizeModerationNote,
  universalPublicPhotos,
  visiblePublicItems,
  type GallerySortable,
} from "@/lib/guru-gallery/policy";

const userId = "11111111-1111-4111-8111-111111111111";

test("gallery publication requires a visible, published Guru profile", () => {
  assert.equal(isPublishedGuruGalleryProfile({ slug: "draft", status: "pending" }), false);
  assert.equal(isPublishedGuruGalleryProfile({ is_public: false, is_public_visible: true }), false);
  assert.equal(isPublishedGuruGalleryProfile({ is_public: true, public_status: "private" }), false);
  assert.equal(isPublishedGuruGalleryProfile({ is_public: true, public_status: "suppressed" }), false);
  assert.equal(isPublishedGuruGalleryProfile({ is_public: true, application_status: "rejected" }), false);
  assert.equal(isPublishedGuruGalleryProfile({ is_public: true, admin_status: "suspended" }), false);
  assert.equal(isPublishedGuruGalleryProfile({ is_active: false, is_public_visible: true }), false);
  assert.equal(isPublishedGuruGalleryProfile({ public_status: "visible", booking_status: "listed_only" }), true);
  assert.equal(isPublishedGuruGalleryProfile({ is_public: true }), true);
});

function item(overrides: Partial<GallerySortable> = {}): GallerySortable {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    mediaKind: "photo",
    status: "approved",
    isCover: false,
    sortOrder: 0,
    createdAt: "2026-11-29T00:00:00.000Z",
    ...overrides,
  };
}

test("gallery accepts photos and videos and rejects other files", () => {
  assert.equal(kindForMime("image/jpeg"), "photo");
  assert.equal(kindForMime("image/webp"), "photo");
  assert.equal(kindForMime("image/heic"), "photo");
  assert.equal(kindForMime("image/heif"), "photo");
  assert.equal(kindForMime("video/mp4"), "video");
  assert.equal(kindForMime("video/quicktime"), "video");
  assert.equal(kindForMime("application/pdf"), null);
  assert.equal(kindForMime("image/svg+xml"), null);
});

test("captions and moderation notes stay short and plain", () => {
  assert.equal(sanitizeCaption("  hello \n pack  "), "hello pack");
  assert.equal(sanitizeCaption("a".repeat(400)).length, 180);
  assert.equal(sanitizeModerationNote(" please crop less ").length > 3, true);
  assert.equal(sanitizeModerationNote("x".repeat(800)).length, 500);
});

test("storage paths stay inside the signed-in Guru folder", () => {
  const path = galleryStoragePath(userId, "image/png");
  assert.ok(path);
  assert.equal(isOwnerStoragePath(userId, path!, "image/png"), true);
  assert.equal(isOwnerStoragePath(userId, path!, "video/mp4"), false);
  assert.equal(
    isOwnerStoragePath(userId, `${userId}/../secret.png`, "image/png"),
    false,
  );
  assert.equal(
    isOwnerStoragePath(
      "33333333-3333-4333-8333-333333333333",
      path!,
      "image/png",
    ),
    false,
  );
});

test("active gallery limits ignore rejected media", () => {
  const photos = Array.from({ length: 20 }, (_, index) =>
    item({
      id: `44444444-4444-4444-8444-${String(index).padStart(12, "0")}`,
      sortOrder: index,
    }),
  );
  assert.match(additionError(photos, "photo") || "", /20 photos/);
  photos[0] = item({ ...photos[0], status: "rejected" });
  assert.equal(additionError(photos, "photo"), null);
  assert.match(
    additionError(
      Array.from({ length: 5 }, (_, index) =>
        item({
          id: `55555555-5555-4555-8555-${String(index).padStart(12, "0")}`,
          mediaKind: "video",
          sortOrder: index,
        }),
      ),
      "video",
    ) || "",
    /5 videos/,
  );
});

test("public Life with Pets shows approved media only, cover first", () => {
  const visible = visiblePublicItems([
    item({ id: "66666666-6666-4666-8666-666666666661", status: "pending", sortOrder: 0 }),
    item({ id: "66666666-6666-4666-8666-666666666662", status: "rejected", sortOrder: 1 }),
    item({ id: "66666666-6666-4666-8666-666666666663", status: "approved", sortOrder: 2, createdAt: "2026-11-29T00:00:02.000Z" }),
    item({
      id: "66666666-6666-4666-8666-666666666664",
      status: "approved",
      isCover: true,
      sortOrder: 9,
      createdAt: "2026-11-29T00:00:03.000Z",
    }),
  ]);
  assert.deepEqual(
    visible.map((entry) => entry.id),
    ["66666666-6666-4666-8666-666666666664", "66666666-6666-4666-8666-666666666663"],
  );
});

test("reorder requires the Guru's full set of media ids", () => {
  assert.deepEqual(
    assignSortOrders(["a", "b"], ["b", "a"]),
    [
      { id: "b", sortOrder: 0 },
      { id: "a", sortOrder: 1 },
    ],
  );
  assert.equal(assignSortOrders(["a", "b"], ["a"]), null);
  assert.equal(assignSortOrders(["a", "b"], ["a", "a"]), null);
  assert.equal(assignSortOrders(["a"], ["b"]), null);
});

test("gallery migration keeps storage private and public rows approved-only", () => {
  const sql = readFileSync(
    new URL("../../supabase/migrations/20261129192831_guru_life_gallery.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /status = 'approved'/);
  assert.match(sql, /new gallery media starts as pending/);
  assert.match(sql, /up to 20 photos/);
  assert.match(sql, /up to 5 videos/);
  assert.match(sql, /photos must be 8MB or smaller/);
  assert.match(sql, /guru-life-gallery/);
  assert.match(sql, /public = false/);
  assert.match(sql, /only caption, order, and cover can be edited/);
  assert.doesNotMatch(sql, /DELETE FROM storage\.objects/);
  assert.doesNotMatch(sql, /user_metadata/);
});

test("life with pets migration caps photos at 20 and videos at 5 without deleting rows", () => {
  const sql = readFileSync(
    new URL(
      "../../supabase/migrations/20261130033000_guru_gallery_universal_cap.sql",
      import.meta.url,
    ),
    "utf8",
  );
  assert.match(sql, /up to 20 photos/);
  assert.match(sql, /up to 5 videos/);
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /guru_gallery_profile_is_public/);
  assert.match(sql, /status = 'approved'/);
  assert.match(sql, /SECURITY DEFINER/);
  assert.match(sql, /SET search_path = public/);
  assert.match(sql, /DROP FUNCTION IF EXISTS public\.guru_universal_photo_slots/);
  assert.doesNotMatch(sql, /DELETE FROM public\.guru_gallery_items/);
  assert.doesNotMatch(sql, /user_metadata/);
  assert.doesNotMatch(sql, /up to 10 photos/);
});

test("restore-20 migration keeps Life with Pets photo capacity at 20", () => {
  const sql = readFileSync(
    new URL(
      "../../supabase/migrations/20261130020000_guru_gallery_restore_20_photos.sql",
      import.meta.url,
    ),
    "utf8",
  );
  assert.match(sql, /up to 20 photos/);
  assert.match(sql, /up to 5 videos/);
  assert.doesNotMatch(sql, /DELETE FROM public\.guru_gallery_items/);
});

test("universal public photos cap Find Care slides at 10 with cover first", () => {
  const items = Array.from({ length: 12 }, (_, index) =>
    item({
      id: `77777777-7777-4777-8777-${String(index).padStart(12, "0")}`,
      status: "approved",
      isCover: index === 5,
      sortOrder: index,
      createdAt: `2026-11-29T00:00:${String(index).padStart(2, "0")}.000Z`,
    }),
  );
  const visible = universalPublicPhotos(items);
  assert.equal(visible.length, 10);
  assert.equal(visible[0]?.isCover, true);
});
