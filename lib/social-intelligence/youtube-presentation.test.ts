import assert from "node:assert/strict";
import { test } from "node:test";
import { youtubeImportPresentation } from "./youtube-presentation";
import type { AutoSyncEntry } from "./sync-all-policy";

const synced: AutoSyncEntry = { platform: "youtube", status: "synced", posts: 2, metricSnapshots: 2, note: "", checkedAt: "2026-12-29T20:42:00Z", lastSuccessAt: "2026-12-29T20:42:00Z" };
test("verified YouTube imports remain green even with zero videos in the selected period", () => {
  for (const status of ["synced", "partial", "recent"] as const) {
    const result = youtubeImportPresentation({ ...synced, status }, 0);
    assert.equal(result.text, "YouTube imported");
    assert.equal(result.tone, "good");
    assert.equal(result.importUnavailable, false);
    assert.match(result.detail, /No videos match/);
  }
  assert.equal(youtubeImportPresentation(synced, 2).text, "YouTube imported");
  assert.equal(youtubeImportPresentation({ ...synced, posts: 0, metricSnapshots: 0 }, 0).importUnavailable, false);
});
test("unverified or failed imports never display a green import badge", () => {
  for (const entry of [undefined, { ...synced, status: "error" as const }, { ...synced, lastSuccessAt: null }, { ...synced, posts: null }]) {
    assert.notEqual(youtubeImportPresentation(entry, 0).tone, "good");
    assert.equal(youtubeImportPresentation(entry, 0).importUnavailable, true);
    assert.equal(youtubeImportPresentation(entry, 2).importUnavailable, false);
  }
});
