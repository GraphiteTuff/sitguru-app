"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { PublicGalleryItem } from "@/lib/guru-gallery/types";
import { guruExperienceCopy } from "@/lib/customer/guru-experience-copy";

type LifeWithPetsGalleryProps = {
  name: string;
  items: PublicGalleryItem[];
};

function GalleryVideo({ item, name, index }: { item: PublicGalleryItem; name: string; index: number }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);

  function watch() {
    const video = videoRef.current;
    if (!video) return;
    setPlaying(true);
    void video.play().catch(() => setPlaying(false));
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-950">
      <video
        ref={videoRef}
        controls={playing}
        playsInline
        preload="metadata"
        src={item.playbackUrl}
        className="aspect-square w-full object-contain"
        aria-label={item.caption || `${name} video ${index + 1}`}
        onPause={() => {
          if (videoRef.current && videoRef.current.currentTime === 0) setPlaying(false);
        }}
        onEnded={() => setPlaying(false)}
      />
      {playing ? null : (
        <button
          type="button"
          onClick={watch}
          className="absolute inset-x-2 bottom-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-black/70 px-3 text-sm font-bold text-white"
        >
          <span aria-hidden="true" className="text-base leading-none">▶</span>
          Watch video
        </button>
      )}
    </div>
  );
}

export default function LifeWithPetsGallery({ name, items }: LifeWithPetsGalleryProps) {
  const titleId = useId();
  const experienceCopy = guruExperienceCopy(name);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex != null ? items[activeIndex] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  function openAt(index: number) {
    setActiveIndex(index);
  }

  function closeViewer() {
    setActiveIndex(null);
  }

  const photoCount = items.filter((item) => item.mediaKind !== "video").length;

  const step = useCallback((direction: -1 | 1) => {
    if (activeIndex == null || photoCount < 2) return;
    for (let offset = 1; offset <= items.length; offset += 1) {
      const next = (activeIndex + direction * offset + items.length) % items.length;
      if (items[next]?.mediaKind !== "video") {
        setActiveIndex(next);
        return;
      }
    }
  }, [activeIndex, items, photoCount]);

  useEffect(() => {
    if (activeIndex == null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, step]);

  const touchStart = useRef<number | null>(null);

  return (
    <section aria-labelledby={titleId} className="rounded-[2rem] border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
      <h2 id={titleId} className="text-2xl font-black text-slate-950">{experienceCopy.galleryTitle}</h2>
      <p className="mt-2 text-[15px] font-normal leading-7 text-slate-700">
        {experienceCopy.galleryDescription}
      </p>
      {items.length ? (
        <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {items.map((item, index) => (
            <li
              key={item.id}
              className={`min-w-0 overflow-hidden rounded-2xl border border-emerald-100 bg-slate-50 ${
                index === 0 && item.isCover && item.mediaKind === "photo" ? "col-span-2" : ""
              }`}
            >
              {item.mediaKind === "video" ? (
                <GalleryVideo item={item} name={name} index={index} />
              ) : (
                <button
                  type="button"
                  onClick={() => openAt(index)}
                  className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D5C3A]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.playbackUrl}
                    alt={item.caption || `${name}'s Life with Pets photo ${index + 1}`}
                    loading={index === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className="aspect-square w-full bg-white object-contain"
                  />
                  <span className="sr-only">View full photo without cropping</span>
                </button>
              )}
              {item.caption ? (
                <p className="border-t border-emerald-100 px-2.5 py-2.5 text-sm font-semibold leading-5 text-slate-700">{item.caption}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold leading-6 text-[#0D5C3A]">
          {experienceCopy.galleryEmpty}
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`${name} Life with Pets`}
        className="m-auto w-[min(100%,72rem)] max-w-[96vw] rounded-3xl border border-emerald-100 bg-slate-950 p-3 text-white backdrop:bg-slate-950/80 sm:p-4"
        onClose={closeViewer}
        onTouchStart={(event) => {
          touchStart.current = event.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const end = event.changedTouches[0]?.clientX;
          touchStart.current = null;
          if (start == null || end == null) return;
          if (end - start > 48) step(-1);
          if (start - end > 48) step(1);
        }}
      >
        {active && active.mediaKind !== "video" ? (
          <div className="flex max-h-[92vh] flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">
                {activeIndex != null
                  ? `${items.slice(0, activeIndex + 1).filter((item) => item.mediaKind !== "video").length} of ${photoCount}`
                  : ""}
              </p>
              <button
                type="button"
                onClick={closeViewer}
                className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-black text-slate-950"
              >
                Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.playbackUrl}
              alt={active.caption || `${name}'s photo`}
              className="max-h-[75vh] w-full object-contain"
            />
            {active.caption ? <p className="text-sm font-semibold leading-6 text-white">{active.caption}</p> : null}
            {photoCount > 1 ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => step(-1)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-white/10 text-sm font-black text-white">
                  Previous
                </button>
                <button type="button" onClick={() => step(1)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#0D5C3A] text-sm font-black !text-white">
                  Next
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
