"use client";

import GuruPhotoCarousel from "@/components/guru/GuruPhotoCarousel";
import type { PublicGalleryItem } from "@/lib/guru-gallery/types";
import { buildUniversalPhotoSlides } from "@/lib/guru-gallery/universal";

type PublicGuruHeroCarouselProps = {
  name: string;
  primaryUrl?: string | null;
  galleryItems?: PublicGalleryItem[] | null;
  compact?: boolean;
};

export default function PublicGuruHeroCarousel({
  name,
  primaryUrl,
  galleryItems = [],
  compact = false,
}: PublicGuruHeroCarouselProps) {
  const slides = buildUniversalPhotoSlides({
    primaryUrl,
    galleryItems: (galleryItems || []).filter((item) => item.mediaKind === "photo"),
  });

  const frame = compact
    ? "relative h-80 w-full overflow-hidden rounded-[1.75rem] border border-emerald-100 sm:h-[420px]"
    : "relative h-[360px] w-full overflow-hidden rounded-[2rem] border border-white shadow-[0_18px_40px_rgba(15,23,42,0.14)] sm:h-[420px] lg:h-[520px]";

  return (
    <div className={frame}>
      <GuruPhotoCarousel
        slides={slides}
        altName={name}
        aspectClassName="h-full w-full"
        compact={compact}
      />
    </div>
  );
}
