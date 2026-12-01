/**
 * LinkedIn organization post reader. Uses an approved organization-scoped
 * OAuth member token (r_organization_social), never a personal-feed scraper.
 * The token and organization ID must be configured server-side.
 */
export type LinkedInPublishedPost = {
  id: string; publishedUrl: string; title: string; publishedAt: string;
};
type Row = Record<string, unknown>;
export function parseLinkedInPosts(payload: unknown, organizationId: string): LinkedInPublishedPost[] {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return [];
  const elements = (payload as Row).elements;
  if (!Array.isArray(elements)) return [];
  const expected = "urn:li:organization:" + organizationId;
  const posts: LinkedInPublishedPost[] = [];
  for (const raw of elements) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const row = raw as Row;
    if (row.author !== expected || row.lifecycleState !== "PUBLISHED" || row.visibility !== "PUBLIC") continue;
    const id = typeof row.id === "string" ? row.id : "";
    const match = /^urn:li:(?:share|ugcPost):(\d+)$/.exec(id);
    const time = typeof row.publishedAt === "number" ? row.publishedAt : row.createdAt;
    if (!match || typeof time !== "number" || !Number.isFinite(time) || time <= 0) continue;
    const commentary = typeof row.commentary === "string" ? row.commentary.trim() : "";
    posts.push({
      id, publishedUrl: "https://www.linkedin.com/feed/update/" + id + "/",
      title: commentary.slice(0, 200) || "SitGuru LinkedIn post",
      publishedAt: new Date(time).toISOString(),
    });
  }
  return posts;
}
export async function fetchLinkedInOrganizationPosts(
  organizationId: string,
  accessToken: string,
  fetcher: typeof fetch = fetch,
): Promise<LinkedInPublishedPost[]> {
  if (!/^\d+$/.test(organizationId) || !accessToken.trim()) {
    throw new Error("LinkedIn organization ID and authorized access token are required.");
  }
  const url = new URL("https://api.linkedin.com/rest/posts");
  url.searchParams.set("q", "author");
  url.searchParams.set("author", "urn:li:organization:" + organizationId);
  url.searchParams.set("count", "50");
  url.searchParams.set("sortBy", "CREATED");
  const response = await fetcher(url.toString(), {
    headers: {
      Authorization: "Bearer " + accessToken,
      "Linkedin-Version": "202609",
      "X-Restli-Protocol-Version": "2.0.0",
      "X-RestLi-Method": "FINDER",
    },
    signal: AbortSignal.timeout(10000), cache: "no-store",
  });
  if (!response.ok) throw new Error("LinkedIn API unavailable or organization authorization missing (HTTP " + response.status + ").");
  const data: unknown = await response.json();
  return parseLinkedInPosts(data, organizationId);
}
