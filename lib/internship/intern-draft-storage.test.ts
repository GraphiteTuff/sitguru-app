import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { internDraftHasContent, internDraftStorageKey } from "./intern-draft-storage";

describe("intern draft storage", () => {
  it("builds a stable key from intern work identifiers", () => {
    assert.equal(
      internDraftStorageKey(["assignment", "intern-1", "task-9"]),
      "sitguru-intern-draft:assignment:intern-1:task-9",
    );
  });

  it("treats blank drafts as empty and typed drafts as content", () => {
    assert.equal(internDraftHasContent({ notes: "  ", links: ["", ""] }), false);
    assert.equal(internDraftHasContent({ notes: "Campus story draft" }), true);
  });
});
