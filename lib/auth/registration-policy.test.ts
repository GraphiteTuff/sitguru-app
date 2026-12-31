import { test } from "node:test";
import assert from "node:assert/strict";
import { mayRequireRegistration, normalizeRegistrationPhone, validRegistrationEmail, validRegistrationName, registrationNext, registrationExemptPath, registrationCompletionPath } from "./registration-policy";
test("prior signups are not gated; the database controls exact cutoff", () => {
  assert.equal(mayRequireRegistration("2026-12-30T18:00:00-05:00"), false);
  assert.equal(mayRequireRegistration("2026-12-31T12:00:00-05:00"), true);
  assert.equal(mayRequireRegistration(undefined), true);
});
test("require a real name, valid email and US phone format", () => {
  assert.equal(validRegistrationName("Taylor Example"), true);
  assert.equal(validRegistrationName("Taylor"), false);
  assert.equal(validRegistrationEmail("person@example.com"), true);
  assert.equal(validRegistrationEmail("person@"), false);
  assert.equal(normalizeRegistrationPhone("(212) 555-0123"), "+12125550123");
  assert.equal(normalizeRegistrationPhone("123"), "");
});
test("allow verification and completion but prevent external redirect", () => {
  assert.equal(registrationNext("//evil.example"), "/login/route");
  assert.equal(registrationNext("/registration/complete"), "/login/route");
  assert.equal(registrationNext("/guru/dashboard"), "/guru/dashboard");
  assert.equal(registrationExemptPath("/api/auth/complete-registration"), true);
  assert.equal(registrationExemptPath("/registration/complete"), true);
  assert.equal(registrationExemptPath("/api/stripe/bookings"), false);
  assert.equal(registrationExemptPath("/customer/dashboard"), false);
  assert.equal(registrationCompletionPath("/customer/dashboard?a=1&b=2"), "/registration/complete?next=%2Fcustomer%2Fdashboard%3Fa%3D1%26b%3D2");
});
