import test from "node:test";
import assert from "node:assert/strict";
import { ACCOUNT_REQUESTS, parseAccountRequest } from "./support-request";

test("requires explicit, action-specific acknowledgment for all requests", () => {
  for (const [kind, action] of Object.entries(ACCOUNT_REQUESTS)) {
    const valid = { kind, confirmation: action.confirmation, acknowledged: true, reason: "  Test  " };
    assert.equal(parseAccountRequest(valid)?.reason, "Test");
    assert.equal(parseAccountRequest({ ...valid, acknowledged: "true" }), null);
    assert.equal(parseAccountRequest({ ...valid, confirmation: "yes" }), null);
    assert.equal(parseAccountRequest({ ...valid, reason: "x".repeat(1001) }), null);
  }
});

test("rejects malformed and unexpected request types", () => {
  for (const kind of ["suspend", "constructor", "__proto__", 123, null]) {
    assert.equal(parseAccountRequest({ kind, confirmation: "DELETE", acknowledged: true, reason: "" }), null);
  }
  assert.equal(parseAccountRequest(null), null);
});
