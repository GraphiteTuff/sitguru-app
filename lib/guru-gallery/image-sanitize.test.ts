import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { sanitizeGalleryPhoto } from "@/lib/guru-gallery/image-sanitize";

test("sanitizeGalleryPhoto accepts jpeg and returns optimized webp without failing", async () => {
  const jpeg = await sharp({
    create: { width: 640, height: 800, channels: 3, background: "#0D5C3A" },
  })
    .jpeg()
    .toBuffer();

  const result = await sanitizeGalleryPhoto(jpeg);
  assert.equal(result.mime, "image/webp");
  assert.equal(result.extension, "webp");
  assert.ok(result.width >= 200);
  assert.ok(result.height >= 200);
  assert.ok(result.bytes.byteLength > 0);
});

test("sanitizeGalleryPhoto rejects tiny images", async () => {
  const tiny = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#ffffff" },
  })
    .png()
    .toBuffer();
  await assert.rejects(() => sanitizeGalleryPhoto(tiny), /at least 200/);
});

test("sanitizeGalleryPhoto rejects non-image bytes", async () => {
  await assert.rejects(() => sanitizeGalleryPhoto(Buffer.from("not-an-image")), /valid photo|Input buffer/i);
});
