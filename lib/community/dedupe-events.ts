import type { CommunityEventWithPartner } from "@/lib/community/types";

function normalizeDedupePart(value: string | null | undefined) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^(the|a|an)\s+/, "");
}

function stem(value: string, length = 32) {
  return value.slice(0, length);
}

function eventDayKey(startAt: string | null | undefined, timezone?: string | null) {
  if(startAt && timezone){try{const parts=new Intl.DateTimeFormat("en-US",{timeZone:timezone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(startAt));return ["year","month","day"].map(k=>parts.find(p=>p.type===k)?.value).join("-");}catch{/* Fall through to ISO. */}}
  const iso = String(startAt || "");
  if (iso.length >= 10) return iso.slice(0, 10);
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return "";
  return new Date(parsed).toISOString().slice(0, 10);
}

function stableEventUrlKey(eventUrl: string | null | undefined) {
  try {
    if (!eventUrl) return "";
    const url = new URL(eventUrl);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    const path = url.pathname.replace(/\/+$/, "").toLowerCase();
    if (host === "google.com" && path === "/search") return "";
    return `${host}${path}`;
  } catch {
    return "";
  }
}

type DedupeEventShape = {
  title?: string | null;
  start_at?: string | null;
  venue_name?: string | null;
  address_line_1?: string | null;
  event_url?: string | null;
  slug?: string | null;
  city?: string | null;
  state?: string | null;
  featured_market_state?: string | null;
  timezone?: string | null;
};

/** Same physical event across overlapping counties/markets. */
export function communityEventDedupeKeys(event: DedupeEventShape) {
  let title = normalizeDedupePart(event.title);
  const venue=normalizeDedupePart(event.venue_name);
  if(venue && title.endsWith(` at ${venue}`))title=title.slice(0,-(` at ${venue}`).length);
  const day = eventDayKey(event.start_at,event.timezone);
  const venueStem = stem(normalizeDedupePart(event.venue_name));
  const addressStem = stem(normalizeDedupePart(event.address_line_1));
  const url = stableEventUrlKey(event.event_url);
  // A national directory must not collapse same-name adoption fairs at
  // different PetSmart stores or towns.
  const state = normalizeDedupePart(event.state || event.featured_market_state);
  const city = normalizeDedupePart(event.city);
  const location = `${state}|${city}`;
  const keys: string[] = [];

  if (title && day && venueStem) keys.push(`venue:${title}|${day}|${location}|${venueStem}`);
  if (title && day && addressStem) {
    keys.push(`address:${title}|${day}|${location}|${addressStem}`);
  }
  if (title && day && url) keys.push(`url:${title}|${day}|${location}|${url}`);

  if (!keys.length) {
    keys.push(`slug:${title}|${day}|${normalizeDedupePart(event.slug)}`);
  }

  return keys;
}

export function communityEventDedupeKey(event: DedupeEventShape) {
  return communityEventDedupeKeys(event)[0] || "";
}

export function mergeUniqueCommunityEvents(
  primary: CommunityEventWithPartner[],
  secondary: CommunityEventWithPartner[] = [],
  limit = 48,
) {
  const seen = new Set<string>();
  const merged: CommunityEventWithPartner[] = [];

  for (const event of [...primary, ...secondary]) {
    const keys = communityEventDedupeKeys(event);
    if (keys.some((key) => seen.has(key))) continue;
    for (const key of keys) seen.add(key);
    merged.push(event);
    if (merged.length >= limit) break;
  }

  return merged;
}
