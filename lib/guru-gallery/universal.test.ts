import assert from "node:assert/strict";
import test from "node:test";
import {
  buildUniversalPhotoSlides,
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

test("legacy single-photo profiles still produce one slide", () => {
  const slides = buildUniversalPhotoSlides({
    primaryUrl: "https://cdn.example.com/only.jpg",
    galleryItems: [],
  });
  assert.equal(slides.length, 1);
  assert.equal(slides[0]?.url, "https://cdn.example.com/only.jpg");
});
