import assert from "node:assert/strict";
import { test } from "node:test";
import { compareRegistrationNewestFirst, firstValidRegistrationDate } from "./registration-sort";

test("sorts registrations newest first, including same-day signups", () => {
  const dates = ["2026-12-06T12:00:00Z", null, "2026-12-07T18:00:00Z", "2026-12-07T09:00:00Z", "invalid"];
  assert.deepEqual(dates.sort(compareRegistrationNewestFirst), ["2026-12-07T18:00:00Z", "2026-12-07T09:00:00Z", "2026-12-06T12:00:00Z", null, "invalid"]);
});

test("registration source falls back only to a valid creation date", () => {
  assert.equal(firstValidRegistrationDate("invalid", null, "2026-12-07T10:00:00-05:00"), "2026-12-07T15:00:00.000Z");
  assert.equal(firstValidRegistrationDate("2026-12-06T12:00:00Z", "2026-12-07T12:00:00Z"), "2026-12-06T12:00:00.000Z");
  assert.equal(firstValidRegistrationDate(null, undefined, ""), null);
});

test("same instant compares equally; missing registrations sort last", () => {
  assert.equal(compareRegistrationNewestFirst("2026-12-07T10:00:00-05:00", "2026-12-07T15:00:00Z"), 0);
  assert.equal(compareRegistrationNewestFirst(null, "2026-12-07T15:00:00Z"), 1);
  assert.equal(compareRegistrationNewestFirst("2026-12-07T15:00:00Z", null), -1);
  assert.equal(compareRegistrationNewestFirst(null, "invalid"), 0);
});
