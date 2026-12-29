import test from "node:test";
import assert from "node:assert/strict";
import { OFFICIAL_NETWORKS, eligibilityFor, shouldThrottleSync, channelConnectionPresentation } from "./sync-all-policy";
import type { AutoSyncReadiness } from "./sync-all-policy";

const base: AutoSyncReadiness = {
  metaEnabled: true, tiktokEnabled: true, tiktokEnvironment: "sandbox",
  tiktokConnected: true, tiktokScopes: ["video.upload", "user.info.stats", "user.info.basic"],
  linkedinEnabled: true, linkedinConnected: false,
};

test("all six SitGuru channels appear in the single automatic synchronization policy", () => {
  assert.deepEqual(OFFICIAL_NETWORKS, ["facebook", "instagram", "tiktok", "x", "youtube", "linkedin"]);
  assert.equal(eligibilityFor("facebook", base).action, "sync");
  assert.equal(eligibilityFor("instagram", base).action, "sync");
});
test("sandbox TikTok never produces alleged production posts or follower data", () => {
  assert.deepEqual([eligibilityFor("tiktok", base).action, eligibilityFor("tiktok", base).status], ["skip", "sandbox_only"]);
  const production = { ...base, tiktokEnvironment: "production" };
  assert.equal(eligibilityFor("tiktok", production).action, "sync"); // only verified account statistics; videos require video.list
  assert.equal(eligibilityFor("tiktok", { ...production, tiktokConnected: false }).status, "needs_connection");
});
test("pending LinkedIn approval and billable X / unconfigured YouTube are never contacted", () => {
  assert.equal(eligibilityFor("linkedin", base).action, "skip");
  assert.equal(eligibilityFor("linkedin", { ...base, linkedinConnected: true }).action, "sync");
  assert.deepEqual([eligibilityFor("x", base).action, eligibilityFor("x", base).status], ["skip", "manual_paid"]);
  assert.deepEqual([eligibilityFor("youtube", base).action, eligibilityFor("youtube", base).status], ["skip", "needs_connection"]);
});
test("a short cooldown avoids duplicate user-triggered provider imports", () => {
  const now = Date.parse("2026-12-01T04:00:00.000Z");
  assert.equal(shouldThrottleSync("2026-12-01T03:59:00.000Z", now), true);
  assert.equal(shouldThrottleSync("2026-12-01T03:54:00.000Z", now), false);
  assert.equal(shouldThrottleSync(null, now), false);
  assert.equal(shouldThrottleSync("future", now), false);
});

test("connection card colors reflect provider connection status, not metric availability", () => {
  assert.deepEqual(channelConnectionPresentation("connected", "synced"), { tone: "green", label: "Connected" });
  assert.deepEqual(channelConnectionPresentation("connected", "partial"), { tone: "green", label: "Connected" });
  assert.deepEqual(channelConnectionPresentation("not_configured", "sandbox_only"), { tone: "amber", label: "Pending approval" });
  assert.deepEqual(channelConnectionPresentation("not_configured", "needs_approval"), { tone: "amber", label: "Pending approval" });
  assert.deepEqual(channelConnectionPresentation("not_configured", undefined, true), { tone: "amber", label: "Pending approval" });
  assert.deepEqual(channelConnectionPresentation("connected", undefined, true), { tone: "green", label: "Connected" });
  assert.deepEqual(channelConnectionPresentation("error", undefined, true), { tone: "red", label: "Connection error" });
  assert.deepEqual(channelConnectionPresentation("manual"), { tone: "amber", label: "Pending verification" });
  assert.deepEqual(channelConnectionPresentation("not_configured", "needs_connection"), { tone: "red", label: "Not connected" });
  assert.deepEqual(channelConnectionPresentation("not_configured"), { tone: "red", label: "Not connected" });
  assert.deepEqual(channelConnectionPresentation("error", "manual_paid"), { tone: "red", label: "Connection error" });
});
