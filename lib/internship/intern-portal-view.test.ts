import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { internViewIdFromParams, withInternView } from "./intern-view-links";

describe("intern portal view links", () => {
  it("keeps manager and admin on the same intern while they move around", () => {
    assert.equal(withInternView("/intern/work", "abc"), "/intern/work?view=abc");
    assert.equal(
      withInternView("/intern/toolkit?tool=brand", "abc"),
      "/intern/toolkit?tool=brand&view=abc",
    );
    assert.equal(withInternView("/intern/assignments", ""), "/intern/assignments");
    assert.equal(withInternView("/intern/milestones#syllabus", "abc"), "/intern/milestones?view=abc#syllabus");
    assert.equal(withInternView("/intern/final-project?tab=work#growth-study", "abc"), "/intern/final-project?tab=work&view=abc#growth-study");
  });

  it("reads the intern view id from search params", () => {
    assert.equal(internViewIdFromParams({ view: "intern-1" }), "intern-1");
    assert.equal(internViewIdFromParams({ view: ["intern-2"] }), "intern-2");
  });
});
