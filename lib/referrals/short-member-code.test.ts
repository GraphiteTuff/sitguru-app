import assert from "node:assert/strict";
import { test } from "node:test";
import { shortMemberCode, memberCodeCandidate } from "./short-member-code";
test("personal and organization codes use exactly eight characters", () => {
  assert.equal(shortMemberCode("Emma Smith", 729), "EMMA-729");
  assert.equal(shortMemberCode("WAVE", 482), "WAVE-482");
  assert.equal(shortMemberCode("Baldwin Grooming", 821), "BALD-821");
  assert.equal(shortMemberCode("Li", 42), "LI-00042");
});
test("missing names and emails are safe, short, and deterministic", () => {
  assert.equal(shortMemberCode("long-email@example.com", 4827), "PAW-4827");
  assert.equal(shortMemberCode(null, 0), "PAW-0000");
  assert.equal(shortMemberCode("Pet Parent", 1), "PAW-0001");
  assert.equal(shortMemberCode("Éléonore", 1234), "ELEO-234");
  assert.equal(shortMemberCode("Extremelylongname", 9999).length, 8);
  assert.equal(memberCodeCandidate("Emma", "same-id"), memberCodeCandidate("Emma", "same-id"));
  assert.throws(() => shortMemberCode("Emma", -1));
});
