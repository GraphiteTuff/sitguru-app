/** Shared first-party campaign tags. These are attribution hints, not identity,
 * referral rewards, or payment proof. Never accept arbitrary URL/query fields. */
export const CAMPAIGN_KEYS = ["source", "medium", "campaign", "content"] as const;
export type CampaignKey = typeof CAMPAIGN_KEYS[number];
export type CampaignTag = Record<CampaignKey, string>;
export const SOCIAL_SOURCES = ["facebook","fb","facebook_group","meta_facebook","instagram","ig","meta_instagram","tiktok","x","twitter","youtube","linkedin"] as const;
const aliases: Record<string,string> = {fb:"facebook",facebook_group:"facebook",meta_facebook:"facebook",ig:"instagram",meta_instagram:"instagram",twitter:"x"};
const safe = (value: unknown, max = 160): string => typeof value === "string" && /^[a-z0-9][a-z0-9_.: -]*$/i.test(value.trim()) && value.trim().length <= max ? value.trim() : "";
export function readCampaignTag(get: (key: CampaignKey) => unknown): CampaignTag | null {
  const raw = safe(get("source"),64).toLowerCase();
  if (!raw) return null;
  const source = aliases[raw] || raw;
  return {source,medium:safe(get("medium"),64).toLowerCase() || ((SOCIAL_SOURCES as readonly string[]).includes(raw) ? "social" : "campaign"),campaign:safe(get("campaign")),content:safe(get("content"))};
}
export const campaignQuery = (query: URLSearchParams) => readCampaignTag(key => query.get("utm_"+key));
export function campaignMetadata(tag: CampaignTag) {
  return {utm_source:tag.source,utm_medium:tag.medium,utm_campaign:tag.campaign || null,utm_content:tag.content || null};
}
export function campaignFromMetadata(metadata: Record<string,unknown>) {
  return readCampaignTag(key => metadata["utm_"+key] ?? metadata["utm"+key[0].toUpperCase()+key.slice(1)]);
}
export function isCampaignLandingPath(path: string) {
  return path.startsWith("/") && !path.startsWith("//") &&
    !/^\/(?:api|_next|admin|manager|intern|auth|go|r|reset-password)(?:\/|$)/i.test(path) &&
    !/^\/(?:customer|guru|ambassador|partners)\/dashboard(?:\/|$)/i.test(path) &&
    !/\.(?:js|css|png|jpg|jpeg|gif|webp|svg|json|xml|txt|ico|woff2|pdf)$/i.test(path);
}
export function campaignFromPagePath(value: string) {
  try {
    if (!value.startsWith("/") || value.startsWith("//")) return null;
    const url = new URL(value,"https://www.sitguru.com");
    return isCampaignLandingPath(url.pathname) ? campaignQuery(url.searchParams) : null;
  } catch { return null; }
}
export const CAMPAIGN_COOKIE_AGE = 30 * 86400;
export function campaignCookieEntries(tag: CampaignTag) {
  return CAMPAIGN_KEYS.map(key => ({name:"sitguru_utm_"+key,value:tag[key],maxAge:tag[key] ? CAMPAIGN_COOKIE_AGE : 0}));
}
export function automatedCampaignVisit(headers: Pick<Headers,"get">) {
  return Boolean(headers.get("next-router-prefetch") ||
    /prefetch|prerender/i.test(headers.get("purpose") || headers.get("sec-purpose") || "") ||
    /bot|crawler|spider|facebookexternalhit|facebot|discordbot|slackbot|telegrambot|preview|curl|wget/i.test(headers.get("user-agent") || ""));
}
export function isCampaignVisitEvent(type: string) {
  return ["page_view","visit"].includes(type.toLowerCase());
}
export function campaignVisitSignature(path: string, tag: CampaignTag) {
  return JSON.stringify([path,tag.source,tag.medium,tag.campaign,tag.content]);
}
export function verifiedPaidBookingIds(rows: readonly Record<string,unknown>[], endIso: string): Set<string> {
  const ids = new Set<string>();
  for (const row of rows) {
    const id = typeof row.booking_id === "string" ? row.booking_id : "";
    const paidAt = typeof row.paid_at === "string" ? Date.parse(row.paid_at) : NaN;
    const refund = row.refund_amount_cents == null ? 0 : Number(row.refund_amount_cents);
    const status = String(row.status || "").toLowerCase();
    const dispute = String(row.dispute_status || "").toLowerCase();
    const refundStatus = String(row.refund_status || "").toLowerCase();
    if (id && status === "paid" && Number.isFinite(paidAt) && paidAt < Date.parse(endIso) &&
        Number(row.amount_cents) > 0 && Number.isFinite(refund) && refund === 0 &&
        ["","none","won"].includes(dispute) && ["","none","not_refunded"].includes(refundStatus) && !row.refunded_at) ids.add(id);
  }
  return ids;
}
