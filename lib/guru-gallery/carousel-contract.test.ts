import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const carousel = readFileSync(
  new URL("../../components/guru/GuruPhotoCarousel.tsx", import.meta.url),
  "utf8",
);
const search = readFileSync(new URL("../../app/search/page.tsx", import.meta.url), "utf8");

test("carousel keeps keyboard, lightbox focus return, and one-photo navigation hidden", () => {
  assert.match(carousel, /ArrowLeft/);
  assert.match(carousel, /ArrowRight/);
  assert.match(carousel, /Escape/);
  assert.match(carousel, /triggerRef\.current\?\.focus/);
  assert.match(carousel, /objectFit: "contain"/);
  assert.match(carousel, /sitguru-logo-mark\.png/);
  assert.match(carousel, /loading=\{active\.lazy \? "lazy" : "eager"\}/);
  assert.match(carousel, /const showNav = usable\.length > 1/);
  assert.match(carousel, /stopPropagation/);
});

test("Find Care photo carousel stays inside the card and booking links stay outside it", () => {
  assert.match(search, /GuruUniversalGalleryCard/);
  assert.match(search, /booking_url/);
  assert.doesNotMatch(search, /GuruUniversalGalleryCard[\s\S]{0,400}booking_url/);
});

test("swipe captures the photo button and keeps the other buttons keyboard operable", () => {
  assert.match(carousel, /ref=\{triggerRef\}[\s\S]*?onPointerDown=\{onPointerDown\}/);
  assert.doesNotMatch(carousel, /tabIndex=\{0\}[^>]*onPointerDown/);
  assert.match(carousel, /touch-pan-y/);
  assert.match(carousel, /drag\.current\.suppressClick = true/);
  assert.match(carousel, /event\.target === event\.currentTarget/);
});
