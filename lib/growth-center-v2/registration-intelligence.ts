import { zonedLocalToUtc, zonedParts } from "./date-range";

export const REGISTRATION_TYPES = ["guru", "pet_parent", "ambassador", "partner"] as const;
export type RegistrationType = typeof REGISTRATION_TYPES[number];
export type RegistrationCounts = Record<RegistrationType, number>;
export const REGISTRATION_STYLE = {
  guru: { label: "Gurus", singular: "Guru", color: "#16845A", tint: "#E6F4EB", text: "#12623F" },
  pet_parent: { label: "Pet Parents", singular: "Pet Parent", color: "#3478CF", tint: "#EAF2FD", text: "#205CA8" },
  ambassador: { label: "Ambassadors", singular: "Ambassador", color: "#9254CA", tint: "#F3EAFB", text: "#713AA7" },
  partner: { label: "Partners & leads", singular: "Partner", color: "#B47A20", tint: "#FCF3DF", text: "#79510F" },
} as const;
export const REGISTRATION_PERIODS = [
  { value: "week", label: "This week" },
  { value: "last_week", label: "Last week" },
  { value: "today", label: "Today" },
  { value: "last_7", label: "Last 7 days" },
  { value: "last_30", label: "Last 30 days" },
  { value: "last_90", label: "Last 90 days" },
] as const;
type Period = typeof REGISTRATION_PERIODS[number]["value"];
type Row = Record<string, unknown>;
export type Registration = {
  type: RegistrationType;
  createdAt: string;
  city: string;
  state: string;
  zip: string;
  source: string;
  kind?: "application" | "partner_record";
};
export type RegistrationMarket = {
  key: string; label: string; city: string; state: string; zip: string;
  counts: RegistrationCounts; total: number;
};
export const emptyRegistrationCounts = (): RegistrationCounts => ({ guru: 0, pet_parent: 0, ambassador: 0, partner: 0 });
export function countRegistrations(rows: Registration[]) {
  const counts = emptyRegistrationCounts();
  for (const row of rows) counts[row.type]++;
  return counts;
}
export function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }
export function registrationEligible(row: Row) {
  return !row.deleted_at && !row.archived_at &&
    row.is_archived !== true && row.is_demo !== true && row.is_test_account !== true &&
    ![row.admin_status, row.status].some(value =>
      /^(archived|deleted|spam|likely_spam|test|test_account|demo)$/i.test(text(value)));
}
export function registrationLocation(row: Row) {
  // Use service location when provided; never select an address or precise coordinates.
  const city = text(row.service_city) || text(row.city);
  const state = (text(row.service_state) || text(row.state)).toUpperCase();
  const raw = text(row.service_zip) || text(row.service_zip_code) || text(row.zip_code) || text(row.base_zip_code);
  const zip = /^\d{5}(?:-\d{4})?$/.test(raw) ? raw.slice(0,5) : "";
  return { city, state, zip };
}
export function normalizeRegistrationSource(value: unknown) {
  const key = text(value).toLowerCase().replace(/[\s-]+/g, "_");
  const known: Record<string, string> = {
    facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok",
    linkedin: "LinkedIn", youtube: "YouTube", x: "X", twitter: "X",
    google: "Google", email: "Email", direct: "Direct",
    referral: "Referral", ambassador: "Ambassador referral", partner: "Partner referral",
    campus: "Campus outreach", campus_outreach: "Campus outreach",
    organic: "Organic", qr: "QR code", qr_code: "QR code", sitguru: "SitGuru",
  };
  return known[key] || "Unknown / untracked";
}
const TZ = "America/New_York";
export function registrationWindow(raw: string, now = new Date()) {
  const period: Period = REGISTRATION_PERIODS.some(p => p.value === raw) ? raw as Period : "week";
  const local = zonedParts(now, TZ);
  const day = new Date(Date.UTC(local.year, local.month-1, local.day));
  const monday = (day.getUTCDay() + 6) % 7;
  const days = period === "today" ? 1 : period === "last_30" ? 30 : period === "last_90" ? 90 : 7;
  const offset = period === "week" ? -monday : period === "last_week" ? -monday-7 : 1-days;
  const endOffset = period === "last_week" ? -monday : 1;
  const iso = (n: number) => {
    const d = new Date(day.getTime());
    d.setUTCDate(d.getUTCDate()+n);
    return zonedLocalToUtc(d.getUTCFullYear(), d.getUTCMonth()+1, d.getUTCDate(), 0, 0, 0, TZ).toISOString();
  };
  const width = endOffset-offset;
  return { period, start: iso(offset), end: iso(endOffset), priorStart: iso(offset-width), priorEnd: iso(offset) };
}
export function registrationDay(iso: string) {
  const d = new Date(iso);
  const p = zonedParts(d, TZ);
  return [p.year, String(p.month).padStart(2,"0"), String(p.day).padStart(2,"0")].join("-");
}
export function filterRegistrations(rows: Registration[], type: string, market: string, source: string) {
  const q = market.trim().toLowerCase();
  return rows.filter(row =>
    (!REGISTRATION_TYPES.includes(type as RegistrationType) || row.type === type) &&
    (!q || [row.city, row.state, row.zip, row.city + ", " + row.state, row.city + " " + row.state + " " + row.zip].some(s => s.toLowerCase().includes(q))) &&
    (!source || source === "all" || row.source === source));
}
export function registrationMarkets(rows: Registration[], level: "city" | "zip" | "state" = "city"): RegistrationMarket[] {
  const groups = new Map<string, RegistrationMarket>();
  for (const row of rows) {
    const cityLabel = row.city && row.state ? row.city + ", " + row.state : row.zip ? "ZIP " + row.zip : row.state ? row.state + " (city unknown)" : "Location unknown";
    const key = level === "state" ? row.state.toLowerCase() || "unknown" : level === "zip" ? row.zip || "unknown" : cityLabel.toLowerCase();
    const label = level === "state" ? row.state || "State unknown" : level === "zip" ? (row.zip ? row.zip + (row.city ? " · " + row.city : "") : "ZIP unknown") : cityLabel;
    const market = groups.get(key) || { key, label, city: row.city, state: row.state, zip: level === "zip" ? row.zip : "", counts: emptyRegistrationCounts(), total: 0 };
    market.counts[row.type]++;
    market.total++;
    groups.set(key, market);
  }
  return Array.from(groups.values()).sort((a,b)=>b.total-a.total || a.label.localeCompare(b.label));
}
export function registrationTrend(rows: Registration[], start: string, end: string) {
  const days = new Map<string, RegistrationCounts>();
  let key = registrationDay(start);
  const last = registrationDay(new Date(new Date(end).getTime()-1).toISOString());
  for (let i=0; i<93 && key<=last; i++) {
    days.set(key, emptyRegistrationCounts());
    const next = new Date(key+"T12:00:00Z");
    next.setUTCDate(next.getUTCDate()+1);
    key = next.toISOString().slice(0,10);
  }
  for (const row of rows) {
    const day = days.get(registrationDay(row.createdAt));
    if (day) day[row.type]++;
  }
  return [...days.entries()].map(([day, counts])=>({day, counts}));
}
