"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Handshake, Heart, Mic, Star, Users } from "lucide-react";
import { PawIcon } from "@/components/ui/PawIcon";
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
  description: "Tanikwa Matthews, known as Coach T, is the founder and CEO of Women Achieving Victory Everywhere (WAVE) and a SitGuru Podcaster. With over 27 years of military experience, she teaches, coaches and mentors women, youth and military families to overcome adversity and achieve victory. Her Bridging the Gap podcast and WAVE programs empower our community through encouragement, mentorship and personal growth.",
  headshot: { src: COACH_T.avatar, alt: COACH_T.name + " (Coach T)" },
  primaryLabel: "Read spotlight",
  primaryHref: COACH_T.href,
  secondaryLabel: "View partner",
  secondaryHref: COACH_T.website,
  coach: true,
};

const programs = [
  { label: "Coaching & Mentorship", Icon: Users, tone: "text-violet-800" },
  { label: "Programs & Education", Icon: BookOpen, tone: "text-violet-800" },
  { label: "Wellness & Self-Care", Icon: Heart, tone: "text-rose-700" },
  { label: "Military & Family Support", Icon: Star, tone: "text-rose-700" },
  { label: "Bridging the Gap Podcast", Icon: Mic, tone: "text-violet-800" },
];

const primaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#075b41] px-4 py-2.5 text-center text-sm font-bold !text-white transition hover:bg-[#064b35] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:px-6";
const secondaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-slate-400 bg-white px-4 py-2.5 text-center text-sm font-bold !text-emerald-900 transition hover:border-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:px-6";

function WaveFeature() {
  return (
    <div className="relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-violet-50 px-3 pb-8 pt-4 shadow-sm sm:px-6 sm:pb-10 sm:pt-6">
      <div className="grid items-center gap-4 min-[400px]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="min-w-0 text-center">
          <p className="font-serif text-[clamp(2.25rem,7vw,4rem)] font-bold italic leading-none tracking-[-0.07em] !text-[#c91740]">WAVE</p>
          {/* Silhouette traced from the supplied WAVE promotional artwork. */}
          <svg aria-hidden="true" viewBox="0 0 169 114" className="mx-auto -mt-1 h-auto w-32 max-w-full text-slate-950 sm:w-40">
            <path fill="currentColor" fillRule="evenodd" d="M12,4L12,8L21,25L24,40L26,43L25,52L20,59L14,74L14,78L18,81L19,106L142,106L143,94L145,92L154,90L154,75L146,53L144,39L146,36L147,29L152,19L158,14L158,12L154,14L152,19L149,21L144,31L141,34L139,34L133,28L130,28L126,30L124,38L120,40L118,37L118,33L114,28L108,27L105,30L102,30L100,25L97,22L92,23L84,33L80,32L79,26L76,24L71,25L67,29L58,27L55,29L51,35L47,34L46,28L42,24L36,24L32,28L31,31L28,31L16,11L16,6Z M78,92L79,91L85,92L86,98L84,100L80,100L78,98Z M129,91L132,90L133,93L130,94Z M119,88L123,90L125,96L124,100L116,99L117,90Z M37,86L42,86L45,89L45,94L42,100L35,99L35,91Z M26,85L28,85L30,89L29,96L27,99L23,97L23,93Z M62,84L64,89L63,98L61,100L53,100L51,98L53,90L55,88L58,88L59,85Z M103,53L106,53L110,58L109,87L111,90L111,97L109,100L99,100L97,98L97,96L103,92L105,66L102,56Z"/>
          </svg>
          <p className="mx-auto mt-2 max-w-52 text-[10px] font-black uppercase leading-tight tracking-wider !text-slate-950 sm:text-xs">Women Achieving Victory Everywhere</p>
          <p className="mt-2 text-[11px] font-bold !text-violet-800 sm:text-sm">Bridging the Gap · War 2 Wisdom</p>
        </div>
        <ul className="grid min-w-0 gap-2.5 border-t border-slate-200 pt-3 min-[400px]:border-l min-[400px]:border-t-0 min-[400px]:pl-3 min-[400px]:pt-0 sm:pl-5">
          {programs.map(({ label, Icon, tone }) => (
            <li key={label} className="flex items-center gap-2 text-xs font-bold !text-slate-950 sm:text-sm">
              <Icon aria-hidden="true" className={"h-5 w-5 shrink-0 sm:h-6 sm:w-6 " + tone} />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
      <svg aria-hidden="true" viewBox="0 0 600 35" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-5 w-full sm:h-7">
        <path d="M0 7C155 65 345 -20 600 5V35H0Z" fill="#c91740"/>
        <path d="M0 25C145 65 390 -5 600 18V35H0Z" fill="#491a71"/>
      </svg>
    </div>
  );
}

function SpotlightCard({ slide, onTrack }: { slide: Slide; onTrack: Props["onTrack"] }) {
  return (
    <article className="flex h-full min-w-0 flex-col rounded-[1.4rem] border border-slate-200 bg-white p-4 shadow-md sm:rounded-[1.6rem] sm:p-6 lg:p-8">
      <div className="grid min-w-0 grid-cols-[clamp(4.25rem,23vw,8rem)_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-5 lg:grid-cols-[11rem_minmax(0,1fr)]">
        {/* Use the real published portrait rather than a generated likeness. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={slide.headshot.src} alt={slide.headshot.alt} loading="lazy" className={"w-full rounded-xl bg-slate-50 shadow-sm sm:rounded-2xl " + (slide.coach ? "aspect-[4/5] object-contain" : "h-auto max-h-56 object-contain")} />
        <div className="min-w-0 border-l-2 border-[#0D5C3A] pl-3 sm:pl-5">
          <h3 className="break-words !text-[clamp(1.25rem,5.2vw,2.15rem)] !font-black !leading-[1.08] !tracking-[-0.04em] !text-slate-950 lg:!text-4xl">
            {slide.showMeet !== false && <span className="block">Meet</span>}
            {slide.coach ? <>Tanikwa Matthews <span className="block">(Coach T)</span></> : slide.name}
          </h3>
          <p className="mt-1 break-words text-[clamp(0.8rem,3.4vw,1.15rem)] font-semibold leading-tight !text-slate-700 lg:text-xl">{slide.subtitle}</p>
          {slide.coach && <p className="mt-2 flex items-start gap-1.5 text-[11px] font-extrabold leading-tight !text-violet-800 sm:text-sm"><Mic aria-hidden="true" className="h-4 w-4 shrink-0" /> SitGuru Podcaster · Founding Creator Partner</p>}
        </div>
      </div>
      <p className="mt-4 whitespace-pre-line text-sm leading-relaxed !text-slate-700 sm:text-base sm:leading-7">{slide.description}</p>
      <div className="my-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
        <Link href={slide.primaryHref} onClick={() => onTrack(slide.coach ? "Coach T: Read spotlight" : slide.primaryLabel, slide.primaryHref)} className={primaryClass}>{slide.primaryLabel}<span aria-hidden="true">→</span></Link>
        <a href={slide.secondaryHref} target="_blank" rel="noopener noreferrer" onClick={() => onTrack(slide.coach ? "Coach T: View partner" : slide.secondaryLabel, slide.secondaryHref)} className={secondaryClass}>{slide.secondaryLabel}<span aria-hidden="true">→</span></a>
      </div>
      <div className="mt-auto">
        {slide.coach ? <WaveFeature /> : (
          <div className="relative min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
            <Image src={ANNABELS_TOUCH_LOGO} alt={ANNABELS_TOUCH_LOGO_ALT} width={600} height={400} sizes="(min-width: 1280px) 800px, (min-width: 768px) 70vw, 85vw" className="aspect-[2.1/1] h-auto w-full object-contain" />
            <span className="absolute right-2 top-2 rounded-full bg-white/95 px-2.5 py-1.5 text-[10px] font-bold !text-slate-900 shadow-sm sm:right-3 sm:top-3 sm:px-3 sm:py-2 sm:text-xs">📍 Local Partner Feature</span>
          </div>
        )}
      </div>
    </article>
  );
}

export default function DrBaldwinPartnerSpotlight({ onTrack }: Props) {
  const [item, setItem] = useState<HomepagePartnerSpotlight | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);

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

  // Clamp the selected slide if a manager unpublishes Dr. Baldwin during a refresh.
  const selected = Math.min(active, slides.length - 1);
  const multiple = slides.length > 1;

  function select(index: number) {
    const rail = railRef.current;
    if (!rail) return;
    const targetIndex = (index + slides.length) % slides.length;
    const target = rail.children.item(targetIndex) as HTMLElement | null;
    if (!target) return;
    const left = rail.scrollLeft + target.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth - target.clientWidth) / 2;
    rail.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setActive(targetIndex);
  }

  function syncScroll() {
    const rail = railRef.current;
    if (!rail) return;
    const center = rail.getBoundingClientRect().left + rail.clientWidth / 2;
    let closest = 0;
    let distance = Infinity;
    Array.from(rail.children).forEach((child, index) => {
      const rect = child.getBoundingClientRect();
      const nextDistance = Math.abs(rect.left + rect.width / 2 - center);
      if (nextDistance < distance) { closest = index; distance = nextDistance; }
    });
    setActive(closest);
  }

  if (!loaded) return null;

  const arrowClass = "absolute top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white !text-[#075b41] shadow-lg transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:h-12 sm:w-12";

  return (
    <section aria-labelledby="homepage-partner-spotlight-heading" className="bg-white px-3.5 py-6 sm:px-6 sm:py-9 lg:px-8">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-[1.6rem] border border-slate-200 bg-white py-5 shadow-sm sm:py-7 lg:py-8">
        <header className="px-4 text-center sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="homepage-partner-spotlight-heading" className="flex items-center gap-2 !text-sm !font-black uppercase !tracking-[0.15em] !text-[#075b41] sm:!text-xl lg:!text-2xl">
              <PawIcon solid contrast="inherit" size={30} className="shrink-0 text-[#075b41]" />
              Partner Spotlight
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-[11px] font-extrabold !text-emerald-900 sm:text-sm"><Handshake aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5" /> Featured Partners</span>
          </div>
          <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed !text-slate-700 sm:text-base lg:text-lg">Meet the experts, creators, and community partners who help make the SitGuru Pack stronger.</p>
        </header>
        <div className="relative mt-4 sm:mt-6">
          <div ref={railRef} role="region" aria-roledescription="carousel" aria-label="Featured SitGuru partners" tabIndex={0} onScroll={syncScroll} onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              select(selected + (event.key === "ArrowRight" ? 1 : -1));
            }
          }} className={"flex items-stretch gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory pb-3 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-800 " + (multiple ? "px-[8%] sm:gap-4 sm:px-[11%] lg:px-[13%]" : "px-4 sm:px-7")}>
            {slides.map((slide, index) => (
              <div key={slide.id} role="group" aria-roledescription="slide" aria-label={index + 1 + " of " + slides.length + ": " + slide.name} className="min-w-0 basis-full shrink-0 snap-center">
                <SpotlightCard slide={slide} onTrack={onTrack} />
              </div>
            ))}
          </div>
          {multiple && <>
            <button type="button" className={arrowClass + " left-1.5 sm:left-4"} aria-label="Previous partner" onClick={() => select(selected - 1)}><ChevronLeft aria-hidden="true" className="h-6 w-6" /></button>
            <button type="button" className={arrowClass + " right-1.5 sm:right-4"} aria-label="Next partner" onClick={() => select(selected + 1)}><ChevronRight aria-hidden="true" className="h-6 w-6" /></button>
          </>}
        </div>
        {multiple && <div className="flex justify-center gap-1 pt-1" aria-label="Choose partner spotlight">
          {slides.map((slide, index) => <button key={slide.id} type="button" aria-label={"Show " + slide.name} aria-current={selected === index ? "true" : undefined} onClick={() => select(index)} className="grid h-11 w-11 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-800"><span aria-hidden="true" className={"h-3 w-3 rounded-full transition-colors " + (selected === index ? "bg-[#075b41]" : "bg-slate-300")} /></button>)}
        </div>}
      </div>
    </section>
  );
}
