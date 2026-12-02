import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import GuruUniversalGalleryCard from "@/components/guru/GuruUniversalGalleryCard";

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

test("Find Care shows profile photos or a generic avatar without showing a logo", () => {
  const renderCard = (primaryUrl?: string) =>
    renderToStaticMarkup(createElement(GuruUniversalGalleryCard, { altName: "Alex Rivera", primaryUrl }));

  for (const primaryUrl of [undefined, "/images/sitguru-logo-mark.png"]) {
    const markup = renderCard(primaryUrl);
    assert.match(markup, /lucide-user-round/);
    assert.doesNotMatch(markup, /<img\b/);
  }

  const markup = renderCard("/images/alex.jpg");
  assert.match(markup, /src="\/images\/alex\.jpg"/);
  assert.doesNotMatch(markup, /sitguru-logo-mark\.png/);
});

test("Find Care shows the matching demo portrait only for demo listings", () => {
  const renderCard = (slug: string, isDemo: boolean) =>
    renderToStaticMarkup(createElement(GuruUniversalGalleryCard, { altName: "Suzy Q", slug, isDemo }));

  const demo = renderCard("suzyq", true);
  assert.match(demo, /src="\/images\/demo\/suzy-q\.png"/);
  assert.match(demo, /AI-generated demo portrait/);
  assert.doesNotMatch(renderCard("suzyq", false), /\/images\/demo\//);
  assert.match(renderCard("unknown", true), /lucide-user-round/);
});

test("swipe captures the photo button and keeps the other buttons keyboard operable", () => {
  assert.match(carousel, /ref=\{triggerRef\}[\s\S]*?onPointerDown=\{onPointerDown\}/);
  assert.doesNotMatch(carousel, /tabIndex=\{0\}[^>]*onPointerDown/);
  assert.match(carousel, /touch-pan-y/);
  assert.match(carousel, /drag\.current\.suppressClick = true/);
  assert.match(carousel, /event\.target === event\.currentTarget/);
});

test("desktop card photos fill a fixed portrait frame with containment", () => {
  assert.match(carousel, /desktopCard \? "lg:relative lg:aspect-\[3\/4\]/);
  assert.match(carousel, /desktopCard \? "lg:h-full lg:w-full"/);
  assert.match(carousel, /objectFit: "contain"/);
  assert.match(carousel, /desktopCard \? "lg:mt-1\.5 lg:grid/);
  assert.match(search, /lg:grid-cols-\[minmax\(0,1fr\)_minmax\(0,2fr\)\]/);
});
