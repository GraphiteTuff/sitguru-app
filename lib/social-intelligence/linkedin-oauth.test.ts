import test from "node:test";
import assert from "node:assert/strict";
import {
  equalLinkedInState, makeLinkedInAuthorizeUrl, makeLinkedInState,
  sealLinkedInCredentials, unsealLinkedInCredentials,
} from "./linkedin-oauth";

test("LinkedIn authorization uses code flow with pinned redirect, requested organization scope and state", () => {
  const state = makeLinkedInState();
  const url = new URL(makeLinkedInAuthorizeUrl({
    clientId: "test-client", redirectUri: "https://www.sitguru.com/api/integrations/linkedin/callback",
  }, state, false));
  assert.equal(url.origin, "https://www.linkedin.com");
  assert.equal(url.pathname, "/oauth/v2/authorization");
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("client_id"), "test-client");
  assert.equal(url.searchParams.get("scope"), "r_organization_social");
  assert.equal(url.searchParams.get("state"), state);
  assert.ok(!url.href.includes("secret"));
  assert.equal(equalLinkedInState(state, state), true);
  assert.equal(equalLinkedInState(state, makeLinkedInState()), false);
  assert.equal(equalLinkedInState("", state), false);
});
test("LinkedIn tokens encrypt with AES-GCM, rotate nonce, and enforce integrity", () => {
  const key = Buffer.alloc(32, 23);
  const bundle = {
    accessToken: "private-example-token", refreshToken: null,
    expiresAt: new Date(Date.now() + 120000).toISOString(),
    organizationId: "146968607", scopes: ["r_organization_social"],
  };
  const first = sealLinkedInCredentials(bundle, key);
  const second = sealLinkedInCredentials(bundle, key);
  assert.ok(!first.includes(bundle.accessToken));
  assert.notEqual(first, second);
  assert.deepEqual(unsealLinkedInCredentials(first, key), bundle);
  const parts = first.split(".");
  parts[3] = parts[3].slice(0, -2) + "xx";
  assert.throws(() => unsealLinkedInCredentials(parts.join("."), key));
});

test("LinkedIn reporting requests organization admin scope only when reporting is enabled", () => {
  const config = { clientId: "test-client", redirectUri: "https://www.sitguru.com/api/integrations/linkedin/callback" };
  const url = new URL(makeLinkedInAuthorizeUrl(config, makeLinkedInState(), true));
  assert.equal(url.searchParams.get("scope"), "r_organization_social rw_organization_admin");
  assert.ok(!url.searchParams.get("scope")?.includes("w_organization_social"));
});
