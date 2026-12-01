import test from "node:test";
import assert from "node:assert/strict";
import { parseLinkedInPosts, fetchLinkedInOrganizationPosts } from "./linkedin-posts";
test("keeps only public published posts by the pinned SitGuru organization", () => {
  const result = parseLinkedInPosts({elements:[
    {author:"urn:li:organization:123",id:"urn:li:share:456",lifecycleState:"PUBLISHED",visibility:"PUBLIC",commentary:"SitGuru hello",publishedAt:1796000000000},
    {author:"urn:li:organization:999",id:"urn:li:share:457",lifecycleState:"PUBLISHED",visibility:"PUBLIC",publishedAt:1796000000000},
    {author:"urn:li:organization:123",id:"urn:li:share:458",lifecycleState:"DRAFT",visibility:"PUBLIC",publishedAt:1796000000000},
  ]},"123");
  assert.equal(result.length,1);
  assert.equal(result[0].id,"urn:li:share:456");
  assert.ok(result[0].publishedUrl.includes("linkedin.com/feed/update/"));
});
test("LinkedIn reader sends bearer credential in headers, not query strings", async () => {
  let url = ""; let auth = "";
  const fetcher = async (input: RequestInfo | URL, options?: RequestInit) => {
    url = String(input);auth = new Headers(options?.headers).get("authorization") || "";
    return new Response(JSON.stringify({elements:[]}));
  };
  assert.deepEqual(await fetchLinkedInOrganizationPosts("123","secret",fetcher as typeof fetch),[]);
  assert.equal(new URL(url).searchParams.get("author"),"urn:li:organization:123");
  assert.equal(url.includes("secret"),false);assert.equal(auth,"Bearer secret");
});
