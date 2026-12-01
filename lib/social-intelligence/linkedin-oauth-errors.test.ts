import test from "node:test";
import assert from "node:assert/strict";
import { classifyLinkedInOAuthFailure } from "./linkedin-oauth-errors";

test("distinguishes unavailable organization scope from an explicit user cancellation", () => {
  for (const error of ["unauthorized_scope_error", "invalid_scope", "unauthorized_scope", "scope_not_authorized"]) {
    assert.equal(classifyLinkedInOAuthFailure(error), "scope_unavailable");
  }
  assert.equal(classifyLinkedInOAuthFailure("user_cancelled_authorize"), "cancelled");
  assert.equal(classifyLinkedInOAuthFailure("user_cancelled_login"), "cancelled");
  assert.equal(classifyLinkedInOAuthFailure("access_denied"), "access_denied");
});
test("returns actionable but safe statuses for LinkedIn provider errors", () => {
  assert.equal(classifyLinkedInOAuthFailure("invalid_request"), "app_not_authorized");
  assert.equal(classifyLinkedInOAuthFailure("unauthorized_client"), "app_not_authorized");
  assert.equal(classifyLinkedInOAuthFailure("server_error"), "provider_unavailable");
  assert.equal(classifyLinkedInOAuthFailure("temporarily_unavailable"), "provider_unavailable");
});
test("does not echo unexpected LinkedIn error values, descriptions or secrets", () => {
  for (const error of [null, "", "test-client-secret", "token=example", "code=example", "a".repeat(600)]) {
    assert.equal(classifyLinkedInOAuthFailure(error), "authorization_failed");
  }
});
