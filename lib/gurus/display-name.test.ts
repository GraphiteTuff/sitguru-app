import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDisplayName } from "./display-name";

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
