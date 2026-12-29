import { X_DAILY_POST_LIMIT } from "./daily-policy";

type Row = Record<string, unknown>;
export type XPostAnalytics = {
  id: string;
  platform: "x";
  publishedUrl: string;
  title: string;
  publishedAt: string;
  thumbnail: null;
  views: null;
  reach: null;
  impressions: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  follows: null;
};

const metric = (value: unknown): number | null =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;

/** Exactly one owned timeline page: no media expansions, pagination, or automatic retries. */
export async function fetchOfficialXPosts(userId: string, accessToken: string, request = fetch): Promise<XPostAnalytics[]> {
  if (!/^[0-9]{1,19}$/.test(userId) || !accessToken) throw new Error("Invalid verified X authorization.");
  const url = new URL("https://api.x.com/2/users/" + userId + "/tweets");
  url.searchParams.set("max_results", String(X_DAILY_POST_LIMIT));
  url.searchParams.set("post.fields", "created_at,public_metrics");
  url.searchParams.set("exclude", "retweets,replies");
  const response = await request(url, {
    headers: { Authorization: "Bearer " + accessToken },
    cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("X post lookup failed with HTTP " + response.status + ".");
  const body = await response.json() as { data?: unknown; meta?: { result_count?: unknown }; errors?: unknown };
  if (!body || (Array.isArray(body.errors) && body.errors.length)) throw new Error("X returned incomplete post results.");
  const rows = Array.isArray(body.data) ? body.data as Row[] : body.meta?.result_count === 0 ? [] : null;
  if (!rows || rows.length > X_DAILY_POST_LIMIT || (typeof body.meta?.result_count === "number" && body.meta.result_count !== rows.length)) {
    throw new Error("X returned an invalid post page.");
  }
  const ids = new Set<string>();
  return rows.map(row => {
    const id = typeof row.id === "string" ? row.id : "";
    const date = typeof row.created_at === "string" ? Date.parse(row.created_at) : NaN;
    if (!/^[0-9]{1,19}$/.test(id) || ids.has(id) || !Number.isFinite(date) || (row.author_id != null && row.author_id !== userId)) {
      throw new Error("X returned an invalid official post.");
    }
    ids.add(id);
    const m = row.public_metrics && typeof row.public_metrics === "object" ? row.public_metrics as Row : {};
    return {
      id, platform: "x", publishedUrl: "https://x.com/SitGuruOfficial/status/" + id,
      title: typeof row.text === "string" && row.text.trim() ? row.text.slice(0, 200) : "X post",
      publishedAt: new Date(date).toISOString(), thumbnail: null, views: null, reach: null,
      impressions: metric(m.impression_count), likes: metric(m.like_count), comments: metric(m.reply_count),
      shares: metric(m.repost_count ?? m.retweet_count), saves: metric(m.bookmark_count), follows: null,
    };
  });
}
