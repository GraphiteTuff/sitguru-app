import { test } from "node:test";
import assert from "node:assert/strict";
import type { AdminIdentity } from "./identity";
import { canReadAdminMessages, canWriteAdminMessages } from "./messaging-access";

const identity = (role: string, operations: boolean, isSuperUser = false): AdminIdentity => ({
  id: "fixture", email: "fixture@example.test", role,
  canAccessAdmin: true, canAccessFinancials: false, canManageUsers: false,
  canManageRoles: false, canResetPasswords: false, isSuperUser, portalAreas: null,
  modules: { social_media: false, operations, growth_marketing: false, financials: false, analytics_admin: false },
});

test("verified HQ super admins may send without a marketplace admin role", () => {
  assert.equal(canWriteAdminMessages(identity("super_admin", true, true)), true);
});
test("operations staff may send; viewer may only read", () => {
  assert.equal(canWriteAdminMessages(identity("support_admin", true)), true);
  assert.equal(canReadAdminMessages(identity("support_viewer", true)), true);
  assert.equal(canWriteAdminMessages(identity("support_viewer", true)), false);
});
test("non-HQ and non-operations identities cannot access messaging", () => {
  assert.equal(canReadAdminMessages(null), false);
  assert.equal(canWriteAdminMessages(null), false);
  assert.equal(canWriteAdminMessages(identity("marketing_admin", false)), false);
  assert.equal(canWriteAdminMessages({ ...identity("support_admin", true), canAccessAdmin: false }), false);
});
