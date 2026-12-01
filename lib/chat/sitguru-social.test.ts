import test from "node:test";
import assert from "node:assert/strict";
import { SITGURU_OFFICIAL_SOCIAL_LINKS } from "./sitguru-social";

test("SitGuru exposes the six official social channels", () => {
  const ids = SITGURU_OFFICIAL_SOCIAL_LINKS.map((social) => social.id);
  assert.deepEqual(ids, ["facebook", "instagram", "tiktok", "x", "youtube", "linkedin"]);
  assert.equal(new Set(ids).size, ids.length);
});

test("official LinkedIn Company Page uses a secure destination", () => {
  const linkedIn = SITGURU_OFFICIAL_SOCIAL_LINKS.find((social) => social.id === "linkedin");
  assert.ok(linkedIn);
  assert.equal(linkedIn.href, "https://www.linkedin.com/company/146968607/");
  assert.equal(linkedIn.label, "LinkedIn");
});

test("official social links have safe HTTPS URLs and nonempty labels", () => {
  for (const social of SITGURU_OFFICIAL_SOCIAL_LINKS) {
    const url = new URL(social.href);
    assert.equal(url.protocol, "https:");
    assert.ok(social.label.trim());
    assert.ok(url.hostname);
  }
});
