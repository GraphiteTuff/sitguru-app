/**
 * TikTok API for Business Accounts API, distinct from Login Kit/Display API.
 * Server-side, read-only transport. No provider request is made on import.
 * Use only with an approved app and owner-authorized business account.
 */
const BASE = "https://business-api.tiktok.com/open_api/v1.3/";
export const BUSINESS_CALLBACK = "https://www.sitguru.com/api/integrations/tiktok-business/callback";
export const BUSINESS_HANDLE = "sitguruofficial";
type RecordData = Record<string, unknown>;
const object = (value: unknown): RecordData =>
  value && typeof value === "object" && !Array.isArray(value) ? value as RecordData : {};
const string = (value: unknown) => typeof value === "string" ? value.trim() : "";
const count = (value: unknown): number | null => {
  if (typeof value !== "number" && !(typeof value === "string" && /^\d+$/.test(value))) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};
export type BusinessToken = {
  accessToken: string; refreshToken: string; openId: string; scopes: string[];
  accessExpiresAt: number; refreshExpiresAt: number;
};
export type BusinessConfig = { clientId: string; clientSecret: string };
export type BusinessProfile = {
  username: string; followers: number | null; following: number | null;
};
export type BusinessVideo = {
  id: string; publishedUrl: string; title: string; publishedAt: string;
  thumbnail: string | null; views: number | null; likes: number | null;
  comments: number | null; shares: number | null; reach: number | null;
};

function configValid(config: BusinessConfig) {
  if (!config.clientId.trim() || !config.clientSecret.trim()) throw new Error("TikTok Business developer credentials missing.");
}
async function request(path: string, init: RequestInit, fetcher: typeof fetch): Promise<RecordData> {
  const response = await fetcher(BASE + path, {
    ...init, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("TikTok Business API HTTP " + response.status + ".");
  const payload = object(await response.json());
  if (payload.code !== 0 || !payload.data || typeof payload.data !== "object" || Array.isArray(payload.data)) {
    throw new Error("TikTok Business API returned an unsuccessful response.");
  }
  return object(payload.data);
}
function parseToken(data: RecordData, now: number): BusinessToken {
  const accessToken = string(data.access_token), refreshToken = string(data.refresh_token), openId = string(data.open_id);
  const ttl = count(data.expires_in), refreshTtl = count(data.refresh_token_expires_in);
  const scopes = string(data.scope).split(",").map(s => s.trim()).filter(Boolean);
  if (!accessToken || !refreshToken || !openId || !ttl || !refreshTtl ||
      !scopes.includes("user.info.username") || !scopes.includes("user.info.stats") ||
      !scopes.includes("video.list") || !scopes.includes("video.insights")) {
    throw new Error("TikTok Business did not return the approved identity and analytics permissions.");
  }
  const accessExpiresAt = now + ttl * 1000, refreshExpiresAt = now + refreshTtl * 1000;
  if (!Number.isSafeInteger(accessExpiresAt) || !Number.isSafeInteger(refreshExpiresAt)) {
    throw new Error("TikTok Business token expiration is invalid.");
  }
  return { accessToken, refreshToken, openId, scopes, accessExpiresAt, refreshExpiresAt };
}
export function businessAuthorizationUrl(portalUrl: string, state: string): string {
  const url = new URL(portalUrl);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash ||
      !["www.tiktok.com", "business-api.tiktok.com", "business.tiktok.com", "ads.tiktok.com"].includes(url.hostname) ||
      url.searchParams.getAll("redirect_uri").length !== 1 ||
      url.searchParams.get("redirect_uri") !== BUSINESS_CALLBACK || !/^[A-Za-z0-9_-]{32,128}$/.test(state)) {
    throw new Error("TikTok Business authorization URL is invalid.");
  }
  url.searchParams.set("state", state);
  return url.toString();
}
export async function exchangeBusinessCode(code: string, config: BusinessConfig, fetcher: typeof fetch = fetch, now = Date.now()): Promise<BusinessToken> {
  configValid(config);
  if (!code.trim() || code.length > 4096) throw new Error("TikTok Business authorization code is invalid.");
  return parseToken(await request("tt_user/oauth2/token/", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret,
      grant_type: "authorization_code", auth_code: code, redirect_uri: BUSINESS_CALLBACK }),
  }, fetcher), now);
}
export async function refreshBusinessToken(token: BusinessToken, config: BusinessConfig, fetcher: typeof fetch = fetch, now = Date.now()): Promise<BusinessToken> {
  configValid(config);
  if (token.refreshExpiresAt <= now) throw new Error("TikTok Business authorization expired; reconnect required.");
  const refreshed = parseToken(await request("tt_user/oauth2/refresh_token/", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret,
      grant_type: "refresh_token", refresh_token: token.refreshToken }),
  }, fetcher), now);
  if (refreshed.openId !== token.openId) throw new Error("TikTok Business account identity changed.");
  return refreshed;
}
function get(token: BusinessToken, path: string, params: Record<string, string>, fetcher: typeof fetch) {
  if (!token.openId || !token.accessToken || token.accessExpiresAt <= Date.now()) throw new Error("TikTok Business authorization unavailable.");
  const query = new URLSearchParams({ ...params, business_id: token.openId });
  return request(path + "?" + query, { method: "GET", headers: { "Access-Token": token.accessToken } }, fetcher);
}
export async function fetchBusinessProfile(token: BusinessToken, fetcher: typeof fetch = fetch): Promise<BusinessProfile> {
  const data = await get(token, "business/get/", {
    fields: JSON.stringify(["username", "followers_count", "following_count"]),
  }, fetcher);
  const username = string(data.username).replace(/^@/, "").toLowerCase();
  if (username !== BUSINESS_HANDLE) throw new Error("TikTok Business authorized a different or unverified account.");
  return { username, followers: count(data.followers_count), following: count(data.following_count) };
}
function safeThumbnail(value: unknown): string | null {
  try { const url = new URL(string(value)); return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null; }
  catch { return null; }
}
function parseVideo(value: unknown): BusinessVideo | null {
  const v = object(value), id = string(v.item_id), timestamp = count(v.create_time);
  // Never classify unknown or promoted content as organic.
  if (!/^\d{10,30}$/.test(id) || v.is_ad !== false || timestamp === null || timestamp <= 0 || timestamp * 1000 > Date.now()) return null;
  let url: URL;
  try { url = new URL(string(v.share_url)); } catch { return null; }
  if (url.protocol !== "https:" || url.hostname !== "www.tiktok.com" || url.username || url.password || url.port ||
      !new RegExp("^/@" + BUSINESS_HANDLE + "/(?:video|photo)/" + id + "/?$", "i").test(url.pathname)) return null;
  return {
    id, publishedUrl: url.origin + url.pathname, title: string(v.caption).slice(0, 200) || "SitGuru TikTok post",
    publishedAt: new Date(timestamp * 1000).toISOString(), thumbnail: safeThumbnail(v.thumbnail_url),
    views: count(v.video_views), likes: count(v.likes), comments: count(v.comments), shares: count(v.shares), reach: count(v.reach),
  };
}
/** One verified profile and at most two pages of posts; no retries or writes. */
export async function fetchBusinessAnalytics(token: BusinessToken, fetcher: typeof fetch = fetch) {
  const profile = await fetchBusinessProfile(token, fetcher);
  const videos = new Map<string, BusinessVideo>();
  const fields = JSON.stringify(["item_id","create_time","caption","share_url","thumbnail_url","video_views","likes","comments","shares","reach","is_ad"]);
  let cursor: string | undefined;
  for (let page = 0; page < 2; page++) {
    const data = await get(token, "business/video/list/", { fields, max_count: "20", ...(cursor ? { cursor } : {}) }, fetcher);
    if (!Array.isArray(data.videos)) throw new Error("TikTok Business post list is invalid.");
    for (const value of data.videos.slice(0, 20)) {
      const post = parseVideo(value);
      if (post) videos.set(post.id, post);
    }
    if (data.has_more !== true) break;
    const next = typeof data.cursor === "number" && Number.isSafeInteger(data.cursor) ? String(data.cursor) : string(data.cursor);
    if (!next || !/^\d{1,30}$/.test(next) || next === cursor) break;
    cursor = next;
  }
  return { profile, videos: [...videos.values()] };
}
