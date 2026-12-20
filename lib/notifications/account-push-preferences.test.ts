import test from "node:test";
import assert from "node:assert/strict";
import { optionalPushCategory, readAccountPushPreferences } from "./account-push-preferences";

test("mobile and legacy preference rows preserve explicit opt-outs", () => {
  assert.deepEqual(readAccountPushPreferences({ liveWalkUpdates: false, chatMediaActivity: false, financialTransactions: false }), {
    liveWalkUpdates: false, chatMediaActivity: false, financialTransactions: false,
  });
  assert.deepEqual(readAccountPushPreferences({ pawreport_alerts: false, message_alerts: 0, payment_alerts: "false" }), {
    liveWalkUpdates: false, chatMediaActivity: false, financialTransactions: false,
  });
  assert.equal(readAccountPushPreferences(null).liveWalkUpdates, true);
});
test("optional push categories do not suppress security or safety notifications", () => {
  assert.equal(optionalPushCategory("booking_request", "sitguru-bookings"), "liveWalkUpdates");
  assert.equal(optionalPushCategory("pawreport_walk_started", "sitguru-care"), "liveWalkUpdates");
  assert.equal(optionalPushCategory("message", "sitguru-messages"), "chatMediaActivity");
  assert.equal(optionalPushCategory("payment_succeeded", "sitguru-bookings"), "financialTransactions");
  assert.equal(optionalPushCategory("security_alert", "sitguru-bookings"), null);
  assert.equal(optionalPushCategory("pawreport_safety_alert", "sitguru-care"), null);
  assert.equal(optionalPushCategory("unknown", "sitguru-bookings"), null);
});
