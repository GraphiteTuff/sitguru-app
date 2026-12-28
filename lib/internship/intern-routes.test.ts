import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { INTERN_STUDENT_NAV_GROUPS, INTERN_PORTAL_SIDEBAR, studentNavGroupItems } from "./intern-portal-nav";
import { INTERN_MENU_WIRED, INTERN_ROUTES, internLegacySectionRedirect } from "./intern-routes";

describe("intern flat routes", () => {
  it("lists every sidebar destination", () => {
    assert.equal(INTERN_MENU_WIRED.length >= 17, true);
    assert.equal(INTERN_ROUTES.results, "/intern/results");
    assert.equal(INTERN_ROUTES.calendar, "/intern/calendar");
    assert.equal(INTERN_ROUTES.metrics, "/intern/metrics");
    assert.equal(INTERN_ROUTES.settings, "/intern/settings");
  });

  it("redirects legacy buried tabs to flat pages", () => {
    assert.equal(
      internLegacySectionRedirect({ tab: "work", focus: "checkin" }),
      "/intern/check-ins",
    );
    assert.equal(internLegacySectionRedirect({ tab: "work" }), "/intern/assignments");
    assert.equal(internLegacySectionRedirect({ tab: "project" }), "/intern/milestones");
    assert.equal(internLegacySectionRedirect({ focus: "messages" }), "/intern/messages");
    assert.equal(internLegacySectionRedirect({ tool: "brand" }), "/intern/toolkit?tool=brand");
    assert.equal(internLegacySectionRedirect({ tool: "toolkit" }), "/intern/toolkit");
    assert.equal(internLegacySectionRedirect({ edit: "page" }), "/intern/settings");
  });
});

it("student navigation preserves all distinct established routes and adds academic destinations", () => {
  const links = INTERN_STUDENT_NAV_GROUPS.flatMap(studentNavGroupItems);
  assert.equal(INTERN_STUDENT_NAV_GROUPS.length, 7);
  assert.equal(new Set(links.map(item => item.href)).size, links.length);
  for (const destination of INTERN_PORTAL_SIDEBAR) assert.ok(links.some(item => item.href === destination.href), destination.href);
  for (const path of ["/intern/learning", "/intern/grades", "/intern/announcements", "/intern/files", "/intern/final-project"]) assert.ok(links.some(item => item.href === path), path);
});
