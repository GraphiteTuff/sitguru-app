"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { UserRound } from "lucide-react";
import type { UniversalPhotoSlide } from "@/lib/guru-gallery/universal";

export type GuruPhotoCarouselProps = {
  slides: UniversalPhotoSlide[];
  altName: string;
  className?: string;
  /** Aspect ratio frame — default 3/4 */
  aspectClassName?: string;
  fallbackStyle?: "logo" | "avatar";
  /** Compact mode for Find Care cards */
  compact?: boolean;
  desktopCard?: boolean;
};

const BRAND = "#0D5C3A";
const PLACEHOLDER_SRC = "/images/sitguru-logo-mark.png";

export default function GuruPhotoCarousel({
  slides,
  altName,
  className = "",
  aspectClassName = "aspect-[3/4]",
  fallbackStyle = "logo",
  compact = false,
  desktopCard = false,
}: GuruPhotoCarouselProps) {
  const labelId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const drag = useRef<{ x: number; pointerId: number | null; suppressClick: boolean }>({
    x: 0,
    pointerId: null,
    suppressClick: false,
  });

  const usable = slides.filter((slide) => slide.url && !failed[slide.url]);
  const safeIndex = usable.length ? Math.min(index, usable.length - 1) : 0;
  const active = usable[safeIndex] || null;
  const showNav = usable.length > 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightbox && !dialog.open) dialog.showModal();
    if (!lightbox && dialog.open) dialog.close();
  }, [lightbox]);

  const go = useCallback(
    (direction: -1 | 1) => {
      if (usable.length < 2) return;
      setIndex((current) => (current + direction + usable.length) % usable.length);
    },
    [usable.length],
  );

  function openLightbox() {
    if (!active) return;
    setLightbox(true);
  }

  function closeLightbox() {
    setLightbox(false);
    queueMicrotask(() => triggerRef.current?.focus());
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    } else if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
      event.preventDefault();
      openLightbox();
    } else if (event.key === "Escape" && lightbox) {
      event.preventDefault();
      closeLightbox();
    }
  }

  function onPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = { x: event.clientX, pointerId: event.pointerId, suppressClick: false };
    if (showNav) event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerId !== drag.current.pointerId) return;
    const delta = event.clientX - drag.current.x;
    drag.current.pointerId = null;
    if (!showNav || Math.abs(delta) < 40) return;
    drag.current.suppressClick = true;
    go(delta < 0 ? 1 : -1);
  }

  function markFailed(url: string) {
    setFailed((current) => ({ ...current, [url]: true }));
  }

  return (
    <div
      className={`relative isolate overflow-hidden bg-gradient-to-br from-emerald-50 via-slate-50 to-slate-100 ${aspectClassName} ${className} ${desktopCard ? "lg:h-auto lg:min-h-0 lg:bg-none" : ""}`}
      role="region"
      aria-roledescription="carousel"
      aria-labelledby={labelId}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <p id={labelId} className="sr-only">
        {altName} photo gallery
      </p>

      <div className={`absolute inset-0 ${desktopCard ? "lg:relative lg:aspect-[3/4] lg:overflow-hidden lg:rounded-2xl lg:bg-slate-100" : ""}`}>
        {active ? (
          <>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={active.url}
                alt=""
                className="absolute inset-0 h-full w-full scale-110 opacity-25 blur-2xl"
                style={{ objectFit: "cover", objectPosition: "center" }}
              />
              <div className="absolute inset-0 bg-white/40" />
            </div>
            <button
              ref={triggerRef}
              type="button"
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={() => { drag.current.pointerId = null; }}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (event.detail > 0 && drag.current.suppressClick) {
                  drag.current.suppressClick = false;
                  return;
                }
                openLightbox();
              }}
              className="absolute inset-0 z-[1] flex touch-pan-y items-center justify-center p-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D5C3A]"
              aria-label={`View ${altName} photo ${safeIndex + 1} of ${usable.length}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={active.url}
                alt={`${altName} photo ${safeIndex + 1}`}
                loading={active.lazy ? "lazy" : "eager"}
                decoding="async"
                draggable={false}
                className={`block h-auto w-auto max-h-full max-w-full rounded-xl shadow-sm ${desktopCard ? "lg:h-full lg:w-full" : ""}`}
                style={{
                  objectFit: "contain",
                  objectPosition: "center",
                }}
                onError={() => markFailed(active.url)}
              />
            </button>
          </>
        ) : (
          <div className="flex h-full min-h-full w-full items-center justify-center p-6">
            {fallbackStyle === "avatar" ? (
              <span
                aria-hidden="true"
                className="flex size-20 items-center justify-center rounded-full bg-white/80 text-[#0D5C3A] shadow-sm ring-1 ring-emerald-100 sm:size-24"
              >
                <UserRound size={36} strokeWidth={1.5} />
              </span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={PLACEHOLDER_SRC}
                alt=""
                className="max-h-full max-w-[46%] object-contain"
              />
            )}
            <span className="sr-only">Photo unavailable for {altName}</span>
          </div>
        )}
      </div>

      {showNav ? (
        <div className={`contents ${desktopCard ? "lg:mt-1.5 lg:grid lg:grid-cols-[2.25rem_minmax(0,1fr)_2.25rem] lg:items-center" : ""}`}>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              go(-1);
            }}
            className={`absolute left-1 top-1/2 z-[2] -translate-y-1/2 rounded-full bg-white/90 text-[#0D5C3A] shadow ${
              compact ? "h-8 w-8 text-sm" : "h-10 w-10 text-base"
            } inline-flex items-center justify-center font-black ${desktopCard ? "lg:static lg:order-1 lg:h-9 lg:w-9 lg:translate-y-0 lg:bg-transparent lg:shadow-none lg:hover:bg-emerald-50" : ""}`}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              go(1);
            }}
            className={`absolute right-1 top-1/2 z-[2] -translate-y-1/2 rounded-full bg-white/90 text-[#0D5C3A] shadow ${
              compact ? "h-8 w-8 text-sm" : "h-10 w-10 text-base"
            } inline-flex items-center justify-center font-black ${desktopCard ? "lg:static lg:order-3 lg:h-9 lg:w-9 lg:translate-y-0 lg:bg-transparent lg:shadow-none lg:hover:bg-emerald-50" : ""}`}
          >
            ›
          </button>
          <div
            className={`absolute inset-x-0 bottom-2 z-[2] flex items-center justify-center gap-1.5 ${desktopCard ? "lg:static lg:order-2" : ""}`}
            role="tablist"
            aria-label="Photo indicators"
          >
            {usable.map((slide, dotIndex) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={dotIndex === safeIndex}
                aria-label={`Photo ${dotIndex + 1}`}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setIndex(dotIndex);
                }}
                className={`h-2.5 w-2.5 rounded-full transition ${
                  dotIndex === safeIndex ? "bg-[#0D5C3A]" : "bg-white/80 ring-1 ring-slate-300"
                }`}
                style={dotIndex === safeIndex ? { backgroundColor: BRAND } : undefined}
              />
            ))}
          </div>
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        aria-label={`${altName} photo`}
        className="m-auto w-[min(100%,72rem)] max-w-[96vw] rounded-3xl border border-emerald-100 bg-slate-950 p-3 text-white backdrop:bg-slate-950/80 sm:p-4"
        onClose={closeLightbox}
        onCancel={(event) => {
          event.preventDefault();
          closeLightbox();
        }}
        onClick={(event) => event.stopPropagation()}
      >
        {active ? (
          <div className="flex max-h-[92vh] flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">
                {safeIndex + 1} of {usable.length}
              </p>
              <button
                type="button"
                onClick={closeLightbox}
                className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-black text-slate-950"
              >
                Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.url}
              alt={active.caption || `${altName} photo`}
              className="max-h-[75vh] w-full object-contain"
            />
            {active.caption ? (
              <p className="text-sm font-semibold leading-6 text-white">{active.caption}</p>
            ) : null}
            {showNav ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-white/10 text-sm font-black text-white"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#0D5C3A] text-sm font-black !text-white"
                >
                  Next
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
