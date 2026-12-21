import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  internHelpFaqFromStaffRecord,
  staffInternHelpFaqId,
  validateInternHelpStaffFaq,
} from "./intern-help-staff";

describe("intern help staff faqs", () => {
  it("accepts a complete staff answer and rejects a short one", () => {
    const valid = validateInternHelpStaffFaq({
      question: "Where is the campus flyer template?",
      answer: "Open Success Center, download the campus flyer, and save your draft before you share it.",
      category: "Growth",
      articleSlug: "campus-growth",
      keywords: "flyer template",
    });
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.equal(valid.value.articleSlug, "campus-growth");
      assert.ok(valid.value.keywords.includes("campus"));
    }

    const invalid = validateInternHelpStaffFaq({
      question: "Hi",
      answer: "Too short",
      category: "Growth",
      articleSlug: "campus-growth",
    });
    assert.equal(invalid.ok, false);
  });

  it("maps a staff row into a Success Center answer", () => {
    const faq = internHelpFaqFromStaffRecord({
      id: "11111111-1111-4111-8111-111111111111",
      builtinId: null,
      question: "Where is the campus flyer template?",
      answer: "Open Success Center, download the campus flyer, and save your draft before you share it.",
      category: "Growth",
      articleSlug: "campus-growth",
      keywords: ["campus", "flyer"],
      status: "published",
      createdAt: "2026-12-21T12:00:00.000Z",
      updatedAt: "2026-12-21T12:00:00.000Z",
    });
    assert.equal(faq.id, staffInternHelpFaqId("11111111-1111-4111-8111-111111111111"));
    assert.equal(faq.href, "/intern/help/campus-growth");
  });
});
