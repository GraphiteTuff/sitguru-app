"use client";

import Image from "next/image";
import styles from "./PartnerSpotlightMotion.module.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Heart, HeartPulse, Mic, Pause, Play, Star, Users } from "lucide-react";
import { COACH_T } from "@/lib/reads/featured-creator";
import type { HomepagePartnerSpotlight } from "@/lib/partners/homepage-spotlight";
import { ANNABELS_TOUCH_LOGO, ANNABELS_TOUCH_LOGO_ALT, getSpotlightHeadshot } from "@/lib/partners/spotlight-images";

type Props = { onTrack: (label: string, destination: string) => void };
type Slide = {
  id: string;
  name: string;
  showMeet?: boolean;
  subtitle: string;
  description: string;
  headshot: { src: string; alt: string };
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  coach: boolean;
};

const coachSlide: Slide = {
  id: COACH_T.slug,
  name: "Tanikwa Matthews (Coach T)",
  subtitle: COACH_T.organization,
  description: "Coach T is the founder and CEO of Women Achieving Victory Everywhere (WAVE) and a SitGuru Podcaster. With over 27 years of military experience, she coaches and mentors women, youth and military families through her Bridging the Gap podcast and programs that inspire resilience, empowerment and personal growth.",
  headshot: { src: "/images/partners/coach-t-spotlight.webp", alt: COACH_T.name + " (Coach T)" },
  primaryLabel: "Meet Coach T",
  primaryHref: COACH_T.href,
  secondaryLabel: "Listen to Podcast",
  secondaryHref: `${COACH_T.href}#episode`,
  coach: true,
};

const programs = [
  { label: "Coaching & Mentorship", Icon: Users, tone: "text-violet-800" },
  { label: "Programs & Education", Icon: BookOpen, tone: "text-violet-800" },
  { label: "Wellness & Self-Care", Icon: Heart, tone: "text-rose-700" },
  { label: "Military & Family Support", Icon: Star, tone: "text-rose-700" },
  { label: "Bridging the Gap Podcast", Icon: Mic, tone: "text-violet-800" },
];

const primaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#075b41] px-2.5 py-2.5 text-center text-xs font-bold !text-white transition hover:bg-[#064b35] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 min-[380px]:px-4 min-[380px]:text-sm sm:px-6";
const secondaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-slate-400 bg-white px-2.5 py-2.5 text-center text-xs font-bold !text-emerald-900 transition hover:border-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 min-[380px]:px-4 min-[380px]:text-sm sm:px-6";

function WaveFeature() {
  return (
    <div className="absolute inset-0 isolate flex flex-col justify-center overflow-hidden rounded-[1.3rem] border border-slate-200 bg-gradient-to-br from-white via-white to-violet-50 px-3 pb-5 pt-3 shadow-sm sm:px-5 sm:pb-7 sm:pt-4">
      <div className="grid items-center grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-2 sm:gap-4">
        <div className="min-w-0 text-center">
          <p className="font-serif text-[clamp(1.75rem,6.5vw,3.5rem)] font-bold italic leading-none tracking-[-0.07em] !text-[#c91740]">WAVE</p>
          {/* Silhouette traced from the supplied WAVE promotional artwork. */}
          <svg aria-hidden="true" viewBox="0 0 169 114" className="mx-auto -mt-1 h-auto w-[4.5rem] max-w-full text-slate-950 sm:w-28">
            <path fill="currentColor" fillRule="evenodd" d="M12,4L12,8L21,25L24,40L26,43L25,52L20,59L14,74L14,78L18,81L19,106L142,106L143,94L145,92L154,90L154,75L146,53L144,39L146,36L147,29L152,19L158,14L158,12L154,14L152,19L149,21L144,31L141,34L139,34L133,28L130,28L126,30L124,38L120,40L118,37L118,33L114,28L108,27L105,30L102,30L100,25L97,22L92,23L84,33L80,32L79,26L76,24L71,25L67,29L58,27L55,29L51,35L47,34L46,28L42,24L36,24L32,28L31,31L28,31L16,11L16,6Z M78,92L79,91L85,92L86,98L84,100L80,100L78,98Z M129,91L132,90L133,93L130,94Z M119,88L123,90L125,96L124,100L116,99L117,90Z M37,86L42,86L45,89L45,94L42,100L35,99L35,91Z M26,85L28,85L30,89L29,96L27,99L23,97L23,93Z M62,84L64,89L63,98L61,100L53,100L51,98L53,90L55,88L58,88L59,85Z M103,53L106,53L110,58L109,87L111,90L111,97L109,100L99,100L97,98L97,96L103,92L105,66L102,56Z"/>
          </svg>
          <p className="mx-auto mt-1 max-w-52 text-[9px] font-black uppercase leading-tight tracking-wider !text-slate-950 sm:text-xs">Women Achieving Victory Everywhere</p>
        </div>
        <ul className="grid min-w-0 gap-1.5 border-l border-slate-200 pl-2 sm:gap-2.5 sm:pl-4">
          {programs.map(({ label, Icon, tone }) => (
            <li key={label} className="flex items-center gap-1.5 text-[10px] leading-tight font-bold !text-slate-950 sm:text-sm">
              <Icon aria-hidden="true" className={"h-4 w-4 shrink-0 sm:h-5 sm:w-5 " + tone} />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
      <svg aria-hidden="true" viewBox="0 0 600 35" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-3.5 w-full sm:h-5">
        <path d="M0 7C155 65 345 -20 600 5V35H0Z" fill="#c91740"/>
        <path d="M0 25C145 65 390 -5 600 18V35H0Z" fill="#491a71"/>
      </svg>
    </div>
  );
}

function SpotlightCard({ slide, onTrack }: { slide: Slide; onTrack: Props["onTrack"] }) {
  return (
    <article className="grid h-full min-w-0 grid-rows-[1fr_auto] items-stretch gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:grid-rows-1 lg:gap-9">
      <div className="flex min-w-0 flex-col">
        <div className="grid grid-cols-[clamp(3.75rem,22vw,7.5rem)_minmax(0,1fr)] items-center gap-3 sm:gap-4 lg:grid-cols-[9rem_minmax(0,1fr)]">
          <div className="relative aspect-[3/4] w-full max-h-56 overflow-hidden justify-self-center rounded-xl bg-white shadow-sm sm:rounded-2xl">
            {/* Both partners use the same head-and-shoulders portrait proportions. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.headshot.src} alt={slide.headshot.alt} loading="eager" className="absolute inset-0 h-full w-full object-cover object-center" />
          </div>
          <div className="min-w-0 border-l border-[#0D5C3A] pl-3 break-words sm:pl-4">
            <h3 className="!text-[clamp(1.125rem,5.7vw,1.875rem)] !leading-[1.05] !font-black !tracking-[-0.04em] !text-slate-950 lg:!text-[clamp(1.875rem,3.1vw,2.6rem)]">
              {slide.showMeet !== false && <span className="block">Meet</span>}
              {slide.coach ? <>Tanikwa Matthews <span className="inline-block">(Coach T)</span></> : slide.name}
            </h3>
            <p className="mt-1! text-[clamp(0.75rem,3.65vw,1.125rem)] leading-tight font-semibold !text-slate-700 lg:text-xl">{slide.subtitle}</p>
            <div className={"mt-2 inline-flex max-w-full items-center gap-2 rounded-xl border px-2.5 py-2 sm:px-3 " + (slide.coach ? "border-violet-200 bg-violet-50" : "border-emerald-200 bg-emerald-50")}>
              <span className={"grid h-7 w-7 shrink-0 place-items-center rounded-lg sm:h-8 sm:w-8 " + (slide.coach ? "bg-violet-700 text-white" : "bg-[#075b41] text-white")}>
                {slide.coach ? <Mic aria-hidden="true" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" /> : <HeartPulse aria-hidden="true" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />}
              </span>
              <span className="min-w-0">
                <span className={"block text-[11px] font-extrabold leading-tight min-[380px]:text-xs sm:text-sm " + (slide.coach ? "!text-violet-900" : "!text-emerald-900")}>{slide.coach ? "SitGuru Podcaster" : "SitGuru Pet Wellness Partner"}</span>
                <span className={"mt-0.5 block text-[10px] font-semibold leading-tight sm:text-xs " + (slide.coach ? "!text-violet-800" : "!text-emerald-800")}>{slide.coach ? "Founding Creator Partner" : "Animal Chiropractic"}</span>
              </span>
            </div>
          </div>
        </div>
        <p className="mt-3! max-w-2xl flex-1 whitespace-pre-line text-[0.8125rem] leading-normal !text-slate-700 sm:mt-4! sm:text-base sm:leading-7">{slide.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-5 sm:gap-3">
          <Link href={slide.primaryHref} onClick={() => onTrack(slide.coach ? "Coach T: Meet Coach T" : slide.primaryLabel, slide.primaryHref)} className={primaryClass + " " + styles.action}>{slide.primaryLabel}<span aria-hidden="true">→</span></Link>
          <a href={slide.secondaryHref} target={slide.coach ? undefined : "_blank"} rel={slide.coach ? undefined : "noopener noreferrer"} onClick={() => onTrack(slide.coach ? "Coach T: Listen to Podcast" : slide.secondaryLabel, slide.secondaryHref)} className={secondaryClass + " " + styles.action}>{slide.secondaryLabel}<span aria-hidden="true">→</span></a>
        </div>
      </div>
      {/* Shared responsive artwork frame keeps both slides the same size. */}
      <div className="relative min-w-0 aspect-[2.1/1] min-h-[10.5rem] self-center">
        {slide.coach ? <WaveFeature /> : (
          <div className="absolute inset-0 overflow-hidden rounded-[1.3rem] bg-white shadow-sm ring-1 ring-slate-100">
            <Image src={ANNABELS_TOUCH_LOGO} alt={ANNABELS_TOUCH_LOGO_ALT} width={600} height={400} sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw" className="h-full w-full object-contain" />
            <span className="absolute right-2 top-2 rounded-full bg-white/95 px-2.5 py-1.5 text-[10px] font-bold !text-slate-900 shadow-sm sm:right-3 sm:top-3 sm:px-3 sm:py-2 sm:text-xs">📍 Local Partner Feature</span>
          </div>
        )}
      </div>
    </article>
  );
}

// Both cards occupy the same full-width grid cell with matching portrait/artwork frames.
// The inactive slide is invisible and inert, reserving a stable carousel height.
const ROTATION_MS = 10_000;

export default function DrBaldwinPartnerSpotlight({ onTrack }: Props) {
  const [item, setItem] = useState<HomepagePartnerSpotlight | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(0);
  const [rotationEnabled, setRotationEnabled] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const [inView, setInView] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let live = true;
    async function refresh() {
      try {
        const response = await fetch("/api/partners/spotlight", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { spotlight: HomepagePartnerSpotlight | null };
        if (live) setItem(data.spotlight);
      } catch { /* Keep the published creator feature available during backend outages. */ }
      finally { if (live) setLoaded(true); }
    }
    void refresh();
    const interval = setInterval(() => { if (!document.hidden) void refresh(); }, 60_000);
    return () => { live = false; clearInterval(interval); };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    function respectMotionPreference() { if (media.matches) setRotationEnabled(false); }
    respectMotionPreference();
    media.addEventListener("change", respectMotionPreference);
    return () => media.removeEventListener("change", respectMotionPreference);
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!loaded || !node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= 0.15), { threshold: [0, 0.15] });
    observer.observe(node);
    return () => observer.disconnect();
  }, [loaded]);

  const slides: Slide[] = [];
  if (item?.is_published) {
    slides.push({
      id: item.slug,
      name: item.title.startsWith("Meet ") ? item.title.slice(5) : item.title,
      showMeet: item.title.startsWith("Meet "),
      subtitle: item.subtitle,
      description: item.description,
      headshot: getSpotlightHeadshot(item),
      primaryLabel: item.primary_label,
      primaryHref: item.primary_href,
      secondaryLabel: item.secondary_label,
      secondaryHref: item.secondary_href,
      coach: false,
    });
  }
  slides.push(coachSlide);

  const count = slides.length;
  const selected = Math.min(active, count - 1);
  const multiple = count > 1;
  const rotating = multiple && rotationEnabled && inView && !hovered && !focused && !touching;

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((index) => (Math.min(index, count - 1) + 1) % count);
    }, ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [rotating, count, selected]);

  function select(index: number) {
    setActive((index + count) % count);
  }

  if (!loaded) return null;

  const controlClass = "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-emerald-100 bg-emerald-50/60 !text-[#075b41] transition hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:h-11 sm:w-11";

  return (
    <section ref={sectionRef} aria-labelledby="homepage-partner-spotlight-heading" className="bg-white px-3.5 py-6 sm:px-6 sm:py-9 lg:px-8">
      <div className={"mx-auto max-w-7xl " + styles.stack} data-tone={slides[selected].coach ? "wave" : "wellness"} data-stacked={multiple}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
        onPointerLeave={() => setHovered(false)}>
        {multiple && <><span aria-hidden="true" className={styles.backLayer} /><span aria-hidden="true" className={styles.middleLayer} /></>}
        <div className={"relative rounded-[1.6rem] border border-slate-200 bg-white p-[1.125rem] shadow-sm sm:p-7 lg:p-8 " + styles.surface}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="homepage-partner-spotlight-heading" className="!text-xs !font-extrabold uppercase !tracking-[0.18em] !text-emerald-800 sm:!text-sm">Partner Spotlight</h2>
          {multiple && <div role="group" aria-label="Partner spotlight controls" className="flex items-center gap-1">
            <button type="button" className={controlClass} aria-label="Previous partner" onClick={() => select(selected - 1)}><ChevronLeft aria-hidden="true" className="h-5 w-5" /></button>
            <button type="button" className={controlClass} aria-label={rotationEnabled ? "Pause automatic rotation" : "Start automatic rotation"} onClick={() => setRotationEnabled((enabled) => !enabled)}>{rotationEnabled ? <Pause aria-hidden="true" className="h-4 w-4" /> : <Play aria-hidden="true" className="h-4 w-4" />}</button>
            <button type="button" className={controlClass} aria-label="Next partner" onClick={() => select(selected + 1)}><ChevronRight aria-hidden="true" className="h-5 w-5" /></button>
          </div>}
        </div>
        <div role="region" aria-roledescription="carousel" aria-label="Featured SitGuru partners" aria-live={rotating ? "off" : "polite"} tabIndex={multiple ? 0 : undefined}
          className="min-w-0 touch-pan-y focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-800"
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget || !multiple) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              select(selected + (event.key === "ArrowRight" ? 1 : -1));
            }
          }}
          onTouchStart={(event) => {
            if (!multiple || event.touches.length !== 1) return;
            const point = event.touches[0];
            touchStart.current = { x: point.clientX, y: point.clientY };
            setTouching(true);
          }}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            touchStart.current = null;
            setTouching(false);
            const point = event.changedTouches[0];
            if (!start || !point || !multiple) return;
            const dx = point.clientX - start.x;
            const dy = point.clientY - start.y;
            if (Math.abs(dx) > 48 && Math.abs(dx) > 1.3 * Math.abs(dy)) select(selected + (dx < 0 ? 1 : -1));
          }}
          onTouchCancel={() => { touchStart.current = null; setTouching(false); }}>
          <div className="grid min-w-0 grid-cols-1">
            {slides.map((slide, index) => {
              const visible = selected === index;
              return <div key={slide.id} role="group" aria-roledescription="slide" aria-label={index + 1 + " of " + count + ": " + slide.name} aria-hidden={!visible} inert={!visible} data-active={visible} className={"col-start-1 row-start-1 min-w-0 " + styles.slide}>
                <SpotlightCard slide={slide} onTrack={onTrack} />
              </div>;
            })}
          </div>
        </div>
        {multiple && <div className="mt-1 flex justify-center gap-1" aria-label="Choose partner spotlight">
          {slides.map((slide, index) => <button key={slide.id} type="button" aria-label={"Show " + slide.name} aria-current={selected === index ? "true" : undefined} onClick={() => select(index)} className="grid h-8 w-9 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-800"><span aria-hidden="true" data-active={selected === index} className={styles.indicator} /></button>)}
        </div>}
        </div>
      </div>
    </section>
  );
}
