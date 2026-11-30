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

test("sanitizeGalleryPhoto accepts png and webp and strips to webp", async () => {
  const png = await sharp({
    create: { width: 800, height: 1000, channels: 4, background: { r: 13, g: 92, b: 58, alpha: 1 } },
  })
    .png()
    .toBuffer();
  const pngResult = await sanitizeGalleryPhoto(png);
  assert.equal(pngResult.mime, "image/webp");

  const webp = await sharp({
    create: { width: 900, height: 1200, channels: 3, background: "#ffffff" },
  })
    .webp()
    .toBuffer();
  const webpResult = await sanitizeGalleryPhoto(webp);
  assert.equal(webpResult.extension, "webp");
  assert.ok(webpResult.bytes.byteLength < webp.byteLength + 500000);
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
