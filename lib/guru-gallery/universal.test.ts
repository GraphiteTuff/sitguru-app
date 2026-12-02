import assert from "node:assert/strict";
import test from "node:test";
import {
  buildUniversalPhotoSlides,
  countUniversalPhotoSlots,
  getPublicGuruPhotoUrl,
  isUsablePublicPhotoUrl,
  normalizePhotoIdentity,
} from "@/lib/guru-gallery/universal";

test("normalizes photo identity by stripping query and hash", () => {
  assert.equal(
    normalizePhotoIdentity("https://cdn.example.com/a.jpg?token=1#x"),
    "https://cdn.example.com/a.jpg",
  );
});

test("rejects placeholder photo urls", () => {
  assert.equal(isUsablePublicPhotoUrl("https://www.sitguru.com/sitguru-logo.png"), false);
  assert.equal(isUsablePublicPhotoUrl("https://cdn.example.com/guru.jpg"), true);
});

test("search prefers the uploaded portrait and skips placeholders before using an account avatar", () => {
  const avatar_url = "https://lh3.googleusercontent.com/account-photo";
  const profile_photo_url = "/images/portrait.jpg";
  assert.equal(getPublicGuruPhotoUrl({ profile_photo_url, avatar_url }), profile_photo_url);
  assert.equal(
    getPublicGuruPhotoUrl({ profile_photo_url: "/images/sitguru-logo-mark.png", photo_url: "invalid", avatar_url }),
    avatar_url,
  );
  assert.equal(getPublicGuruPhotoUrl({ profile_photo_url: "/images/sitguru-logo-mark.png" }), "");
});

test("universal slides put primary first and dedupe gallery matches", () => {
  const slides = buildUniversalPhotoSlides({
    primaryUrl: "https://cdn.example.com/primary.jpg",
    galleryItems: [
      {
        id: "1",
        mediaKind: "photo",
        status: "approved",
        isCover: true,
        sortOrder: 0,
        createdAt: "2026-11-29T00:00:00.000Z",
        playbackUrl: "https://cdn.example.com/primary.jpg?sig=abc",
        caption: "Cover",
      },
      {
        id: "2",
        mediaKind: "photo",
        status: "approved",
        isCover: false,
        sortOrder: 1,
        createdAt: "2026-11-29T00:00:01.000Z",
        playbackUrl: "https://cdn.example.com/extra.jpg",
        caption: "Extra",
      },
      {
        id: "3",
        mediaKind: "photo",
        status: "pending",
        isCover: false,
        sortOrder: 2,
        createdAt: "2026-11-29T00:00:02.000Z",
        playbackUrl: "https://cdn.example.com/pending.jpg",
      },
      {
        id: "4",
        mediaKind: "video",
        status: "approved",
        isCover: false,
        sortOrder: 3,
        createdAt: "2026-11-29T00:00:03.000Z",
        playbackUrl: "https://cdn.example.com/clip.mp4",
      },
    ],
  });

  assert.deepEqual(
    slides.map((slide) => slide.id),
    ["primary", "2"],
  );
  assert.equal(slides[0]?.isPrimary, true);
  assert.equal(slides[1]?.lazy, true);
});

test("universal slides cap at 10 including primary", () => {
  const galleryItems = Array.from({ length: 12 }, (_, index) => ({
    id: `g${index}`,
    mediaKind: "photo" as const,
    status: "approved" as const,
    isCover: false,
    sortOrder: index,
    createdAt: `2026-11-29T00:00:${String(index).padStart(2, "0")}.000Z`,
    playbackUrl: `https://cdn.example.com/p${index}.jpg`,
  }));
  const slides = buildUniversalPhotoSlides({
    primaryUrl: "https://cdn.example.com/primary.jpg",
    galleryItems,
  });
  assert.equal(slides.length, 10);
  assert.equal(slides[0]?.id, "primary");
});

test("featured gallery photo is not shown twice when the primary URL differs", () => {
  const slides = buildUniversalPhotoSlides({
    primaryUrl: "https://cdn.example.com/profile-photos/primary.webp",
    galleryItems: [
      {
        id: "cover",
        mediaKind: "photo",
        status: "approved",
        isCover: true,
        sortOrder: 0,
        playbackUrl: "https://cdn.example.com/signed/cover.webp?token=1",
      },
      {
        id: "next",
        mediaKind: "photo",
        status: "approved",
        isCover: false,
        sortOrder: 1,
        playbackUrl: "https://cdn.example.com/signed/next.webp",
      },
    ],
  });
  assert.deepEqual(
    slides.map((slide) => slide.id),
    ["primary", "next"],
  );
});

test("legacy extra photos join the universal set and stay capped at 10", () => {
  const legacyUrls = Array.from({ length: 8 }, (_, index) => `https://cdn.example.com/legacy-${index}.jpg`);
  const slides = buildUniversalPhotoSlides({
    primaryUrl: "https://cdn.example.com/primary.jpg",
    galleryItems: [],
    legacyUrls: [legacyUrls[0], "https://cdn.example.com/primary.jpg?x=1", ...legacyUrls.slice(1)],
  });
  assert.equal(slides.length, 9);
  assert.equal(slides[0]?.id, "primary");
  assert.equal(slides.filter((slide) => slide.url.includes("primary.jpg")).length, 1);
});

test("primary and legacy photos count toward the 10-photo cap", () => {
  const open = countUniversalPhotoSlots({
    primaryUrl: "https://cdn.example.com/primary.jpg",
    galleryPhotos: [{ id: "a", status: "approved" }, { id: "b", status: "rejected", isCover: false }],
    legacyUrls: ["https://cdn.example.com/primary.jpg?sig=1", "https://cdn.example.com/extra.jpg"],
  });
  assert.equal(open.used, 3);
  assert.equal(open.atCap, false);

  const full = countUniversalPhotoSlots({
    primaryUrl: "https://cdn.example.com/primary.jpg",
    galleryPhotos: Array.from({ length: 12 }, (_, index) => ({
      id: `p${index}`,
      status: "approved",
      isCover: index === 0,
    })),
  });
  assert.equal(full.used, 12);
  assert.equal(full.atCap, true);
});

test("legacy single-photo profiles still produce one slide", () => {
  const slides = buildUniversalPhotoSlides({
    primaryUrl: "https://cdn.example.com/only.jpg",
    galleryItems: [],
  });
  assert.equal(slides.length, 1);
  assert.equal(slides[0]?.url, "https://cdn.example.com/only.jpg");
});
