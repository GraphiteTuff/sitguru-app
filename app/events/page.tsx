import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo/site-seo";
import Link from "next/link";
import { CalendarDays, PawPrint, Users } from "lucide-react";
import CommunityEventsMapSearch from "@/components/community/CommunityEventsMapSearch";
import CommunityFeaturedSection from "@/components/community/CommunityFeaturedSection";
import CommunityPetParentCta from "@/components/community/CommunityPetParentCta";
import CommunityJoinOptions from "@/components/community/CommunityJoinOptions";
import { searchNationwideEvents } from "@/lib/community/nationwide-search";
import { parsePlaceRadius, parsePlaceToggleFilters } from "@/lib/community/places-search-scope";
import { parseNationwideFilters } from "@/lib/community/nationwide-search-shared";
import {
  fetchFeaturedCommunityPageEvents,
} from "@/lib/community/queries";
import {
  getPlaceCategory,
  parsePlaceLane,
  type PlaceCategoryId,
} from "@/lib/community/places";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicPageMetadata(
  "/events",
  "Pet Events and Pet-Friendly Places",
  "Discover pet events, adoption gatherings, educational opportunities and pet-friendly places across the US with SitGuru’s community search.",
);

const communityLinks = [
  {
    href: "/events/host",
    label: "Host an Event",
    ready: true,
    description:
      "Pet event planners and managers: publish and update SitGuru Partner Events manually.",
  },
  {
    href: "/partners",
    label: "Partners",
    ready: true,
    description:
      "Discover SitGuru partners — pet businesses, rescues, and local pet friendly venues.",
  },
  {
    href: "/search",
    label: "Local Gurus",
    ready: true,
    description:
      "Find trusted pet Gurus near you for walks, sitting, training, and more.",
  },
  {
    href: "/events?view=places",
    label: "Pet Friendly Places",
    ready: true,
    description:
      "Restaurants, hotels, dog parks, and pet services — scored for how welcome pets really are.",
  },
  {
    href: "/ambassadors",
    label: "Community Groups",
    ready: true,
    description: "Meet SitGuru Ambassadors growing the local pet community.",
  },
];

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function first(value?: string | string[]) {
  return typeof value === "string" ? value : value?.[0] || "";
}

export default async function CommunityPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const view = first(params?.view) === "places" ? "places" : "events";
  const laneParam = first(params?.lane);
  const initialLane = laneParam ? parsePlaceLane(laneParam) : "";
  const categoryParam = first(params?.category);
  const initialCategory = (
    getPlaceCategory(categoryParam) ? categoryParam : ""
  ) as PlaceCategoryId | "";
  const input = new URLSearchParams();
  for (const [key,value] of Object.entries(params || {})) if(first(value))input.set(key,first(value));
  const initialFilters = parseNationwideFilters(input);
  if(view==="places")initialFilters.category="";
  const [featuredEvents, directory] = await Promise.all([
    fetchFeaturedCommunityPageEvents({ limit: 3 }),
    searchNationwideEvents(initialFilters).catch(()=>({events:[],total:0,hasMore:false,lastSyncedAt:null,truncated:false})),
  ]);

  return (
    <main data-event-directory className="min-h-screen bg-[#f8fcfd]">
      <style>{`
        [data-event-directory] {
          background: linear-gradient(115deg,#f0fdf9,#f5f8ff 48%,#f6f3ff) top / 100% 90rem no-repeat #f7f9ff;
        }
        [data-directory-banner] {
          background: linear-gradient(118deg,#d1fae5 0%,#e0f2fe 48%,#ede9fe 100%);
          border: 1px solid #a7f3d0;
          border-radius: 1.5rem;
          margin: 1rem auto 0;
          width: min(1500px, 96%);
        }
        [data-directory-banner] .directory-intro > p:first-child {
          color: #064e3b !important;
        }
        [data-directory-banner] .directory-intro > p:last-of-type {
          margin-top: .8rem;
          color: #334155 !important;
        }
        [data-directory-banner] .directory-intro a:first-child {
          background: linear-gradient(135deg,#1d4ed8,#0369a1);
          color: #fff !important;
        }
        [data-directory-banner] .directory-intro a:first-child:hover { background: #1e40af; }
        [data-event-directory] [data-join-card] {
          background: #ffffff;
          box-shadow: 0 5px 16px #37307512;
        }
        [data-join-card] a, [aria-label="Browse pet event categories"] button {
          --ink: #075985; --tint: #e0f2fe; --edge: #7dd3fc;
        }
        [data-join-card] a:nth-child(2), [aria-label="Browse pet event categories"] button:nth-child(5n+3) {
          --ink: #065f46; --tint: #d1fae5; --edge: #6ee7b7;
        }
        [aria-label="Browse pet event categories"] button:nth-child(5n+4) {
          --ink: #5b21b6; --tint: #ede9fe; --edge: #c4b5fd;
        }
        [aria-label="Browse pet event categories"] button:nth-child(5n+2) {
          --ink: #9f1239; --tint: #ffe4e6; --edge: #fda4af;
        }
        [data-join-card] a:nth-child(3), [aria-label="Browse pet event categories"] button:nth-child(5n) {
          --ink: #78350f; --tint: #fef3c7; --edge: #fbbf24;
        }
        [data-event-directory] [data-join-card] a,
        [data-event-directory] [aria-label="Browse pet event categories"] button {
          background: var(--tint);
          border-color: var(--edge);
          color: var(--ink) !important;
        }
        [data-event-directory] [data-join-card] a:hover,
        [data-event-directory] [aria-label="Browse pet event categories"] button[aria-pressed="true"] {
          background: var(--ink);
          border-color: var(--ink);
          color: white !important;
        }
        [data-event-directory] [aria-label="Browse pet event categories"] button:hover { box-shadow: inset 0 0 0 2px var(--ink); }
        [data-event-directory] div:has(> [aria-label="Browse pet event categories"]) {
          background: #f5f3ff;
          border-color: #ddd6fe;
        }
        [data-event-directory] div:has(> form.space-y-3) { border-top: 4px solid #8171dc; }
        [data-event-directory] form.space-y-3 button[type="submit"] {
          background: #5434ad;
          color: white !important;
        }
        [data-event-directory] form.space-y-3 button[type="submit"]:hover { background: #42268e; }
        [data-event-directory] :is(button,a):focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; box-shadow: 0 0 0 3px white; }
        @media (min-width: 1100px) {
          [data-directory-banner] > div {
            display: grid;
            grid-template-columns: 1.35fr 1fr;
            column-gap: 3rem;
            align-items: center;
          }
          [data-directory-banner] [data-join-card] { margin-top: 0; padding: 1.5rem; }
          [data-directory-banner] > div > p { grid-column: 1 / -1; }
        }
        [data-event-directory] [data-join-card] > p {
          color: #334155 !important;
          margin-bottom: .75rem;
        }
        [data-event-directory] [data-join-card] > p:first-child {
          color: #0f172a !important;
          margin-bottom: .375rem;
        }
        [data-event-directory] input::placeholder {
          color: #475569 !important;
          opacity: 1;
        }
        @media (max-width: 767px) {
          body:has([data-event-directory]) [data-ai-delilah-companion] > .homepage-chat-tip {
            display: none;
          }
        }
      `}</style>
      <section data-directory-banner className="py-6 text-slate-950 sm:py-8">
        <div className="mx-auto max-w-[1500px] px-5 sm:px-6 lg:px-8">
          <div className="directory-intro min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-900">
            SitGuru Pet Events
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight !text-slate-950 sm:text-4xl lg:text-5xl">
            {view === "places" ? "Discover pet-friendly places across America." : "Discover pet events across America."}
          </h1>
          <p className="mt-3 max-w-2xl text-base font-semibold text-slate-700">
            {view === "places" ? "Find restaurants, hotels, dog parks, veterinarians and more in any U.S. city or ZIP code. Explore your neighborhood or plan your next trip with your pets." : "Discover adoption days, pet meetups, fundraisers, and more across all 50 states and D.C. Explore events, RSVP, and join the SitGuru community."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/partners/dashboard/community/events?create=1"
              className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-white px-5 text-sm font-black text-emerald-900"
            >
              Create Event
            </Link>
            <Link
              href="/partners/dashboard/community/events"
              className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-700 to-fuchsia-700 hover:brightness-90 px-5 text-sm font-black !text-white"
            >
              Manage events
            </Link>
          </div>
          </div>
          <div data-join-card className="mt-6 max-w-3xl rounded-2xl border border-white/20 bg-white p-4 text-[#0F2744]">
            <p className="text-base font-black leading-snug">Love pets? Join the SitGuru community — free.</p>
            <p className="text-sm font-semibold leading-relaxed">Find care as a Pet Parent, grow your pet care business as a Guru, or help neighbors connect as an Ambassador.</p>
            <CommunityJoinOptions variant="compact" source="event_directory" campaign="event_directory_join" />
          </div>
          <p className="mt-3 text-sm font-semibold !text-emerald-900">Featured by SitGuru does not mean SitGuru organizes or sponsors third-party events.</p>
        </div>
      </section>

      <CommunityEventsMapSearch
        events={directory.events}
        initialTotal={directory.total}
        initialHasMore={directory.hasMore}
        initialFilters={initialFilters}
        initialView={view}
        initialLane={initialLane}
        initialCategory={initialCategory}
        initialPlaceRadius={parsePlaceRadius(first(params?.radius))}
        initialPlaceToggles={parsePlaceToggleFilters(input)}
      />

      <CommunityFeaturedSection events={featuredEvents} />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <CommunityPetParentCta
            nextPath="/events"
            source="community_hub"
            campaign="community_hub_cta"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {communityLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.16em] text-emerald-700">
                    Community
                  </p>
                  <h2 className="mt-2 text-2xl font-black text-slate-950">
                    {item.label}
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800">
                  Live
                </span>
              </div>
              <p className="mt-3 text-sm font-semibold leading-relaxed text-slate-600">
                {item.description}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: CalendarDays,
              title: "Local events",
              text: "Find adoption days, social meetups, and partner-hosted gatherings.",
            },
            {
              icon: PawPrint,
              title: "Pet friendly by design",
              text: "Filter for pet friendly, free, and family friendly experiences.",
            },
            {
              icon: Users,
              title: "Meet your community",
              text: "Connect with Gurus, partners, and Pet Parents near you.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-3xl border border-slate-200 bg-white p-5"
            >
              <Icon className="h-5 w-5 text-emerald-700" />
              <h3 className="mt-3 text-lg font-black text-slate-950">{title}</h3>
              <p className="mt-2 text-sm font-semibold text-slate-600">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-[2rem] border border-amber-200 bg-amber-50 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-black text-emerald-900">
                Pet Event Planners & Managers
              </p>
              <p className="mt-1 text-sm font-semibold text-emerald-950/80">
                One-click create after a quick Pet Parent signup. Publish as
                SitGuru Partner Events — they always stay first on the map.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/partners/dashboard/community/events?create=1"
                className="inline-flex min-h-11 items-center rounded-2xl bg-emerald-700 px-5 text-sm font-black text-white"
              >
                Create Event
              </Link>
              <Link
                href="/partners/apply?intent=community_events&source=community_hub"
                className="inline-flex min-h-11 items-center rounded-2xl border border-emerald-300 bg-white px-5 text-sm font-black text-emerald-900"
              >
                Apply to host
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
