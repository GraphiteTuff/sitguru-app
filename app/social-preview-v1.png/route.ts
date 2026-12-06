import sharp from "sharp";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cardFont, renderedText } from "@/lib/guru-match/card-image";

// Build one evergreen sharing image, independent of the homepage hero carousel.
// The public, versioned URL is outside the robots.txt API exclusions.
export const runtime = "nodejs";
export const dynamic = "force-static";

export async function GET() {
  const width = 1200;
  const height = 630;
  const [fontfile, logo, photo] = await Promise.all([
    cardFont(),
    readFile(path.join(process.cwd(), "public/images/sitguru-logo-cropped.png")),
    readFile(path.join(process.cwd(), "public/images/homepage/sitguru-dog-walking-hero.jpg")),
  ]);

  const backdrop = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#123D38"/><stop offset="1" stop-color="#18593E"/></linearGradient></defs>
    <rect width="1200" height="630" fill="url(#g)"/>
    <circle cx="570" cy="32" r="180" fill="#76B961" opacity=".14"/>
    <rect x="45" y="44" width="350" height="120" rx="22" fill="#FFFCF4"/>
    <rect x="628" y="31" width="541" height="568" rx="30" fill="#A8D75B"/>
    <rect x="46" y="524" width="300" height="63" rx="31" fill="#A8D75B"/>
  </svg>`);
  const logoImage = await sharp(logo).resize(318, 90, { fit: "contain", background: "#FFFCF4" }).png().toBuffer();
  const petImage = await sharp(photo).rotate().resize(525, 552, { fit: "cover", position: sharp.strategy.attention }).ensureAlpha()
    .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="525" height="552"><rect width="525" height="552" rx="23" fill="white"/></svg>'), blend: "dest-in" }]).png().toBuffer();
  const labels = [
    { value: "Trusted Pet Care.", left: 46, top: 201, size: 54, color: "#FFFCF4", bold: true, maxWidth: 565, maxHeight: 72 },
    { value: "Simplified.", left: 46, top: 275, size: 62, color: "#A8D75B", bold: true, maxWidth: 560, maxHeight: 80 },
    { value: "Your pets. Your community.", left: 48, top: 379, size: 29, color: "#FFFCF4", maxWidth: 550, maxHeight: 43 },
    { value: "Your SitGuru.", left: 48, top: 422, size: 30, color: "#FFFCF4", bold: true, maxWidth: 550, maxHeight: 45 },
    { value: "www.SitGuru.com", left: 69, top: 541, size: 28, color: "#103F30", bold: true, maxWidth: 254, maxHeight: 36 },
  ];
  const png = await sharp(backdrop).composite([
    { input: logoImage, left: 61, top: 59 },
    { input: petImage, left: 636, top: 39 },
    ...await Promise.all(labels.map((label) => renderedText(label, fontfile))),
  ]).resize(width, height).png({ compressionLevel: 9 }).toBuffer();

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
