import assert from "node:assert/strict";
import { test } from "node:test";
import { canManageHomepageCarousel } from "./homepage-carousel-admin";

const modules = { operations: true, social_media: false, growth_marketing: false, financials: false, analytics_admin: false };
const identity = { canAccessAdmin: true, isSuperUser: false, role: "admin", modules };

test("owner, administrators and Guru operations staff may curate carousel", () => {
  assert.equal(canManageHomepageCarousel(identity), true);
  assert.equal(canManageHomepageCarousel({ ...identity, role: "guru_approvals_admin" }), true);
  assert.equal(canManageHomepageCarousel({ ...identity, role: "owner", isSuperUser: true }), true);
});

test("anonymous users, read-only viewers and admins without operations access cannot change placement", () => {
  assert.equal(canManageHomepageCarousel(null), false);
  assert.equal(canManageHomepageCarousel({ ...identity, role: "executive_viewer" }), false);
  assert.equal(canManageHomepageCarousel({ ...identity, role: "support_viewer" }), false);
  assert.equal(canManageHomepageCarousel({ ...identity, canAccessAdmin: false }), false);
  assert.equal(canManageHomepageCarousel({ ...identity, modules: { ...modules, operations: false } }), false);
});
