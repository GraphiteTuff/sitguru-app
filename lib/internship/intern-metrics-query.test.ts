import assert from "node:assert/strict";
import { test } from "node:test";
import nextConfig from "../../next.config";
import { INTERN_METRICS_SECTIONS, internMetricsSection, legacyInternMetricsHref } from "./intern-metrics-query";
import { INTERN_PORTAL_MOBILE_MORE, INTERN_PORTAL_SIDEBAR, INTERN_STUDENT_NAV_GROUPS, internPortalNavActive, studentNavGroupItems } from "./intern-portal-nav";
import { pathsForGrowthWorkspace, pathsForInternWorkspace } from "../realtime/query-keys";
import { searchDesk } from "../portal/desk-search-index";

test("old Insights route redirects to Metrics before loading any dashboard", async () => {
  const redirects = await nextConfig.redirects?.();
  assert.deepEqual(redirects?.find(rule => rule.source === "/intern/insights"), {
    source: "/intern/insights", destination: "/intern/metrics", permanent: false,
  });
});

test("legacy section URLs retain every filter, including repeated values", () => {
  const href = legacyInternMetricsHref({
    view: "reports", preset: "custom", start: "2026-12-01", end: "2026-12-20",
    platform: "linkedin", audience: "guru", campaign: "winter", tag: ["a", "b"], ignored: undefined,
  });
  assert.ok(href);
  const url = new URL(href, "https://www.sitguru.com");
  assert.equal(url.pathname, "/intern/metrics");
  assert.equal(url.searchParams.get("section"), "reports");
  assert.equal(url.searchParams.has("view"), false);
  for (const [key, value] of Object.entries({preset: "custom", start: "2026-12-01", end: "2026-12-20", platform: "linkedin", audience: "guru", campaign: "winter"})) {
    assert.equal(url.searchParams.get(key), value);
  }
  assert.deepEqual(url.searchParams.getAll("tag"), ["a", "b"]);
  assert.equal(legacyInternMetricsHref({view: "insights", section: "social"}), "/intern/metrics?section=social");
});

test("intern report sections do not overwrite staff preview identity", () => {
  const id = "db916846-df4a-4346-8a63-46689a9d0166";
  assert.equal(legacyInternMetricsHref({view: id, section: "reports"}), null);
  assert.equal(internMetricsSection(new URLSearchParams({view: id})), "overview");
  for (const section of INTERN_METRICS_SECTIONS) {
    const params = new URLSearchParams({view: id, section: section.id});
    assert.equal(internMetricsSection(params), section.id);
    assert.equal(params.get("view"), id);
  }
  assert.equal(internMetricsSection(new URLSearchParams({section: "invalid"})), "overview");
});

test("desktop, mobile, search and realtime point to only the canonical dashboard", () => {
  for (const links of [INTERN_PORTAL_SIDEBAR, INTERN_PORTAL_MOBILE_MORE, INTERN_STUDENT_NAV_GROUPS.flatMap(studentNavGroupItems)]) {
    const matches = links.filter(link => link.href === "/intern/metrics");
    assert.equal(matches.length, 1);
    assert.equal(matches[0].label, "My Metrics & Insights");
    assert.equal(links.some(link => String(link.href) === "/intern/insights"), false);
  }
  const nav = INTERN_PORTAL_SIDEBAR.find(link => link.id === "metrics")!;
  assert.equal(internPortalNavActive("/intern/metrics", "?section=reports", nav), true);
  assert.equal(internPortalNavActive("/intern/social-intelligence", "", nav), false);
  assert.ok(searchDesk("intern", "insights").some(hit => hit.href === "/intern/metrics"));
  for (const paths of [pathsForInternWorkspace(), pathsForGrowthWorkspace()]) {
    assert.equal(paths.filter(path => path === "/intern/metrics").length, 1);
    assert.equal(paths.some(path => String(path) === "/intern/insights"), false);
  }
});
