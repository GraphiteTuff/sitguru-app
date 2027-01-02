import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDisplayName, normalizeRegistrationName, hasFirstAndLastName, resolveGuruDisplayName, applyFirstNamePrivacyOverride, FIRST_NAME_PRIVACY_REASON } from "./display-name";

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

test("an explicit first-name privacy override prevents surname recovery without changing account or booking data", () => {
  const original = { user_id: "example-member", display_name: "Jamie", full_name: "Jamie Example",
    first_name: "Jamie", last_name: "Example", name: "Jamie Example", slug: "jamie-example-1234",
    is_bookable: true };
  const override = { user_id: "example-member", target_role: "guru", reason: FIRST_NAME_PRIVACY_REASON,
    display_name: "Jamie", slug: "jamie-1234" };
  const publicProfile = applyFirstNamePrivacyOverride(original, override);
  assert.equal(resolveGuruDisplayName(publicProfile, "Guru", true), "Jamie");
  assert.equal(publicProfile.slug, "jamie-1234");
  assert.equal(publicProfile.is_bookable, true);
  assert.equal(original.last_name, "Example");
  assert.equal(original.full_name, "Jamie Example");
  assert.equal(applyFirstNamePrivacyOverride(original, {...override, user_id: "different"}), original);
  assert.equal(applyFirstNamePrivacyOverride(original, {...override, reason: "ordinary"}), original);
  assert.equal(applyFirstNamePrivacyOverride(original, {...override, display_name: "Jamie Example"}), original);
});
