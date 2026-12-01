/**
 * Meta Page post insights. Do not conflate media views with unique reach.
 * Unsupported or unauthorized metrics are null, never invented zeros.
 */
type GraphRow = Record<string, unknown>;
function metricValue(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}
export function extractFacebookMediaViews(payload: unknown): number | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const data = (payload as GraphRow).data;
  if (!Array.isArray(data)) return null;
  const insight = data.find((item) => item && typeof item === "object" && item.name === "post_media_view");
  if (!insight) return null;
  const values = Array.isArray(insight.values) ? insight.values : [];
  return metricValue(values[0]?.value);
}
/** Return null on unsupported metrics, permission failures or timeouts. */
export async function fetchFacebookMediaViews(
  postId: string,
  pageToken: string,
  fetcher: typeof fetch = fetch,
): Promise<number | null> {
  if (!/^\\d+_\\d+$/.test(postId) || !pageToken.trim()) return null;
  const url = new URL("https://graph.facebook.com/v27.0/" + postId + "/insights");
  url.searchParams.set("metric", "post_media_view");
  url.searchParams.set("period", "lifetime");
  try {
    const response = await fetcher(url.toString(), {
      headers: { Authorization: "Bearer " + pageToken },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    return extractFacebookMediaViews(await response.json());
  } catch {
    return null;
  }
}
