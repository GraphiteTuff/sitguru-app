"use client";

import { useBrowserSnapshot } from "@/hooks/useBrowserSnapshot";
import { useEffect, useMemo, useState } from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  CalendarDays,
  LocateFixed,
  MapPin,
  PawPrint,
  Search,
} from "lucide-react";
import ProviderMap from "@/components/ProviderMap";
import EventAttendingButtons from "@/components/community/EventAttendingButtons";
import PlaceListCard from "@/components/community/PlaceListCard";
import {
  formatEventCountyState,
  formatEventDateRange,
  getEventCardImage,
} from "@/lib/community/format";
import {
  getEventBannerHref,
  isExternalEventLink,
  isGoogleDiscoveryEvent,
} from "@/lib/community/event-preview";
import { isHomepageDemoEvent } from "@/lib/community/homepage-demo-events";
import {
  readCommunityLocationPreference,
  saveCommunityLocationPreference,
} from "@/lib/community/location-preference";
import CommunityCountySuggestInput from "@/components/community/CommunityCountySuggestInput";
import { PLACE_RADIUS_OPTIONS, parsePlaceRadius, writePlaceToggleFilters, type PlaceRadius, type PlaceToggleFilters } from "@/lib/community/places-search-scope";
import { US_EVENT_STATES, statePlaceAnchor } from "@/lib/community/nationwide-markets";
import { EMPTY_NATIONWIDE_FILTERS, nationwideFilterParams, type NationwideEventFilters } from "@/lib/community/nationwide-search-shared";
import { defaultMetroChips, US_METRO_CHIPS } from "@/lib/community/us-metros";
import { mergeUniqueCommunityEvents } from "@/lib/community/dedupe-events";
import type { CommunityEventWithPartner } from "@/lib/community/types";
import {EVENT_PROMOTION_CATEGORIES,getEventPromotionInfo,eventPromotionExpiry} from "@/lib/community/event-taxonomy";
import { placeGlyph } from "@/lib/community/place-icons";
import {
  LANE_SEARCH_PLACEHOLDERS,
  PLACE_LANES,
  categoriesForLane,
  type PetFriendlyPlace,
  type PlaceCategoryId,
  type PlaceLane,
} from "@/lib/community/places";

type Filters = NationwideEventFilters;
const EMPTY_FILTERS=EMPTY_NATIONWIDE_FILTERS;
const DEFAULT_CENTER: [number,number]=[39.5,-98.35];

function eventToMapMarker(event: CommunityEventWithPartner) {
  const href = getEventBannerHref(event);
  const { compactDate, timeLabel } = formatEventDateRange(
    event.start_at,
    event.end_at,
    event.timezone,
  );
  const description = (
    event.short_description ||
    event.description ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  const googleDiscovery = isGoogleDiscoveryEvent(event);
  const curated = isHomepageDemoEvent(event.id);
  const badges = [
    event.is_free ? "Free" : null,
    event.pet_friendly ? "Pet Friendly" : null,
    googleDiscovery || curated ? "Pet Event" : "SitGuru Partner Event",
  ].filter(Boolean) as string[];

  return {
    id: event.id,
    __sitguruMapMarkerId: `event:${event.id}`,
    __sitguruMapKind: "event",
    __sitguruCanBook: true,
    kind: "event",
    title: formatEventCountyState(event),
    name: event.title,
    headline: description,
    short_description: description,
    description,
    whenLabel: [compactDate, timeLabel].filter(Boolean).join(" · "),
    venue_name: event.venue_name || "",
    city: event.city || event.featured_market_city || "",
    state: event.state || event.featured_market_state || "",
    latitude: event.latitude,
    longitude: event.longitude,
    radius_miles: 1,
    profileHref: href,
    href,
    ctaLabel: "RSVP on SitGuru",
    badges,
    avatar_url: event.image_card_url || event.image_hero_url || null,
  };
}

function EventListCard({
  event,
  highlighted,
  onHighlight,
}: {
  event: CommunityEventWithPartner;
  highlighted: boolean;
  onHighlight: () => void;
}) {
  const imageUrl = getEventCardImage(event);
  const { compactDate, timeLabel } = formatEventDateRange(
    event.start_at,
    event.end_at,
    event.timezone,
  );
  const href = getEventBannerHref(event);
  const external = isExternalEventLink(event);
  const googleDiscovery = isGoogleDiscoveryEvent(event);
  const curated = isHomepageDemoEvent(event.id);
  const categoryInfo=getEventPromotionInfo(event);
  const sourceLabel =
    googleDiscovery || curated ? "Featured by SitGuru" : "SitGuru Partner Event";
  const description = (
    event.short_description ||
    event.description ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim();
  const blurb =
    description.length > 110
      ? `${description.slice(0, 107).trim()}…`
      : description;

  const body = (
    <>
      <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:h-[128px] sm:w-[128px]">
        {imageUrl ? (
          <Image
            src={imageUrl}
            unoptimized
            alt={event.title}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 128px"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-emerald-700">
            <PawPrint className="h-8 w-8 opacity-50" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-black leading-snug text-slate-950 sm:text-xl">
                {event.title}
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.08em] ${
                  googleDiscovery || curated
                    ? "bg-slate-100 text-slate-700"
                    : "bg-emerald-50 text-emerald-800"
                }`}
              >
                {sourceLabel}
              </span>
            </div>
            <p className="mt-1 text-sm font-bold text-emerald-800">
              {formatEventCountyState(event)}
            </p>
            {blurb ? (
              <p className="mt-2 line-clamp-2 text-sm font-semibold leading-5 text-slate-600">
                {blurb}
              </p>
            ) : null}
          </div>
          <div className="min-w-[76px] rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-center sm:min-w-[88px]">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-emerald-700">
              {compactDate.split(" ")[0]}
            </p>
            <p className="mt-0.5 text-2xl font-black leading-none text-slate-950 sm:text-3xl">
              {compactDate.split(" ")[1]}
            </p>
          </div>
        </div>

        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600">
          <CalendarDays className="h-4 w-4 shrink-0 text-emerald-700" />
          <span className="min-w-0 break-words">{timeLabel}</span>
        </p>
        <p className="mt-1 inline-flex items-start gap-1.5 text-sm font-semibold text-slate-600">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span className="min-w-0 break-words">
            {event.venue_name ||
              [event.city, event.state].filter(Boolean).join(", ") ||
              "Location TBA"}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {event.is_free ? (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800">
              Free
            </span>
          ) : null}
          {event.pet_friendly ? (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800">
              Pet Friendly
            </span>
          ) : null}
          <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-black text-sky-800">{categoryInfo.label}</span>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <span className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 sm:w-auto">
            View details
          </span>
          {googleDiscovery ? (
            <span className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-emerald-700 px-4 text-sm font-semibold text-white sm:w-auto">
              RSVP on SitGuru
            </span>
          ) : null}
        </div>
      </div>
    </>
  );

  const shellClass = `rounded-[24px] border bg-white p-4 shadow-[0_8px_26px_rgba(15,23,42,0.05)] transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md sm:rounded-[28px] sm:p-5 ${
    highlighted
      ? "border-emerald-400 ring-4 ring-emerald-100"
      : "border-slate-200"
  }`;
  const linkClass =
    "flex flex-col gap-4 sm:flex-row focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 rounded-[20px]";

  return (
    <article
      className={shellClass}
      onMouseEnter={onHighlight}
      onFocus={onHighlight}
    >
      {external ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {body}
        </a>
      ) : (
        <Link href={href} className={linkClass}>
          {body}
        </Link>
      )}
      <div className="mt-4 border-t border-slate-100 pt-3">
        <EventAttendingButtons
          eventId={event.id}
          eventSlug={event.slug}
          compact
        />
      </div>
    </article>
  );
}

function placeToMapMarker(place: PetFriendlyPlace) {
  return {
    id: place.id,
    __sitguruMapMarkerId: place.id,
    __sitguruMapKind: "place",
    __sitguruCanBook: false,
    kind: "place",
    title: place.petFriendlyLabel,
    name: place.name,
    headline: place.reasons[0] || place.categoryLabel,
    short_description: place.reasons.slice(0, 3).join(" · "),
    description: place.editorialSummary || place.reasons.join(" · "),
    whenLabel: place.hoursLabel || "",
    venue_name: place.address,
    city: place.city,
    state: place.state,
    latitude: place.latitude,
    longitude: place.longitude,
    radius_miles: 0.4,
    profileHref: place.googleMapsUrl || place.websiteUrl || "/events?view=places",
    href: place.googleMapsUrl || place.websiteUrl || "/events?view=places",
    ctaLabel: place.category === "vet_er" ? "Call / Directions" : "Directions",
    badges: [
      place.categoryLabel,
      `Pet Friendliness ${place.petFriendlyScore.toFixed(1)}`,
      place.category === "vet_er" ? "ER" : null,
    ].filter(Boolean) as string[],
    avatar_url: place.photoUrl,
    photoAttribution: place.photoAttribution,
    placeCategory: place.category,
    placeLane: place.lane,
    placeGlyph: placeGlyph(place.category, place.lane),
  };
}

function resultCountLabel(count: number, noun: string, nearby: boolean) {
  const label = `${count} ${noun}${count === 1 ? "" : "s"}`;
  return nearby ? `${label} nearby` : label;
}

function syncCommunityView(
  view: "events" | "places",
  lane: PlaceLane | "",
  category: string,
) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (view === "places") {
    url.searchParams.set("view", "places");
    if (lane) url.searchParams.set("lane", lane);
    else url.searchParams.delete("lane");
    if (category) url.searchParams.set("category", category);
    else url.searchParams.delete("category");
  } else {
    url.searchParams.delete("view");
    url.searchParams.delete("lane");
    url.searchParams.delete("category");
  }
  window.history.replaceState({}, "", `${url.pathname}${url.search}`);
}

export default function CommunityEventsMapSearch({
  events,
  initialView = "events",
  initialLane = "",
  initialCategory = "",
  initialFilters = EMPTY_FILTERS,
  initialTotal = events.length,
  initialHasMore = false,
  initialPlaceRadius = 20,
  initialPlaceToggles = {highlyFriendly:false,dogsIndoors:false,outdoor:false,openNow:false},
}: {
  events: CommunityEventWithPartner[];
  initialView?: "events" | "places";
  initialLane?: PlaceLane | "";
  initialCategory?: PlaceCategoryId | "";
  initialFilters?: NationwideEventFilters;
  initialTotal?: number;
  initialHasMore?: boolean;
  initialPlaceRadius?: PlaceRadius;
  initialPlaceToggles?: PlaceToggleFilters;
}) {
  const router=useRouter();
  const [clock,setClock]=useState(Date.now);
  const [view, setView] = useState<"events" | "places">(initialView);
  const [lane, setLane] = useState<PlaceLane | "">(initialLane);
  const [placeCategory, setPlaceCategory] = useState<PlaceCategoryId | "">(
    initialCategory,
  );
  const [highlyFriendly, setHighlyFriendly] = useState(initialPlaceToggles.highlyFriendly);
  const [dogsIndoors, setDogsIndoors] = useState(initialPlaceToggles.dogsIndoors);
  const [outdoorPatio, setOutdoorPatio] = useState(initialPlaceToggles.outdoor);
  const [openNow, setOpenNow] = useState(initialPlaceToggles.openNow);
  const [places, setPlaces] = useState<PetFriendlyPlace[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [radius, setRadius] = useState<PlaceRadius>(initialPlaceRadius);
  const [placeCenter, setPlaceCenter] = useState<{latitude: number; longitude: number; label: string} | null>(null);
  const [placeNeedsLocation, setPlaceNeedsLocation] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [placesErrorCode, setPlacesErrorCode] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [draft, setDraft] = useState<Filters>(initialFilters);
  const [remoteEvents,setRemoteEvents]=useState(events);
  const [eventTotal,setEventTotal]=useState(initialTotal);
  const [hasMoreEvents,setHasMoreEvents]=useState(initialHasMore);
  const [eventPage,setEventPage]=useState(1);
  const [searchRevision,setSearchRevision]=useState(0);
  const [eventLoading,setEventLoading]=useState(!events.length);
  const [eventError,setEventError]=useState("");
  const [eventTruncated,setEventTruncated]=useState(false);
  const [mobileMap,setMobileMap]=useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [locationReady, setLocationReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [deviceCenter, setDeviceCenter] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  useEffect(()=>{
    const timer=setInterval(()=>setClock(Date.now()),60000);
    const refresh=setInterval(()=>{if(!document.hidden){setEventPage(1);setSearchRevision(v=>v+1);router.refresh();}},3600000);
    return ()=>{clearInterval(timer);clearInterval(refresh);};
  },[router]);

  async function locateFromDevice() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationReady(true);
      return false;
    }

    setLocating(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 10 * 60 * 1000,
        });
      });
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const response = await fetch(
        `/api/community/locate?lat=${encodeURIComponent(String(latitude))}&lng=${encodeURIComponent(String(longitude))}`,
      );
      const payload = (await response.json()) as {
        city?: string;
        county?: string;
        state?: string;
      };
      const next = {
        ...EMPTY_FILTERS,
        county: payload.county || "",
        city: view==="events" && payload.county ? "" : payload.city || "",
        state: payload.state || "",
      };
      setDraft(next);
      applySearch(next);
      setDeviceCenter({ latitude, longitude });
      saveCommunityLocationPreference({
        county: next.county,
        city: next.city,
        state: next.state,
        latitude,
        longitude,
        source: "device",
      });
      return true;
    } catch {
      return false;
    } finally {
      setLocating(false);
      setLocationReady(true);
    }
  }

  const locationSnapshot = useBrowserSnapshot(() => JSON.stringify(readCommunityLocationPreference()), null);
  if (!locationReady && locationSnapshot !== null) {
    const preference = JSON.parse(locationSnapshot) as ReturnType<typeof readCommunityLocationPreference>;

    const explicitLocation = Boolean(initialFilters.county || initialFilters.city || initialFilters.state);
    if (initialView === "places" && !explicitLocation) {
      const saved = {...initialFilters, county: preference.county || (!preference.city && !preference.state ? preference.zip : "") || "", city: preference.city || "", state: preference.state || ""};
      setDraft(saved);
      setFilters(saved);
      if (preference.source === "device" && Number.isFinite(preference.latitude) && Number.isFinite(preference.longitude)) {
        setDeviceCenter({latitude: preference.latitude as number, longitude: preference.longitude as number});
      }
    }

    setLocationReady(true);
  }

  const hasPlaceAnchor = Boolean(
    filters.county || filters.city || filters.state || deviceCenter,
  );

  const placesRequest = [view,lane,placeCategory,highlyFriendly,dogsIndoors,outdoorPatio,openNow,radius,searchRevision,filters.q,filters.county,filters.city,filters.state,locationReady,hasPlaceAnchor,deviceCenter?.latitude,deviceCenter?.longitude] as const;
  const [previousPlacesRequest, setPreviousPlacesRequest] = useState<typeof placesRequest | null>(null);
  if (!previousPlacesRequest || placesRequest.some((value, i) => value !== previousPlacesRequest[i])) {
    setPreviousPlacesRequest(placesRequest);
    if (view === "places" && locationReady) {
      setPlaces([]);
      setPlaceCenter(null);
      setPlaceNeedsLocation(false);
      setPlacesLoading(hasPlaceAnchor);
      setPlacesError(null);
      setPlacesErrorCode(null);
    }
  }

  useEffect(() => {
    if (view !== "places" || !locationReady) return;
    if (!hasPlaceAnchor) return;
    const controller = new AbortController();
    const params = new URLSearchParams({radius: String(radius)});
    if (filters.q) params.set("q", filters.q);
    if (filters.county) params.set("county", filters.county);
    if (filters.city) params.set("city", filters.city);
    if (filters.state) params.set("state", filters.state);
    if (deviceCenter) {
      params.set("lat", String(deviceCenter.latitude));
      params.set("lng", String(deviceCenter.longitude));
    }
    if (lane) params.set("lane", lane);
    if (placeCategory) params.set("category", placeCategory);
    if (highlyFriendly) params.set("highlyFriendly", "true");
    if (dogsIndoors) params.set("dogsIndoors", "true");
    if (outdoorPatio) params.set("outdoor", "true");
    if (openNow) params.set("openNow", "true");

    fetch(`/api/community/places?${params.toString()}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = (await response.json()) as {
          places?: PetFriendlyPlace[];
          error?: string;
          code?: string;
          center?: {latitude: number; longitude: number; label: string} | null;
          needsLocation?: boolean;
        };
        if (!response.ok) {
          const err = new Error(
            payload.error || "Place search failed.",
          ) as Error & { code?: string };
          err.code = payload.code;
          throw err;
        }
        if (controller.signal.aborted) return;
        setPlaces(payload.places || []);
        setPlaceCenter(payload.center || null);
        setPlaceNeedsLocation(Boolean(payload.needsLocation));
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setPlaces([]);
        const err = error as Error & { code?: string };
        setPlacesError(err?.message || "Place search failed.");
        setPlacesErrorCode(err?.code || "google_unavailable");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPlacesLoading(false);
      });

    return () => controller.abort();
  }, [
    view,
    lane,
    placeCategory,
    highlyFriendly,
    dogsIndoors,
    outdoorPatio,
    openNow,
    radius,
    searchRevision,
    filters.q,
    filters.county,
    filters.city,
    filters.state,
    locationReady,
    hasPlaceAnchor,
    deviceCenter,
  ]);

  // Keep manual searches shareable; never put precise device coordinates into a URL.
  useEffect(() => {
    if (view !== "places" || !locationReady) return;
    const params = new URLSearchParams({view:"places", radius:String(radius)});
    if (lane) params.set("lane",lane);
    if (placeCategory) params.set("category",placeCategory);
    for (const key of ["q","county","city","state"] as const) if (filters[key]) params.set(key,filters[key]);
    writePlaceToggleFilters(params,{highlyFriendly,dogsIndoors,outdoor:outdoorPatio,openNow});
    window.history.replaceState({}, "", `/events?${params}`);
  }, [view,lane,placeCategory,radius,filters,locationReady,highlyFriendly,dogsIndoors,outdoorPatio,openNow]);

  const eventParams=nationwideFilterParams(filters).toString();
  const eventRequest=`${eventParams}|${eventPage}|${searchRevision}|${view}`;
  const [previousEventRequest,setPreviousEventRequest]=useState(eventRequest);
  if(previousEventRequest!==eventRequest){
    setPreviousEventRequest(eventRequest);
    if(view==="events"){
      setEventLoading(true);
      setEventError("");
      if(eventPage===1){
        setRemoteEvents([]);
        setEventTotal(0);
        setHasMoreEvents(false);
      }
    }
  }
  useEffect(()=>{
    if(view!=="events")return;
    const controller=new AbortController();
    const params=new URLSearchParams(eventParams);
    params.set("page",String(eventPage));
    fetch(`/api/community/events/search?${params}`,{signal:controller.signal})
      .then(async response=>{
        const payload=await response.json();
        if(!response.ok)throw new Error(payload.error||"Event search failed.");
        if(controller.signal.aborted)return;
        setRemoteEvents(previous=>eventPage===1?payload.events:mergeUniqueCommunityEvents(previous,payload.events,previous.length+payload.events.length+1));
        setEventTotal(payload.total);
        setHasMoreEvents(payload.hasMore);
        setEventTruncated(payload.truncated);
      })
      .catch(error=>{
        if(!controller.signal.aborted)setEventError(error instanceof Error?error.message:"Event search failed.");
      })
      .finally(()=>{if(!controller.signal.aborted)setEventLoading(false);});
    return ()=>controller.abort();
  },[eventParams,eventPage,searchRevision,view]);
  const filtered=useMemo(()=>remoteEvents.filter(e=>eventPromotionExpiry(e)>clock),[remoteEvents,clock]);
  const groupedByCounty=useMemo(()=>{
    const groups=new Map<string,CommunityEventWithPartner[]>();
    for(const event of filtered){
      const key=formatEventCountyState(event)||"Location TBA";
      groups.set(key,[...(groups.get(key)||[]),event]);
    }
    return [...groups].map(([county,events])=>({county,events}));
  },[filtered]);

  const markers = useMemo(
    () =>
      view === "places"
        ? places.map(placeToMapMarker)
        : filtered.map(eventToMapMarker),
    [view, places, filtered],
  );

  const mapCenter = useMemo<[number, number] | undefined>(() => {
    if (view === "places" && placeCenter) return [placeCenter.latitude, placeCenter.longitude];
    const source =
      view === "places"
        ? places.map((place) => ({
            latitude: place.latitude,
            longitude: place.longitude,
          }))
        : filtered;
    const withCoords = source.find(
      (item) =>
        Number.isFinite(Number(item.latitude)) &&
        Number.isFinite(Number(item.longitude)) &&
        Number(item.latitude) !== 0 &&
        Number(item.longitude) !== 0,
    );
    if (withCoords?.latitude != null && withCoords?.longitude != null) {
      return [Number(withCoords.latitude), Number(withCoords.longitude)];
    }
    return DEFAULT_CENTER;
  }, [view, places, filtered, placeCenter]);

  const activeFilterCount = [
    filters.q,
    filters.county,
    filters.city,
    filters.state,
    view === "events" ? filters.category : placeCategory,
    view === "events" ? filters.dateFrom : "",
    view === "events" ? filters.dateTo : "",
    view === "events" && filters.freeOnly ? "1" : "",
    view === "events" && filters.petFriendlyOnly ? "1" : "",
    view === "places" && highlyFriendly ? "1" : "",
    view === "places" && dogsIndoors ? "1" : "",
    view === "places" && outdoorPatio ? "1" : "",
    view === "places" && openNow ? "1" : "",
  ].filter(Boolean).length;

  function applySearch(next: Filters = draft) {
    const normalized = { ...next };
    if (
      normalized.dateFrom &&
      normalized.dateTo &&
      normalized.dateFrom > normalized.dateTo
    ) {
      // Swap if user picked an inverted range.
      const swap = normalized.dateFrom;
      normalized.dateFrom = normalized.dateTo;
      normalized.dateTo = swap;
      setDraft(normalized);
    }
    setFilters(normalized);
    if (normalized.county !== filters.county || normalized.city !== filters.city || normalized.state !== filters.state) setDeviceCenter(null);
    setEventPage(1);
    setSearchRevision(v=>v+1);
    setHighlightedId(null);
    if(view==="events" && typeof window!=="undefined"){
      const params=nationwideFilterParams(normalized);
      window.history.replaceState({}, "", `/events${params.size?"?"+params:""}`);
    }
    if (normalized.county || normalized.city || normalized.state) {
      saveCommunityLocationPreference({
        county: normalized.county,
        city: normalized.city,
        state: normalized.state,
        source: "manual",
        latitude: NaN,
        longitude: NaN,
      });
    }
  }

  function clearFilters() {
    setDraft(EMPTY_FILTERS);
    setDeviceCenter(null);
    setRadius(20);
    setLane("");
    setPlaceCategory("");
    setHighlyFriendly(false);
    setDogsIndoors(false);
    setOutdoorPatio(false);
    setOpenNow(false);
    applySearch(EMPTY_FILTERS);
  }

  function changeView(next: "events" | "places") {
    setView(next);
    setHighlightedId(null);
    if (next === "places") {
      setLane("");
      setPlaceCategory("");
      syncCommunityView("places", "", "");
      return;
    }
    syncCommunityView(next, lane, placeCategory);
  }

  function changeLane(next: PlaceLane | "", category: PlaceCategoryId | "" = "") {
    setView("places");
    setLane(next);
    setPlaceCategory(category);
    if (next === "services" || next === "play") setDogsIndoors(false);
    if (next === "services") { setHighlyFriendly(false); setOutdoorPatio(false); }
    setHighlightedId(null);
    syncCommunityView("places", next, category);
  }

  function applyDatePreset(preset: "today" | "weekend" | "week" | "month") {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    let from = today;
    let to = today;

    if (preset === "weekend") {
      const day = today.getDay(); // 0 Sun … 6 Sat
      const daysUntilSaturday = day===0 ? 0 : (6 - day + 7) % 7;
      from = new Date(today);
      from.setDate(today.getDate() + daysUntilSaturday);
      to = new Date(from);
      to.setDate(from.getDate() + (day===0?0:1));
    } else if (preset === "week" || preset === "month") {
      to = new Date(today);
      to.setDate(today.getDate() + (preset==="month"?29:6));
    }

    const ymd = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };

    const next = {
      ...draft,
      dateFrom: ymd(from),
      dateTo: ymd(to),
    };
    setDraft(next);
    applySearch(next);
  }

  return (
    <section className="pb-4">
      <div className="mx-auto max-w-[1500px] px-5 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <div className="mb-6 max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">
            Local pet life
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            {view === "places"
              ? "Go where tails are truly welcome"
              : "Find pet events nationwide"}
          </h2>
          <p className="mt-2 text-sm font-semibold text-slate-600 sm:text-base">
            {view === "places"
              ? "Explore pet-friendly places in all 50 states and Washington, D.C. Choose any city, ZIP, or county, then select a distance and category."
              : "Browse upcoming listings across the United States, or select your city, county or ZIP to find events near home."}
          </p>
          <div className="mt-5 inline-flex rounded-full border border-slate-200 bg-slate-50 p-1">
            {(
              [
                ["events", "Events"],
                ["places", "Pet-Friendly Places"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => changeView(id)}
                className={`rounded-full px-4 py-2 text-sm font-black transition ${
                  view === id
                    ? "bg-emerald-700 text-white"
                    : "text-slate-700 hover:bg-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {view==="events"?<div className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
          <p className="mb-3 text-xs font-black uppercase tracking-wider text-emerald-900">Explore events by type · Powered by SitGuru</p>
          <div className="flex gap-2 overflow-x-auto pb-2" aria-label="Browse pet event categories">
            <button type="button" aria-pressed={!filters.category} onClick={()=>{setDraft(v=>({...v,category:""}));applySearch({...filters,category:""});}}
              className={`min-h-10 shrink-0 rounded-full border px-4 text-xs font-black ${!filters.category?"border-emerald-700 bg-emerald-700 text-white":"border-emerald-200 bg-white text-emerald-900"}`}>All Events</button>
            {EVENT_PROMOTION_CATEGORIES.map(item=>
              <button type="button" key={item.id} aria-pressed={filters.category===item.id} onClick={()=>{setDraft(v=>({...v,category:item.id}));applySearch({...filters,category:item.id});}}
                className={`min-h-10 shrink-0 rounded-full border px-4 text-xs font-black ${filters.category===item.id?"border-emerald-700 bg-emerald-700 text-white":"border-emerald-200 bg-white text-emerald-900"}`}>{item.label}</button>)}
          </div>
          <p className="mt-1 text-xs font-semibold text-slate-600">Events are listed by their organizers. Times are shown in the event’s local time zone.</p>
        </div>:null}
        <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_18px_60px_rgba(15,23,42,0.08)] sm:rounded-[28px] sm:p-6">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              applySearch(draft);
            }}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
              {view === "events" ? (
              <label className="block min-w-0">
                <span className="mb-2 block text-sm font-semibold text-slate-800">
                  Category
                </span>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft((current) => ({
                      ...current,
                      category: e.target.value,
                    }))
                  }
                  className="min-h-12 w-full appearance-none rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 sm:text-sm"
                >
                  <option value="">All categories</option>
                  {EVENT_PROMOTION_CATEGORIES.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </label>
              ) : null}

              <label className="block min-w-0">
                <span className="mb-2 block text-sm font-semibold text-slate-800">
                  County / ZIP
                </span>
                <CommunityCountySuggestInput
                  value={draft.county}
                  stateValue={draft.state}
                  placeholder="County, city or ZIP"
                  onChange={(county) =>
                    setDraft((current) => ({
                      ...current,
                      county,
                      ...(/^\d{5}$/.test(county) ? { city: "", state: "" } : {}),
                    }))
                  }
                  onSelect={(hit) => {
                    const next = {
                      ...draft,
                      county: hit.kind==="zip" && hit.zip ? hit.zip : hit.kind==="city" ? "" : hit.county_name,
                      state: hit.state,
                      city: hit.kind==="city" ? hit.city || "" : "",
                    };
                    setDraft(next);
                  }}
                />
              </label>

              <label className="block min-w-0">
                <span className="mb-2 block text-sm font-semibold text-slate-800">
                  City
                </span>
                <input
                  value={draft.city}
                  onChange={(e) =>
                    setDraft((current) => ({ ...current, city: e.target.value, county: /^\d{5}$/.test(current.county) ? "" : current.county }))
                  }
                  placeholder="Any U.S. city"
                  className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 sm:text-sm"
                />
              </label>

              <label className="block min-w-0">
                <span className="mb-2 block text-sm font-semibold text-slate-800">
                  State
                </span>
                <select value={draft.state} onChange={e=>setDraft(current=>({...current,state:e.target.value,city:current.state&&current.state!==e.target.value?"":current.city,county:current.state&&current.state!==e.target.value?"":current.county}))}
                  className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none focus:border-emerald-500 sm:text-sm">
                  <option value="">All states</option>
                  {US_EVENT_STATES.map(state=><option key={state.code} value={state.code}>{state.name}</option>)}
                </select>
              </label>

              {view === "places" && <label className="block min-w-0">
                <span className="mb-2 block text-sm font-semibold text-slate-800">Distance</span>
                <select value={radius} onChange={e=>setRadius(parsePlaceRadius(e.target.value))} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none focus:border-emerald-500 sm:text-sm">
                  {PLACE_RADIUS_OPTIONS.map(miles=><option key={miles} value={miles}>{miles} miles</option>)}
                </select>
              </label>}
              {view === "events" ? (
              <>
              <label className="block min-w-0">
                <span className="mb-2 block text-sm font-semibold text-slate-800">
                  From date
                </span>
                <input
                  type="date"
                  value={draft.dateFrom}
                  onChange={(e) =>
                    setDraft((current) => ({
                      ...current,
                      dateFrom: e.target.value,
                    }))
                  }
                  className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 sm:text-sm"
                />
              </label>

              <label className="block min-w-0">
                <span className="mb-2 block text-sm font-semibold text-slate-800">
                  To date
                </span>
                <input
                  type="date"
                  value={draft.dateTo}
                  min={draft.dateFrom || undefined}
                  onChange={(e) =>
                    setDraft((current) => ({
                      ...current,
                      dateTo: e.target.value,
                    }))
                  }
                  className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 sm:text-sm"
                />
              </label>
              </>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <label className="block min-w-0">
                <span className="mb-2 block text-sm font-semibold text-slate-800">
                  {view === "places" ? "Search places" : "Search events"}
                </span>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={draft.q}
                    onChange={(e) =>
                      setDraft((current) => ({ ...current, q: e.target.value }))
                    }
                    placeholder={
                      view === "places"
                        ? lane
                          ? LANE_SEARCH_PLACEHOLDERS[lane]
                          : "Restaurants, hotels, dog parks, vets…"
                        : "Adoption, meetup, festival…"
                    }
                    className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 sm:text-sm"
                  />
                </div>
              </label>

              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-emerald-700 px-5 text-sm font-semibold text-white transition hover:bg-emerald-800 sm:flex-none sm:px-6"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  Clear
                </button>
              </div>
            </div>
          </form>

          {view === "places" ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-3">
                <p className="mb-2 text-sm font-bold text-slate-900">{draft.state ? "Explore cities in this state" : "Popular U.S. destinations"}</p>
                <div className="flex flex-wrap gap-2">
                  {(draft.state ? [statePlaceAnchor(draft.state), ...US_METRO_CHIPS.filter(city=>city.state===draft.state)].filter(city=>city!==null).filter((city,index,list)=>list.findIndex(item=>item.city===city.city)===index) : defaultMetroChips(10)).map(city=><button key={`${city.city}-${city.state}`} type="button" onClick={()=>{const next={...draft,city:city.city,state:city.state,county:""};setDraft(next);applySearch(next);}} className="min-h-10 rounded-full border border-sky-200 bg-white px-3 text-xs font-bold text-sky-900 hover:bg-sky-100">{city.city}, {city.state}</button>)}
                </div>
                <p className="mt-2 text-xs text-slate-700">Search any other city or ZIP above. State-only searches start in a representative city.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => changeLane("")}
                  className={`rounded-full px-3 py-1.5 text-xs font-black transition ${
                    !lane
                      ? "bg-emerald-700 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                  }`}
                >
                  All places
                </button>
                {PLACE_LANES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => changeLane(item.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-black transition ${
                      lane === item.id
                        ? "bg-emerald-700 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-xs font-semibold text-slate-500">
                {lane
                  ? PLACE_LANES.find((item) => item.id === lane)?.hint
                  : "Restaurants, stays, parks, and pet services — pick a lane to narrow."}
              </p>
              {lane ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => changeLane(lane, "")}
                  className={`rounded-full px-3 py-1.5 text-xs font-black transition ${
                    !placeCategory
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  All
                </button>
                {categoriesForLane(lane).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => changeLane(lane, item.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-black transition ${
                      placeCategory === item.id
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ["highly", "Highly pet friendly", highlyFriendly, () => setHighlyFriendly((v) => !v)],
                    ["indoors", "Dogs indoors", dogsIndoors, () => setDogsIndoors((v) => !v)],
                    ["outdoor", "Outdoor patio", outdoorPatio, () => setOutdoorPatio((v) => !v)],
                    ["open", "Open now", openNow, () => setOpenNow((v) => !v)],
                  ] as const
                )
                  .filter(([id]) => {
                    if (lane === "services") return id === "open";
                    if (lane === "play") return id !== "indoors";
                    return true;
                  })
                  .map(([id, label, active, toggle]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={toggle}
                      className={`rounded-full px-3 py-1.5 text-xs font-black transition ${
                        active
                          ? "bg-emerald-700 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
              </div>
            </div>
          ) : (
          <>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" aria-pressed={filters.freeOnly} onClick={()=>{const next={...draft,freeOnly:!filters.freeOnly};setDraft(next);applySearch(next);}} className={`rounded-full border px-4 py-2 text-xs font-black ${filters.freeOnly?"bg-emerald-700 text-white":"border-slate-200 bg-white text-slate-700"}`}>Free events</button>
            <button type="button" aria-pressed={filters.petFriendlyOnly} onClick={()=>{const next={...draft,petFriendlyOnly:!filters.petFriendlyOnly};setDraft(next);applySearch(next);}} className={`rounded-full border px-4 py-2 text-xs font-black ${filters.petFriendlyOnly?"bg-emerald-700 text-white":"border-slate-200 bg-white text-slate-700"}`}>Pet-friendly</button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">
              Dates
            </span>
            {(
              [
                ["today", "Today"],
                ["weekend", "This weekend"],
                ["week", "Next 7 days"],
                ["month", "Next 30 days"],
              ] as const
            ).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                onClick={() => applyDatePreset(preset)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50"
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Popular cities">
            {defaultMetroChips(10).map(metro=><button type="button" key={metro.id} onClick={()=>{const next={...draft,city:metro.city,state:metro.state,county:""};setDraft(next);applySearch(next);}} className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-black text-sky-900">{metro.label}</button>)}
          </div>
          </>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {view === "events" ? (
              <button
                type="button"
                onClick={() => {
                  const next = { ...draft, county: "", city: "", state: "" };
                  setDraft(next);
                  applySearch(next);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-black transition ${
                  !draft.county && !draft.city && !draft.state
                    ? "bg-emerald-700 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                }`}
              >
                All events
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                void locateFromDevice();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-black text-emerald-800 transition hover:bg-emerald-100"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              {locating ? "Finding you…" : "Use my location"}
            </button>
          </div>

          <button type="button" aria-pressed={mobileMap} onClick={()=>setMobileMap(v=>!v)} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 text-sm font-black text-emerald-900 xl:hidden"><MapPin className="h-4 w-4"/>{mobileMap?"Hide map":"Show map"}</button>
          <div aria-live="polite" className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700">
              {view === "places"
                ? placesLoading
                  ? "Searching places"
                  : resultCountLabel(
                      places.length,
                      "place",
                      Boolean(placeCenter),
                    )
                : eventLoading && !filtered.length ? "Searching events…" : `${eventTotal} event${eventTotal===1?"":"s"} found`}
            </span>
            {view === "places" && placeCenter && <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-medium text-emerald-900">Within {radius} miles of {placeCenter.label}</span>}
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-slate-700">
              {activeFilterCount} active filter
              {activeFilterCount === 1 ? "" : "s"}
            </span>
            {(view === "events" && (filters.dateFrom || filters.dateTo)) && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-medium text-emerald-800">
                {[
                  filters.dateFrom
                    ? new Date(`${filters.dateFrom}T12:00:00`).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric" },
                      )
                    : "Any",
                  filters.dateTo
                    ? new Date(`${filters.dateTo}T12:00:00`).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric" },
                      )
                    : "Any",
                ].join(" – ")}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_460px]">
          <div className={`order-1 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_8px_26px_rgba(15,23,42,0.05)] xl:order-2 xl:sticky xl:top-28 xl:self-start ${!mobileMap?"hidden xl:block":""}`}>
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-lg font-bold text-slate-900">
                {view === "places"
                  ? "Places are closer with SitGuru"
                  : "Events are closer with SitGuru"}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {view === "places"
                  ? "Pet-friendly restaurants, stays, parks, and pet services — scored for the pet experience."
                  : "Pins show loaded results; discovery locations may be approximate. Confirm details with the event host."}
              </p>
              {(view === "places" ? placeCenter : filters.county || filters.city || filters.state) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                    Centered on{" "}
                    {view === "places" ? placeCenter?.label : [filters.county, filters.city, filters.state]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>
              )}
            </div>
            <div className="h-[300px] sm:h-[420px] md:h-[520px] xl:h-[calc(100vh-9rem)] xl:min-h-[520px] xl:max-h-[720px]">
              <ProviderMap
                markers={markers as unknown as Record<string, unknown>[]}
                center={mapCenter}
                highlightedMarkerId={
                  highlightedId
                    ? view === "places"
                      ? highlightedId
                      : `event:${highlightedId}`
                    : undefined
                }
                footerTitle={
                  view === "places"
                    ? "Take your best friend with you."
                    : "Your next pet hang is already on the map."
                }
                footerBadge={
                  view === "places" ? "Truly pet welcome" : "Pull up — paws welcome"
                }
              />
            </div>
          </div>

          <div className="order-2 space-y-4 sm:space-y-5 xl:order-1">
            <div className="flex items-center justify-between gap-2 xl:hidden">
              <p className="text-sm font-black text-slate-800">
                {view === "places"
                  ? `${places.length} place${places.length === 1 ? "" : "s"}`
                  : `${filtered.length} of ${eventTotal} events`}
              </p>
              <Link
                href={view === "places" ? "/partners/apply?intent=pet_friendly_place&source=community_places" : "/events/host"}
                className="text-sm font-black text-emerald-800"
              >
                {view === "places" ? "Claim a place" : "Host an event"}
              </Link>
            </div>
            {view === "places" ? (
              !locationReady || locating || placesLoading ? (
                <div className="rounded-[28px] border border-slate-200 bg-white p-7">
                  <h3 className="text-xl font-bold text-slate-900">
                    {!locationReady || locating
                      ? "Finding your city…"
                      : "Finding pet-friendly places…"}
                  </h3>
                  <p className="mt-3 text-sm font-semibold text-slate-600">
                    {!locationReady || locating
                      ? "SitGuru works nationwide — we’ll search near you, or pick any U.S. city."
                      : "Checking Google listings, then scoring how welcome pets really are."}
                  </p>
                </div>
              ) : placesError ? (
                <div className="rounded-[28px] border border-slate-200 bg-white p-7">
                  <h3 className="text-xl font-bold text-slate-900">
                    {placesErrorCode === "missing_key"
                      ? "Places search is not configured"
                      : "Could not load pet-friendly places"}
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600">
                    {placesError}
                  </p>
                  <button type="button" onClick={()=>setSearchRevision(v=>v+1)} className="mt-4 min-h-11 rounded-full bg-emerald-700 px-5 text-sm font-bold text-white">Try again</button>
                </div>
              ) : places.length === 0 ? (
                <div className="rounded-[28px] border border-slate-200 bg-white p-7">
                  <h3 className="text-xl font-bold text-slate-900">
                    {!hasPlaceAnchor || placeNeedsLocation
                      ? "Choose a U.S. location to see places"
                      : "No places match just yet"}
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600">
                    {!hasPlaceAnchor || placeNeedsLocation
                      ? "Enter a valid city and state or five-digit ZIP, choose a popular destination, or use your device location."
                      : "Try another area, or switch lanes — Eat & Drink, Stay, Play, or Pet Services."}
                  </p>
                </div>
              ) : lane ? (
                places.map((place) => (
                  <PlaceListCard
                    key={place.id}
                    place={place}
                    highlighted={highlightedId === place.id}
                    onHighlight={() => setHighlightedId(place.id)}
                    onSwitchLane={changeLane}
                  />
                ))
              ) : (
                PLACE_LANES.map((item) => {
                  const lanePlaces = places.filter((place) => place.lane === item.id);
                  if (!lanePlaces.length) return null;
                  return (
                    <div key={item.id} className="space-y-4 sm:space-y-5">
                      <div className="sticky top-20 z-[1] -mx-1 rounded-2xl border border-emerald-100 bg-emerald-50/95 px-4 py-2.5 backdrop-blur xl:static xl:mx-0">
                        <p className="text-xs font-black uppercase tracking-[0.14em] text-emerald-800">
                          {item.label}
                        </p>
                        <p className="text-sm font-semibold text-emerald-900/80">
                          {lanePlaces.length} place
                          {lanePlaces.length === 1 ? "" : "s"}
                        </p>
                      </div>
                      {lanePlaces.map((place) => (
                        <PlaceListCard
                          key={place.id}
                          place={place}
                          highlighted={highlightedId === place.id}
                          onHighlight={() => setHighlightedId(place.id)}
                          onSwitchLane={changeLane}
                        />
                      ))}
                    </div>
                  );
                })
              )
            ) : eventError ? (
              <div role="alert" className="rounded-3xl border border-amber-200 bg-amber-50 p-5">
                <h3 className="font-black text-slate-900">We could not load events</h3>
                <p className="mt-2 text-sm text-slate-700">{eventError}</p>
                <button type="button" onClick={()=>setSearchRevision(v=>v+1)} className="mt-3 rounded-full bg-emerald-700 px-4 py-2 text-sm font-black text-white">Try again</button>
              </div>
            ) : eventLoading && !filtered.length ? (
              <div role="status" className="rounded-3xl border border-slate-200 bg-white p-6 text-sm font-semibold text-slate-600">Searching upcoming events…</div>
            ) : filtered.length === 0 ? (
              <div className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_8px_26px_rgba(15,23,42,0.05)]">
                <h3 className="text-xl font-bold text-slate-900">
                  No events match just yet
                </h3>
                <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600">
                  No upcoming listings match this search. Try a wider area or a different date range. New markets populate as organizers post and discovery runs.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center justify-center rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
                  >
                    Show all events
                  </button>
                  <Link
                    href="/events/host"
                    className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800"
                  >
                    Host a pet event
                  </Link>
                </div>
              </div>
            ) : (
              groupedByCounty.map((group) => (
                <div key={group.county} className="space-y-4 sm:space-y-5">
                  <div className="sticky top-20 z-[1] -mx-1 rounded-2xl border border-emerald-100 bg-emerald-50/95 px-4 py-2.5 backdrop-blur xl:static xl:mx-0">
                    <p className="text-xs font-black uppercase tracking-[0.14em] text-emerald-800">
                      {group.county}
                    </p>
                    <p className="text-sm font-semibold text-emerald-900/80">
                      {group.events.length} event
                      {group.events.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  {group.events.map((event) => (
                    <EventListCard
                      key={event.id}
                      event={event}
                      highlighted={highlightedId === event.id}
                      onHighlight={() => setHighlightedId(event.id)}
                    />
                  ))}
                </div>
              ))
            )}
            {view==="events" && !eventError && hasMoreEvents && <button type="button" disabled={eventLoading} onClick={()=>setEventPage(v=>v+1)} className="min-h-12 w-full rounded-full border border-emerald-200 bg-white px-5 font-black text-emerald-900 disabled:opacity-60">{eventLoading?"Loading…":"Load more events"}</button>}
            {view==="events" && eventTruncated && <p className="text-xs text-slate-600">Narrow your location or dates to see more precise results.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
