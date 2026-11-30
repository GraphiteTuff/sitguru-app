import sharp from "sharp";
import { MAX_PHOTO_BYTES } from "@/lib/guru-gallery/policy";

const MIN_DIMENSION = 200;
const MAX_DIMENSION = 4096;

export type SanitizedGalleryPhoto = {
  bytes: Buffer;
  mime: "image/jpeg" | "image/png" | "image/webp";
  extension: "jpg" | "png" | "webp";
  width: number;
  height: number;
};

/**
 * Validate decoded image content, strip EXIF/GPS, orient, and optimize.
 * Accepts JPEG/PNG/WEBP (and HEIC when sharp/libvips can decode it).
 */
export async function sanitizeGalleryPhoto(input: Uint8Array): Promise<SanitizedGalleryPhoto> {
  if (!input?.byteLength) {
    throw new Error("That photo file is empty.");
  }
  if (input.byteLength > MAX_PHOTO_BYTES * 2) {
    throw new Error("Photos must be 8MB or smaller.");
  }

  let pipeline = sharp(input, {
    limitInputPixels: 40_000_000,
    animated: false,
    failOn: "error",
  }).rotate();

  const meta = await pipeline.metadata();
  const width = Number(meta.width || 0);
  const height = Number(meta.height || 0);
  if (!width || !height) {
    throw new Error("That file is not a valid photo.");
  }
  if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
    throw new Error(`Photos must be at least ${MIN_DIMENSION}×${MIN_DIMENSION} pixels.`);
  }
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    pipeline = pipeline.resize({
      width: MAX_DIMENSION,
      height: MAX_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    });
  } else {
    pipeline = pipeline.resize({
      width: 2560,
      height: 2560,
      fit: "inside",
      withoutEnlargement: true,
    });
  }

  // Re-encode to WebP — strips EXIF/IPTC/XMP including GPS.
  const bytes = await pipeline.webp({ quality: 88 }).toBuffer();
  if (bytes.byteLength > MAX_PHOTO_BYTES) {
    const tighter = await sharp(bytes)
      .webp({ quality: 76 })
      .toBuffer();
    if (tighter.byteLength > MAX_PHOTO_BYTES) {
      throw new Error("Photos must be 8MB or smaller.");
    }
    const tightMeta = await sharp(tighter).metadata();
    return {
      bytes: tighter,
      mime: "image/webp",
      extension: "webp",
      width: Number(tightMeta.width || width),
      height: Number(tightMeta.height || height),
    };
  }

  const outMeta = await sharp(bytes).metadata();
  return {
    bytes,
    mime: "image/webp",
    extension: "webp",
    width: Number(outMeta.width || width),
    height: Number(outMeta.height || height),
  };
}
