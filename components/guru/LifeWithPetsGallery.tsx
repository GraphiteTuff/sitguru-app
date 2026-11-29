"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PublicGalleryItem } from "@/lib/guru-gallery/types";

type LifeWithPetsGalleryProps = {
  name: string;
  items: PublicGalleryItem[];
};

export default function LifeWithPetsGallery({ name, items }: LifeWithPetsGalleryProps) {
  const titleId = useId();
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

  function step(direction: -1 | 1) {
    if (activeIndex == null || items.length < 2) return;
    setActiveIndex((activeIndex + direction + items.length) % items.length);
  }

  return (
    <section aria-labelledby={titleId} className="rounded-[2rem] border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
      <h2 id={titleId} className="text-2xl font-black text-slate-950">Life with Pets</h2>
      <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
        Get to know {name} and their love for animals. Photos are shown complete, without cropping.
      </p>
      {items.length ? (
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className={`overflow-hidden rounded-2xl border border-emerald-100 bg-slate-50 ${
                item.isCover ? "sm:col-span-2" : ""
              }`}
            >
              {item.mediaKind === "video" ? (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={item.playbackUrl}
                  className="aspect-[4/3] w-full bg-slate-950 object-contain"
                  aria-label={item.caption || `${name} video ${index + 1}`}
                />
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
                    className="aspect-[4/3] w-full bg-white object-contain"
                  />
                  <span className="block px-3 py-3 text-center text-xs font-bold text-[#0D5C3A]">View full photo</span>
                </button>
              )}
              {item.caption ? (
                <p className="border-t border-emerald-100 px-3 py-3 text-sm font-semibold leading-6 text-slate-700">{item.caption}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm font-semibold leading-6 text-slate-600">
          Photos and videos will show here after {name} adds them and SitGuru approves them.
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`${name} Life with Pets`}
        className="m-auto w-[min(100%,72rem)] max-w-[96vw] rounded-3xl border border-emerald-100 bg-slate-950 p-3 text-white backdrop:bg-slate-950/80 sm:p-4"
        onClose={closeViewer}
      >
        {active ? (
          <div className="flex max-h-[92vh] flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">
                {activeIndex != null ? `${activeIndex + 1} of ${items.length}` : ""}
              </p>
              <button
                type="button"
                onClick={closeViewer}
                className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-black text-slate-950"
              >
                Close
              </button>
            </div>
            {active.mediaKind === "video" ? (
              <video
                controls
                autoPlay
                playsInline
                src={active.playbackUrl}
                className="max-h-[75vh] w-full bg-black object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={active.playbackUrl}
                alt={active.caption || `${name}'s photo`}
                className="max-h-[75vh] w-full object-contain"
              />
            )}
            {active.caption ? <p className="text-sm font-semibold leading-6 text-white">{active.caption}</p> : null}
            {items.length > 1 ? (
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
