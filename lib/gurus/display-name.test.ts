import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDisplayName, normalizeRegistrationName, hasFirstAndLastName, resolveGuruDisplayName } from "./display-name";

test("capitalizes lowercase and all-uppercase names", () => {
  assert.equal(formatDisplayName("brianna lueck"), "Brianna Lueck");
  assert.equal(formatDisplayName("ASHLEY BOELENS"), "Ashley Boelens");
  assert.equal(formatDisplayName("victoria davis"), "Victoria Davis");
  assert.equal(formatDisplayName("  lola uhl  "), "Lola Uhl");
});

test("preserves existing intentional capitalization and handles name separators", () => {
  assert.equal(formatDisplayName("Mary McDonald"), "Mary McDonald");
  assert.equal(formatDisplayName("anne-marie o’neill"), "Anne-Marie O’Neill");
  assert.equal(formatDisplayName("élodie durand"), "Élodie Durand");
  assert.equal(formatDisplayName("VIP Pet Care"), "VIP Pet Care");
  assert.equal(formatDisplayName("SitGuru"), "SitGuru");
});

test("uses the display fallback for missing names", () => {
  assert.equal(formatDisplayName(null), "Guru");
  assert.equal(formatDisplayName("   ", "Local Pet Guru"), "Local Pet Guru");
});

test("registration requires a first and last name", () => {
  assert.equal(normalizeRegistrationName("  kara   smith "), "Kara Smith");
  assert.equal(hasFirstAndLastName("Kara"), false);
  assert.equal(hasFirstAndLastName("Kara Smith"), true);
  assert.equal(hasFirstAndLastName("Kara 123"), false);
});

test("recovers saved surnames without inventing missing names", () => {
  assert.equal(resolveGuruDisplayName({display_name: "kara", full_name: "kara smith"}), "Kara Smith");
  assert.equal(resolveGuruDisplayName({display_name: "kara", first_name: "kara", last_name: "smith"}), "Kara Smith");
  assert.equal(resolveGuruDisplayName({display_name: "kara"}), "Kara");
  assert.equal(resolveGuruDisplayName({display_name: "kara", full_name: "different person"}), "Kara");
});
