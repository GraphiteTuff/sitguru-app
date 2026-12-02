"use client";

import { useEffect, useState } from "react";
import GuruPhotoCarousel from "@/components/guru/GuruPhotoCarousel";
import type { PublicGalleryItem } from "@/lib/guru-gallery/types";
import {
  buildUniversalPhotoSlides,
  type UniversalPhotoSlide,
} from "@/lib/guru-gallery/universal";

const DEMO_PORTRAIT_SLUGS = new Set([
  "avery-johnson",
  "brad-norway",
  "caleb-brooks",
  "darius-miller",
  "emma-walsh",
  "maya-reynolds",
  "nina-patel",
  "olivia-chen",
  "sofia-martinez",
  "suzy-q",
]);

type GuruUniversalGalleryCardProps = {
  guruId?: string | null;
  slug?: string | null;
  primaryUrl?: string | null;
  isDemo?: boolean;
  altName: string;
  className?: string;
  compact?: boolean;
  /** Server-preloaded approved gallery items when available */
  initialItems?: PublicGalleryItem[] | null;
};

/**
 * Find Care / card photo area: primary first, then approved gallery photos.
 * Fetches public gallery lazily when not preloaded. Navigation stays inside
 * the carousel so parent profile links and booking buttons remain independent.
 */
export default function GuruUniversalGalleryCard({
  guruId,
  slug,
  primaryUrl,
  isDemo = false,
  altName,
  className,
  compact = true,
  initialItems = null,
}: GuruUniversalGalleryCardProps) {
  const seed = initialItems || [];
  const [fetched, setFetched] = useState<PublicGalleryItem[] | null>(
    seed.length ? seed : null,
  );
  const [serverSlides, setServerSlides] = useState<UniversalPhotoSlide[] | null>(null);
  const items = fetched ?? seed;

  useEffect(() => {
    if (isDemo || seed.length) return;
    const query = slug
      ? `slug=${encodeURIComponent(slug)}`
      : guruId
        ? `guruId=${encodeURIComponent(guruId)}`
        : "";
    if (!query) return;
    let cancelled = false;
    void fetch(`/api/public/guru-gallery?${query}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((payload: { items?: PublicGalleryItem[]; photos?: UniversalPhotoSlide[] } | null) => {
        if (cancelled) return;
        if (Array.isArray(payload?.photos) && payload.photos.length) {
          setServerSlides(payload.photos);
          return;
        }
        if (!Array.isArray(payload?.items)) return;
        setFetched(payload.items.filter((item) => item.mediaKind === "photo"));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [guruId, slug, isDemo, seed.length]);

  const demoSlug = slug === "suzyq" ? "suzy-q" : slug;
  const serverPrimary = serverSlides?.find((slide) => slide.id === "primary");
  const demoSlides = demoSlug && DEMO_PORTRAIT_SLUGS.has(demoSlug)
    ? [{ id: "demo-portrait", url: `/images/demo/${demoSlug}.png`, caption: "AI-generated demo portrait" }]
    : [];
  const slides = isDemo ? demoSlides : buildUniversalPhotoSlides({
    primaryUrl: serverPrimary?.url || primaryUrl,
    galleryItems: serverSlides
      ? serverSlides.filter((slide) => slide.id !== "primary").map((slide, sortOrder) => ({
          id: slide.id,
          mediaKind: "photo" as const,
          playbackUrl: slide.url,
          caption: slide.caption,
          sortOrder,
        }))
      : items,
  });

  return (
    <GuruPhotoCarousel
      slides={slides}
      altName={altName}
      className={className}
      compact={compact}
      fallbackStyle="avatar"
      desktopCard
      aspectClassName="h-full min-h-[inherit] w-full"
    />
  );
}
