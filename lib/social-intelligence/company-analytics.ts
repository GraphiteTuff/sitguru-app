/**
 * Pinned official company channel analytics, read-only and bounded.
 * No scraping, writes, billing activation, or provider error bodies in logs.
 */
type Row = Record<string, unknown>;
const row = (value: unknown): Row => value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const list = (value: unknown): Row[] => Array.isArray(value) ? value.map(row) : [];
const str = (value: unknown) => typeof value === "string" ? value : "";
export const OFFICIAL_LINKEDIN_ENTITY_ID = "brand_linkedin_official";
export const OFFICIAL_YOUTUBE_ENTITY_ID = "brand_youtube_official";
export const LINKEDIN_ORG = "146968607";
export const verifiedCount = (value: unknown): number | null => {
  if (typeof value !== "number" && !(typeof value === "string" && /^\d+$/.test(value))) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};
export type LinkedInPostAnalytics = {
  impressions: number | null; uniqueImpressions: number | null; providerClicks: number | null;
  engagementRate: number | null; likes: number | null; comments: number | null; shares: number | null;
};
export function parseLinkedInShareStats(payload: unknown, requested: readonly string[]): Map<string, LinkedInPostAnalytics> {
  const result = new Map<string, LinkedInPostAnalytics>();
  if (!Array.isArray(row(payload).elements)) throw new Error("LinkedIn reporting response was invalid.");
  for (const item of list(row(payload).elements)) {
    const id = str(item.share) || str(item.ugcPost);
    if (!requested.includes(id) || item.organizationalEntity !== "urn:li:organization:" + LINKEDIN_ORG) continue;
    const stats = row(item.totalShareStatistics);
    const rate = stats.engagement;
    result.set(id, {
      impressions: verifiedCount(stats.impressionCount), uniqueImpressions: verifiedCount(stats.uniqueImpressionsCount),
      providerClicks: verifiedCount(stats.clickCount), engagementRate: typeof rate === "number" && Number.isFinite(rate) && rate >= 0 ? rate * 100 : null,
      likes: verifiedCount(stats.likeCount), comments: verifiedCount(stats.commentCount), shares: verifiedCount(stats.shareCount),
    });
  }
  return result;
}
async function get(url: URL, headers: Record<string, string>, fetcher: typeof fetch): Promise<Row> {
  const response = await fetcher(url.toString(), { headers, method: "GET", cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Official analytics provider unavailable (HTTP " + response.status + ").");
  return row(await response.json());
}
const linkedInHeaders = (token: string) => ({
  Authorization: "Bearer " + token, "Linkedin-Version": "202609", "X-Restli-Protocol-Version": "2.0.0",
});
export async function fetchLinkedInFollowers(token: string, fetcher: typeof fetch = fetch): Promise<number | null> {
  if (!token) throw new Error("LinkedIn authorization missing.");
  const url = new URL("https://api.linkedin.com/v2/networkSizes/urn:li:organization:" + LINKEDIN_ORG);
  url.searchParams.set("edgeType", "CompanyFollowedByMember");
  const data = await get(url, linkedInHeaders(token), fetcher);
  return verifiedCount(data.firstDegreeSize);
}
export async function fetchLinkedInPostAnalytics(token: string, ids: readonly string[], fetcher: typeof fetch = fetch): Promise<Map<string, LinkedInPostAnalytics>> {
  if (!token) throw new Error("LinkedIn authorization missing.");
  const result = new Map<string, LinkedInPostAnalytics>();
  const unique = [...new Set(ids)].filter(id => /^urn:li:(share|ugcPost):\d+$/.test(id)).slice(0, 50);
  for (const [kind, param] of [["share", "shares"], ["ugcPost", "ugcPosts"]] as const) {
    const batch = unique.filter(id => id.startsWith("urn:li:" + kind + ":"));
    if (!batch.length) continue;
    // Rest.li 2.0 list syntax uses encoded URN values, not encoded delimiters.
    const url = new URL("https://api.linkedin.com/rest/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=" +
      encodeURIComponent("urn:li:organization:" + LINKEDIN_ORG) + "&" + param + "=List(" + batch.map(encodeURIComponent).join(",") + ")");
    const data = await get(url, { ...linkedInHeaders(token), "X-RestLi-Method": "FINDER" }, fetcher);
    for (const [id, stats] of parseLinkedInShareStats(data, batch)) result.set(id, stats);
  }
  return result;
}
export function youtubeConfigured(): boolean {
  return process.env.YOUTUBE_SOCIAL_SYNC_ENABLED === "true" &&
    Boolean(process.env.YOUTUBE_DATA_API_KEY?.trim()) &&
    /^UC[A-Za-z0-9_-]{22}$/.test(process.env.YOUTUBE_CHANNEL_ID?.trim() || "");
}
export type YouTubePublicVideo = {
  id: string; publishedUrl: string; title: string; publishedAt: string; thumbnail: string | null;
  views: number | null; likes: number | null; comments: number | null;
};
export async function fetchYouTubePublicAnalytics(
  channelId: string, apiKey: string, fetcher: typeof fetch = fetch,
): Promise<{ subscribers: number | null; videos: YouTubePublicVideo[] }> {
  if (!/^UC[A-Za-z0-9_-]{22}$/.test(channelId) || !apiKey.trim()) throw new Error("YouTube channel configuration incomplete.");
  const call = async (endpoint: string, params: Record<string, string>) => {
    const url = new URL("https://www.googleapis.com/youtube/v3/" + endpoint);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    return get(url, { "X-Goog-Api-Key": apiKey }, fetcher);
  };
  const channel = list((await call("channels", { part: "statistics,contentDetails", id: channelId })).items)
    .find(item => item.id === channelId);
  if (!channel) throw new Error("The pinned YouTube channel was not returned.");
  const stats = row(channel.statistics);
  const subscribers = stats.hiddenSubscriberCount === false ? verifiedCount(stats.subscriberCount) : null;
  const playlist = str(row(row(channel.contentDetails).relatedPlaylists).uploads);
  if (!/^UU[A-Za-z0-9_-]{22}$/.test(playlist)) throw new Error("YouTube uploads playlist unavailable.");
  const uploads = await call("playlistItems", { part: "contentDetails", playlistId: playlist, maxResults: "50" });
  if (!Array.isArray(uploads.items)) throw new Error("YouTube uploads response was invalid.");
  const ids = [...new Set(list(uploads.items).map(item => str(row(item.contentDetails).videoId)).filter(id => /^[A-Za-z0-9_-]{11}$/.test(id)))];
  if (!ids.length) return { subscribers, videos: [] };
  const details = await call("videos", { part: "snippet,statistics,status", id: ids.join(","), maxResults: "50" });
  if (!Array.isArray(details.items)) throw new Error("YouTube video statistics response was invalid.");
  const videos: YouTubePublicVideo[] = [];
  for (const video of list(details.items)) {
    const id = str(video.id), snippet = row(video.snippet), statistics = row(video.statistics);
    const published = Date.parse(str(snippet.publishedAt));
    if (!ids.includes(id) || snippet.channelId !== channelId || row(video.status).privacyStatus !== "public" || !Number.isFinite(published)) continue;
    const thumbnails = row(snippet.thumbnails);
    videos.push({
      id, publishedUrl: "https://www.youtube.com/watch?v=" + id, title: str(snippet.title).slice(0, 200) || "SitGuru YouTube video",
      publishedAt: new Date(published).toISOString(), thumbnail: str(row(thumbnails.high).url) || str(row(thumbnails.default).url) || null,
      views: verifiedCount(statistics.viewCount), likes: verifiedCount(statistics.likeCount), comments: verifiedCount(statistics.commentCount),
    });
  }
  return { subscribers, videos };
}
