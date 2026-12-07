import assert from "node:assert/strict";
import test from "node:test";
import { isDelilahEventDiscoveryQuestion, resolveDelilahInstantFaqAnswer } from "./community-events-faqs";

test("event discovery stays live rather than returning a canned FAQ", () => {
  for (const q of ["What pet events are coming up?", "What upcoming pet events are near me?", "Show events in Philadelphia", "What's on?", "Near me"]) {
    assert.equal(isDelilahEventDiscoveryQuestion(q), true, q);
    assert.equal(resolveDelilahInstantFaqAnswer(q), null, q);
  }
});

test("event FAQs win over the event search", () => {
  for (const [q, expected] of [
    ["Do I need a SitGuru account to RSVP?", /guest/i],
    ["Can I RSVP without an account?", /guest/i],
    ["Are pet events free?", /free/i],
    ["Do I need a ticket if I RSVP?", /ticket/i],
    ["How do I track RSVPs for my event?", /counts/i],
    ["Can I bring my dog to an event?", /badge/i],
    ["How do I host an event on SitGuru?", /draft/i],
    ["How do I find pet-friendly places near me?", /Eat, Stay, Play/i],
  ] as const) {
    assert.equal(isDelilahEventDiscoveryQuestion(q), false, q);
    assert.match(resolveDelilahInstantFaqAnswer(q) || "", expected, q);
  }
});


test("Delilah answers routine questions personally without unrelated signup pitches", () => {
  for (const q of ["Can I RSVP without an account?", "Are pet events free?", "Can I bring my dog to an event?", "How do I track RSVPs for my event?"]) {
    const answer = resolveDelilahInstantFaqAnswer(q) || "";
    assert.ok(answer.length > 0, q);
    assert.ok(answer.trim().split(/\s+/).length <= 25, q);
    assert.doesNotMatch(answer, /\[\[cta:/, q);
  }
});
