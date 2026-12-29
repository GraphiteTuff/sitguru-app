import assert from "node:assert/strict";
import { test } from "node:test";
import { isHomepageCarouselGuruEligible, isHomepageGuruIncluded, rotateHomepageGurus } from "./homepage-carousel";

const now = Date.parse("2026-12-29T12:00:00Z");
const recent = "2026-12-24T12:00:00Z";
const old = "2026-08-01T12:00:00Z";
const random = () => 0.999;
const guru = (id: string, created_at = old, state = "PA") => ({
  id, created_at, state, is_active: true, is_public: true,
  profile_photo_url: "/avatars/guru.webp",
});

test("only active public Gurus with a real photo qualify", () => {
  const profile = guru("photo");
  assert.equal(isHomepageCarouselGuruEligible(profile), true);
  assert.equal(isHomepageCarouselGuruEligible({ ...profile, is_active: false }), false);
  assert.equal(isHomepageCarouselGuruEligible({ ...profile, is_public: false }), false);
  assert.equal(isHomepageCarouselGuruEligible({ ...profile, profile_photo_url: "" }), false);
  assert.equal(isHomepageCarouselGuruEligible({ ...profile, profile_photo_url: "/images/avatar-placeholder.png" }), false);
  assert.equal(isHomepageCarouselGuruEligible({ ...profile, profile_photo_url: "/images/default-avatar.png" }), false);
  assert.equal(isHomepageCarouselGuruEligible({ ...profile, profile_photo_url: "javascript:alert(1)" }), false);
  assert.equal(isHomepageCarouselGuruEligible({ ...profile, profile_photo_url: null, image_url: "/avatars/other.webp" }), true);
});

test("front-loads recent registrations and alternates established members", () => {
  const rows = [guru("old1"), guru("new1", recent), guru("old2"), guru("new2", recent), guru("old3")];
  const result = rotateHomepageGurus(rows, { now, random });
  assert.deepEqual(result.map((row) => row.id), ["new1", "old1", "new2", "old2", "old3"]);
  assert.deepEqual(rows.map((row) => row.id), ["old1", "new1", "old2", "new2", "old3"]);
});

test("diversifies the opening cards by normalized U.S. state", () => {
  const rows = [
    guru("new-pa", recent, "PA"),
    guru("new-pa-2", recent, "Pennsylvania"),
    guru("new-az", recent, "Arizona"),
    guru("old-pa", old, "Pennsylvania"),
    guru("old-fl", old, "FL"),
    guru("old-tx", old, "TX"),
  ];
  const result = rotateHomepageGurus(rows, { now, random });
  assert.deepEqual(result.slice(0, 4).map((row) => row.id), ["new-pa", "old-fl", "new-az", "old-tx"]);
  assert.deepEqual(new Set(result.map((row) => row.id)), new Set(rows.map((row) => row.id)));
});

test("newcomers from one state are interspersed with other states", () => {
  const rows = [guru("new1", recent), guru("new2", recent), guru("old1", old, "CA"), guru("old2", old, "TX")];
  assert.deepEqual(rotateHomepageGurus(rows, { now, random }).map((row) => row.state), ["PA", "CA", "PA", "TX"]);
});

test("honors service state over home state", () => {
  const rows = [
    guru("lead", recent, "CA"),
    { ...guru("same-service-state", old, "TX"), service_state: "California" },
    guru("different", old, "FL"),
  ];
  assert.deepEqual(rotateHomepageGurus(rows, { now, random }).map((row) => row.id), ["lead", "different", "same-service-state"]);
});

test("different shuffle seeds vary the order and previous lead does not repeat", () => {
  const rows = [guru("a", recent), guru("b", recent), guru("c", recent), guru("d"), guru("e")];
  const first = rotateHomepageGurus(rows, { now, random });
  const next = rotateHomepageGurus(rows, { now, random, previousLeadId: first[0].id });
  assert.notEqual(next[0].id, first[0].id);
  assert.notDeepEqual(rotateHomepageGurus(rows, { now, random: () => 0 }), first);
});

test("if there is no newcomer, established Gurus rotate", () => {
  const rows = [guru("a"), guru("b"), guru("c")];
  assert.notEqual(rotateHomepageGurus(rows, { now, random, previousLeadId: "a" })[0].id, "a");
});

test("manual end placement remains intact, with no duplicate or dropped cards", () => {
  const rows = [guru("first-tail", recent), guru("new", recent), guru("second-tail"), guru("other")];
  const result = rotateHomepageGurus(rows, { now, random, getEndingOrder: (row) => ["first-tail", "second-tail"].indexOf(row.id) });
  assert.deepEqual(result.map((row) => row.id), ["new", "other", "first-tail", "second-tail"]);
});

test("handles single, missing, invalid and future registration dates", () => {
  assert.deepEqual(rotateHomepageGurus([], { now, random }), []);
  const only = guru("only", recent);
  assert.deepEqual(rotateHomepageGurus([only], { now, random, previousLeadId: "only" }), [only]);
  const rows = [{ ...guru("missing"), created_at: null }, guru("invalid", "unknown"), guru("future", "2027-01-01"), only];
  assert.equal(rotateHomepageGurus(rows, { now, random })[0].id, "only");
});

test("new photo-ready Gurus are included automatically and admin removal is respected", () => {
  const profile = guru("new", recent);
  assert.equal(isHomepageGuruIncluded(profile), true);
  assert.equal(isHomepageGuruIncluded({ ...profile, homepage_guru_carousel_overrides: { included: false } }), false);
  assert.equal(isHomepageGuruIncluded({ ...profile, homepage_guru_carousel_overrides: [{ included: true }] }), true);
});

test("admin preference cannot override photo or public eligibility", () => {
  const profile = guru("new", recent);
  assert.equal(isHomepageGuruIncluded({ ...profile, profile_photo_url: "", homepage_guru_carousel_overrides: { included: true } }), false);
  assert.equal(isHomepageGuruIncluded({ ...profile, is_public: false, homepage_guru_carousel_overrides: { included: true } }), false);
});

test("the visit cap applies only after rotation and preserves configured end placement", () => {
  const rows = Array.from({ length: 120 }, (_, i) => guru(String(i), old, i % 2 === 0 ? "PA" : "FL"));
  const result = rotateHomepageGurus(rows, { now, random: () => 0, limit: 100, getEndingOrder: (row) => row.id === "119" ? 0 : -1 });
  assert.equal(result.length, 100);
  assert.equal(result[99].id, "119");
  assert.equal(new Set(result.map((row) => row.id)).size, 100);
  assert.ok(result.some((row) => Number(row.id) >= 100));
});
