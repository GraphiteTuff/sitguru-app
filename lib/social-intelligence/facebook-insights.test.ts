import test from "node:test";
import assert from "node:assert/strict";
import { extractFacebookMediaViews, fetchFacebookMediaViews } from "./facebook-insights";

test("reads post media views only from the named Graph metric", () => {
  assert.equal(extractFacebookMediaViews({data:[{name:"post_media_view",values:[{value:321}]}]}),321);
  assert.equal(extractFacebookMediaViews({data:[{name:"another_metric",values:[{value:400}]}]}),null);
  assert.equal(extractFacebookMediaViews({data:[{name:"post_media_view",values:[{value:"321"}]}]}),null);
  assert.equal(extractFacebookMediaViews({data:[{name:"post_media_view",values:[{value:0}]}]}),0);
});

test("sends the token in an Authorization header only", async () => {
  let endpoint = ""; let authorization = "";
  const fetcher = async (url: RequestInfo | URL, options?: RequestInit) => {
    endpoint = String(url); authorization = new Headers(options?.headers).get("authorization") || "";
    return new Response(JSON.stringify({data:[{name:"post_media_view",values:[{value:98}]}]}));
  };
  assert.equal(await fetchFacebookMediaViews("1115780798285628_122126596617329439","secret-value",fetcher as typeof fetch),98);
  assert.equal(new URL(endpoint).searchParams.get("metric"),"post_media_view");
  assert.equal(new URL(endpoint).searchParams.get("period"),"lifetime");
  assert.equal(endpoint.includes("secret-value"),false);
  assert.equal(authorization,"Bearer secret-value");
});

test("unsupported, denied, or malformed views remain null", async () => {
  const denied = async () => new Response("denied",{status:403});
  assert.equal(await fetchFacebookMediaViews("1115780798285628_122126596617329439","secret",denied as typeof fetch),null);
  assert.equal(await fetchFacebookMediaViews("bad-id","secret",denied as typeof fetch),null);
});
