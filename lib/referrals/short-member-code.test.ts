import assert from "node:assert/strict";
import { test } from "node:test";
import { shortMemberCode } from "./short-member-code";

test("uses a memorable prefix and four digits", () => {
  assert.equal(shortMemberCode("Emma Smith", 7294), "EMMA-7294");
  assert.equal(shortMemberCode("WAVE", 42), "WAVE-0042");
  assert.equal(shortMemberCode("Baldwin Grooming", 8214), "BALDWIN-8214");
});
test("never uses an email or exceeds 12 characters", () => {
  assert.equal(shortMemberCode("long-email@example.com", 4827), "PAW-4827");
  assert.equal(shortMemberCode(null, 0), "PAW-0000");
  assert.equal(shortMemberCode("Pet Parent", 1), "PAW-0001");
  assert.equal(shortMemberCode("Éléonore", 1234), "ELEONOR-1234");
  assert.match(shortMemberCode("Extremelylongname", 9999), /^[A-Z0-9]{1,7}-[0-9]{4}$/);
  assert.throws(() => shortMemberCode("Emma", 10000));
});
