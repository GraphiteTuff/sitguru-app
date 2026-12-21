import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  INTERN_HELP_FAQS,
  bestInternHelpFaqMatch,
  internHelpFaqById,
  mergeInternHelpFaqCatalog,
  rankInternHelpFaqs,
  searchInternHelpFaqs,
  topInternHelpFaqs,
} from "./intern-help-faqs";

describe("intern help faqs", () => {
  it("keeps at least 10 intern questions with answers and intern help links", () => {
    assert.ok(INTERN_HELP_FAQS.length >= 10);
    for (const item of INTERN_HELP_FAQS) {
      assert.ok(item.question.length > 12, item.id);
      assert.ok(item.answer.length > 40, item.id);
      assert.equal(item.href.startsWith("/intern/help/"), true, item.id);
    }
    assert.equal(topInternHelpFaqs().length, 10);
    assert.equal(internHelpFaqById("save-without-losing-work")?.id, "save-without-losing-work");
  });

  it("moves asked questions up and quieter questions down", () => {
    const ranked = rankInternHelpFaqs(INTERN_HELP_FAQS, {
      "login-help": 4,
      "log-hours": 2,
    });
    assert.equal(ranked[0]?.id, "login-help");
    assert.equal(ranked[1]?.id, "log-hours");
    assert.equal(topInternHelpFaqs({ "pack-crm": 9 })[0]?.id, "pack-crm");
  });

  it("finds intern wording and keeps higher ask counts first", () => {
    const matches = searchInternHelpFaqs("save draft", {
      "autosave-status": 3,
      "save-without-losing-work": 1,
    });
    assert.ok(matches.some((item) => item.id === "save-without-losing-work"));
    assert.equal(bestInternHelpFaqMatch("hours this week")?.id, "log-hours");
    assert.equal(bestInternHelpFaqMatch("save my assignment")?.id, "save-without-losing-work");
    assert.equal(bestInternHelpFaqMatch("hours")?.id, "log-hours");
    assert.equal(
      searchInternHelpFaqs("hours").some((item) => item.id === "where-work-happens"),
      false,
    );
    assert.equal(searchInternHelpFaqs("save", { "autosave-status": 8 })[0]?.id, "autosave-status");
  });

  it("includes staff answers in search and ranking", () => {
    const staffFaq = {
      id: "staff:11111111-1111-4111-8111-111111111111",
      question: "Where do I find the campus flyer template?",
      answer:
        "Open Success Center and download the campus flyer template, then save your draft before you share it with Ava.",
      category: "Growth",
      articleSlug: "campus-growth",
      href: "/intern/help/campus-growth",
      keywords: ["campus", "flyer", "template"],
      starterRank: 50,
    };
    const catalog = mergeInternHelpFaqCatalog([staffFaq]);
    assert.equal(catalog.length, INTERN_HELP_FAQS.length + 1);
    assert.equal(searchInternHelpFaqs("campus flyer", {}, catalog)[0]?.id, staffFaq.id);
    assert.equal(topInternHelpFaqs({ [staffFaq.id]: 12 }, 10, catalog)[0]?.id, staffFaq.id);
  });
});
