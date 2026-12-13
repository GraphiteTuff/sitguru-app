import assert from "node:assert/strict";
import test from "node:test";
import { isMessengerAudioRoute, protectsExternalAudio } from "./ambient-audio-session";

test("iPhone, iPad, Android and coarse-pointer devices protect external audio", () => {
  assert.equal(protectsExternalAudio("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5, true), true);
  assert.equal(protectsExternalAudio("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 5, false), true);
  assert.equal(protectsExternalAudio("Mozilla/5.0 (Linux; Android 15)", 5, true), true);
  assert.equal(protectsExternalAudio("Unknown browser", 0, true), true);
});

test("desktop retains its existing chimes", () => {
  assert.equal(protectsExternalAudio("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", 0, false), false);
  assert.equal(protectsExternalAudio("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 0, false), false);
});

test("all portal messaging routes retain mounted media", () => {
  for (const path of ["/messages", "/messages/abc", "/admin/messages", "/admin/messages/abc", "/manager/messages", "/intern/messages", "/guru/dashboard/messages", "/ambassador/dashboard/messages", "/customer/dashboard/messenger"]) assert.equal(isMessengerAudioRoute(path), true, path);
  for (const path of ["/reads", "/admin/message-settings", "/messages-archive", "/"]) assert.equal(isMessengerAudioRoute(path), false, path);
});
