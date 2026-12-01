import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("gallery writes do not replace the Guru profile photograph", () => {
  const store = source("./store.ts");
  assert.doesNotMatch(store, /syncPrimaryProfilePhoto/);
  assert.doesNotMatch(store, /from\("gurus"\)\.update/);
  assert.doesNotMatch(store, /from\("profiles"\)\.update/);
  assert.doesNotMatch(store, /PRIMARY_PUBLIC_BUCKET/);
  assert.match(store, /status: "pending"/);
  assert.match(store, /You cannot review your own Life with Pets media/);
  assert.match(store, /pendingOnly/);
});

test("public gallery delivery stays on approved items", () => {
  const store = source("./store.ts");
  assert.match(store, /\.eq\("status", "approved"\)/);
  assert.match(store, /isPublishedGuruGalleryProfile/);
});
