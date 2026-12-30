import test from "node:test";
import assert from "node:assert/strict";
import { xDailyEnabled, xDailyDue, X_DAILY_POST_LIMIT } from "./daily-policy";
import { fetchOfficialXPosts } from "./post-analytics";

test("daily X is off by default, and cannot run in preview or staging", () => {
  const env = { X_DAILY_ANALYTICS_ENABLED: "true", X_SOCIAL_SYNC_ENABLED: "true", X_OAUTH_MODE: "production", VERCEL_ENV: "production" };
  assert.equal(xDailyEnabled(env), true);
  assert.equal(xDailyEnabled({ ...env, X_DAILY_ANALYTICS_ENABLED: undefined }), false);
  assert.equal(xDailyEnabled({ ...env, VERCEL_ENV: "preview" }), false);
  assert.equal(xDailyEnabled({ ...env, SITGURU_ISOLATED_STAGING: "true" }), false);
  assert.equal(xDailyEnabled({ ...env, X_OAUTH_MODE: "staging" }), false);
  assert.equal(xDailyEnabled({ ...env, X_SOCIAL_SYNC_ENABLED: "false" }), false);
});
test("daily slots permit at most one attempt per rolling 24h, including failures", () => {
  const now = Date.parse("2026-12-29T20:00:00Z");
  assert.equal(xDailyDue(null, now), true);
  assert.equal(xDailyDue("2026-12-28T20:00:00Z", now), true);
  assert.equal(xDailyDue("2026-12-28T20:00:01Z", now), false);
  assert.equal(xDailyDue("invalid", now), false);
  assert.equal(xDailyDue("2026-12-30T20:00:00Z", now), false);
});
test("exactly one owned timeline request; never paginate, expand or fabricate metrics", async () => {
  let calls = 0;
  const request: typeof fetch = async (input, init) => {
    calls++;
    const url = new URL(String(input));
    assert.equal(url.origin + url.pathname, "https://api.x.com/2/users/123/tweets");
    assert.equal(url.searchParams.get("max_results"), String(X_DAILY_POST_LIMIT));
    assert.equal(url.searchParams.get("post.fields"), "created_at,public_metrics");
    assert.equal(url.searchParams.get("exclude"), "retweets,replies");
    assert.equal(url.searchParams.has("expansions"), false);
    assert.equal(url.searchParams.has("pagination_token"), false);
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer fake-token");
    return Response.json({ data: [
      { id: "456", text: "Test post", created_at: "2026-12-27T16:00:00Z", public_metrics: { impression_count: 12, like_count: 0, reply_count: 1, retweet_count: 2, bookmark_count: 3 } },
      { id: "789", text: "Second post", created_at: "2026-12-26T16:00:00Z", public_metrics: { like_count: -1, repost_count: 4 } },
    ], meta: { result_count: 2, next_token: "ignored" } });
  };
  const posts = await fetchOfficialXPosts("123", "fake-token", request);
  assert.equal(calls, 1);
  assert.deepEqual(posts[0], { id: "456", platform: "x", publishedUrl: "https://x.com/SitGuruOfficial/status/456", title: "Test post", publishedAt: "2026-12-27T16:00:00.000Z", thumbnail: null, views: null, reach: null, impressions: 12, likes: 0, comments: 1, shares: 2, saves: 3, follows: null });
  assert.equal(posts[1].impressions, null);
  assert.equal(posts[1].likes, null);
  assert.equal(posts[1].shares, 4);
});
test("empty page is verified zero, while partial/malformed and payment errors fail closed with no retries", async () => {
  assert.deepEqual(await fetchOfficialXPosts("123", "fake", async () => Response.json({ meta: { result_count: 0 } })), []);
  let calls = 0;
  await assert.rejects(fetchOfficialXPosts("123", "fake", async () => {
    calls++;
    return new Response("out of credits", { status: 402 });
  }), /HTTP 402/);
  assert.equal(calls, 1);
  await assert.rejects(fetchOfficialXPosts("123", "fake", async () => Response.json({ errors: [{ title: "error" }], meta: { result_count: 0 } })), /incomplete/);
  await assert.rejects(fetchOfficialXPosts("123", "fake", async () => Response.json({ data: [{ id: "456", created_at: "2026-12-27T16:00:00Z", author_id: "999" }] })), /invalid official post/);
  await assert.rejects(fetchOfficialXPosts("not-an-id", "fake", async () => { throw new Error("must not call"); }), /Invalid verified X authorization/);
});
