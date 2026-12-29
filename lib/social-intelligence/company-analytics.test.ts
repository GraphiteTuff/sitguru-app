import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchYouTubePublicAnalytics, fetchLinkedInPostAnalytics, fetchLinkedInFollowers, parseLinkedInShareStats, verifiedCount } from "./company-analytics";
const channelId = "UC" + "A".repeat(22);
const uploads = "UU" + "A".repeat(22);
const video = "abcDeFghiJK";
const other = "LmnopQRstUV";
const own = "urn:li:organization:146968607";
const share = "urn:li:share:123";
test("only genuine non-negative provider counts including zero", () => {
  assert.equal(verifiedCount("123"), 123); assert.equal(verifiedCount(0), 0);
  for (const v of [null, undefined, "", -1, "-1", false, "NaN", 4.5]) assert.equal(verifiedCount(v), null);
});
test("YouTube queries only 3 endpoints, keeps key out of URLs and verifies public official channel videos", async () => {
  const requests: string[] = [];
  const f: typeof fetch = async (input, init) => {
    const url = new URL(String(input)); requests.push(url.pathname);
    assert.equal(url.hostname, "www.googleapis.com");
    assert.equal(url.searchParams.has("key"), false);
    assert.equal(new Headers(init?.headers).get("X-Goog-Api-Key"), "test-key");
    if (url.pathname.endsWith("/channels")) return Response.json({ items: [{ id: channelId, statistics: { hiddenSubscriberCount: false, subscriberCount: "4" }, contentDetails: { relatedPlaylists: { uploads } } }] });
    if (url.pathname.endsWith("/playlistItems")) return Response.json({ items: [video, other].map(videoId => ({ contentDetails: { videoId } })) });
    return Response.json({ items: [
      { id: video, snippet: { channelId, title: "Official", publishedAt: "2026-12-29T12:00:00Z" }, statistics: { viewCount: "28", likeCount: "0" }, status: { privacyStatus: "public" } },
      { id: other, snippet: { channelId: "UC" + "B".repeat(22), publishedAt: "2026-12-29T12:00:00Z" }, status: { privacyStatus: "public" } },
    ] });
  };
  const r = await fetchYouTubePublicAnalytics(channelId, "test-key", f);
  assert.equal(r.subscribers, 4); assert.equal(r.videos.length, 1);
  assert.equal(r.videos[0].views, 28); assert.equal(r.videos[0].likes, 0); assert.equal(r.videos[0].comments, null);
  assert.equal(r.videos[0].publishedUrl, "https://www.youtube.com/watch?v=" + video);
  assert.equal(requests.length, 3);
});
test("YouTube refuses mismatched channel and never creates a follower zero", async () => {
  await assert.rejects(fetchYouTubePublicAnalytics(channelId, "test-key", async () => Response.json({ items: [{ id: "wrong" }] })));
  const result = await fetchYouTubePublicAnalytics(channelId, "test-key", async input => Response.json(String(input).includes("/channels?") ? {items:[{id:channelId, statistics:{hiddenSubscriberCount:true, subscriberCount:"4"}, contentDetails:{relatedPlaylists:{uploads}}}]} : {items:[]}));
  assert.equal(result.subscribers, null); assert.equal(result.videos.length, 0);
});
test("LinkedIn stats are organization- and ID-scoped, distinguish impressions and clicks, and preserve missing counts", () => {
  const result = parseLinkedInShareStats({elements:[
    {share, organizationalEntity: own, totalShareStatistics: { impressionCount: 30, uniqueImpressionsCount: 10, clickCount: 2, engagement: .125, likeCount: -1, commentCount: 0 }},
    {share: "urn:li:share:456", organizationalEntity: "urn:li:organization:1", totalShareStatistics: { impressionCount: 99 }},
  ]}, [share, "urn:li:share:456"]);
  assert.deepEqual(result.get(share), {impressions:30, uniqueImpressions:10, providerClicks:2, engagementRate:12.5, likes:null, comments:0, shares:null});
  assert.equal(result.size, 1);
});
test("LinkedIn uses read-only scoped batch queries and validates follower size", async () => {
  let calls = 0;
  const f: typeof fetch = async (input, init) => {
    calls++; const url = new URL(String(input));
    assert.equal(url.hostname, "api.linkedin.com"); assert.equal(init?.method, "GET");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer test-token");
    if (url.pathname.includes("networkSizes")) {
      assert.ok(url.pathname.includes("146968607")); assert.equal(url.searchParams.get("edgeType"), "CompanyFollowedByMember");
      return Response.json({firstDegreeSize:4});
    }
    assert.equal(url.searchParams.get("organizationalEntity"), own);
    assert.ok(url.searchParams.get("shares") === "List(" + share + ")" || url.searchParams.get("ugcPosts") === "List(urn:li:ugcPost:123)");
    return Response.json({elements:[]});
  };
  assert.equal(await fetchLinkedInFollowers("test-token", f), 4);
  assert.equal((await fetchLinkedInPostAnalytics("test-token", [share, share, "urn:li:ugcPost:123", "invalid"], f)).size, 0);
  assert.equal(calls, 3);
});
