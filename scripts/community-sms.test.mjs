import test from "node:test";
import assert from "node:assert/strict";
import {
  approvalFor,
  command,
  eligible,
  compose,
  mayReview,
} from "../lib/community/policy.ts";
test("staff approval boundaries", () => {
  assert.equal(approvalFor("intern", 1, false), null);
  assert.equal(approvalFor("intern", 2, false), "manager");
  assert.throws(() => approvalFor("intern", 1, true));
  assert.throws(() => approvalFor("manager", 101, false));
  assert.equal(approvalFor("manager", 9, true), "supervisor");
  assert.equal(mayReview("manager", "supervisor"), false);
  assert.equal(mayReview("intern", "manager"), false);
});
test("assignment and scoped consent are both required", () => {
  const row = {
    phone: "+12025550123",
    agent: "A",
    service: true,
    promotions: false,
  };
  assert.ok(eligible(row, "intern", "A", false));
  assert.ok(!eligible(row, "intern", "B", false));
  assert.ok(!eligible(row, "manager", "B", true));
  assert.ok(!eligible({ ...row, phone: null }, "supervisor", "A", false));
  assert.ok(!eligible({ ...row, service: false }, "intern", "A", false));
});
test("keywords and sender identity", () => {
  assert.equal(command(" stop "), "STOP");
  assert.equal(command("custom", "STOP"), "STOP");
  assert.equal(command("HELP"), "HELP");
  assert.equal(command("Start"), "START");
  assert.equal(command("When do you stop?"), "MESSAGE");
  assert.match(
    compose("Ava V", "Kai James", "Hi {first}"),
    /SitGuru.*Ava\nHi Kai\nReply STOP/,
  );
});
