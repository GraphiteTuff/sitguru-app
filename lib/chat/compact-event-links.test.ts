import assert from "node:assert/strict";
import test from "node:test";
import { splitCompactEventLinks } from "./compact-event-links";

test("long Google search links render as short honest labels", () => {
  const url = "https://www.google.com/search?q=Holiday%20Rescue%20Fundraiser%20" + "x".repeat(200);
  assert.deepEqual(splitCompactEventLinks(url), [{ text: "Find event listing", href: url }]);
});

test("event paths are labeled and surrounding text is preserved", () => {
  assert.deepEqual(splitCompactEventLinks("More: /events. /events/host"), [
    { text: "More: " }, { text: "Browse all events", href: "/events" },
    { text: ". " }, { text: "Host an event", href: "/events/host" },
  ]);
  assert.deepEqual(splitCompactEventLinks("/events/winter-pet-party"), [
    { text: "View event", href: "/events/winter-pet-party" },
  ]);
});

test("does not turn unsafe schemes or credential-bearing URLs into anchors", () => {
  const text = "javascript:alert(1) https://user:pass@example.com";
  assert.ok(splitCompactEventLinks(text).every((part) => !part.href));
});
