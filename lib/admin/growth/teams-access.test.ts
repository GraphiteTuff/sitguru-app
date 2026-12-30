import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TeamsCollaborationLinks from "@/components/portal/TeamsCollaborationLinks";
import {
  isSitGuruWorkEmail,
  canSeeLeadershipCollaboration,
  sitguruTeamsChannelHref,
  sitguruGrowthTeamsChannelLinks,
  sitguruTeamsHref,
  teamsChannelForSitguruPath,
  SITGURU_GROWTH_TEAMS_CHANNELS,
  SITGURU_GROWTH_TEAMS_TEAM,
  SITGURU_TEAMS_CLOUD_HOME,
} from "./teams-access";

describe("isSitGuruWorkEmail", () => {
  it("allows SitGuru work mailboxes", () => {
    assert.equal(isSitGuruWorkEmail("jason@sitguru.com"), true);
    assert.equal(isSitGuruWorkEmail("ava@sitguru.com"), true);
    assert.equal(isSitGuruWorkEmail("  Ava@SitGuru.com "), true);
  });

  it("rejects school, personal, and empty addresses", () => {
    assert.equal(isSitGuruWorkEmail("student@university.edu"), false);
    assert.equal(isSitGuruWorkEmail("jasongraff1978@gmail.com"), false);
    assert.equal(isSitGuruWorkEmail("ava@sitgur.com"), false);
    assert.equal(isSitGuruWorkEmail(""), false);
    assert.equal(isSitGuruWorkEmail(null), false);
  });
});

describe("SitGuru Marketing & Community Growth Teams", () => {
  it("defaults to teams.cloud.microsoft", () => {
    assert.equal(SITGURU_TEAMS_CLOUD_HOME, "https://teams.cloud.microsoft");
    assert.equal(sitguruTeamsHref(), SITGURU_TEAMS_CLOUD_HOME);
  });

  it("names live channels and maps SitGuru process paths", () => {
    assert.match(SITGURU_GROWTH_TEAMS_TEAM.name, /Marketing & Community Growth/);
    const labels = SITGURU_GROWTH_TEAMS_CHANNELS.map((item) => item.label);
    assert.deepEqual(labels, [
      "General",
      "Analytics and Results",
      "Content and Social",
      "Growth and Strategy",
      "Intern Projects",
      "Announcements",
      "Campus Growth",
      "Weekly Meetings",
      "Leadership - Jason, Danette, and Ava",
      "Partnerships and Community",
    ]);
    assert.equal(
      SITGURU_GROWTH_TEAMS_CHANNELS.find((item) => item.id === "leadership")?.private,
      true,
    );
    assert.ok(
      SITGURU_GROWTH_TEAMS_CHANNELS.every(
        (item) => item.process && item.sitguruPaths.length > 0,
      ),
    );
  });

  it("maps SitGuru report routes back to Teams channels", () => {
    assert.equal(
      teamsChannelForSitguruPath("/manager/analytics")?.id,
      "analytics-results",
    );
    assert.equal(teamsChannelForSitguruPath("/intern/manage")?.id, "intern-projects");
    assert.equal(
      teamsChannelForSitguruPath("/manager/partners")?.id,
      "partnerships-community",
    );
  });

  it("routes the three added channels across the portals", () => {
    for (const page of ["/admin/announcements", "/manager/announcements", "/intern/announcements"]) {
      assert.equal(teamsChannelForSitguruPath(page)?.id, "announcements");
    }
    assert.equal(teamsChannelForSitguruPath("/manager/campus-growth")?.id, "campus-growth");
    assert.equal(teamsChannelForSitguruPath("/intern/campus-growth")?.id, "campus-growth");
    assert.equal(teamsChannelForSitguruPath("/manager/calendar")?.id, "weekly-meetings");
    assert.equal(teamsChannelForSitguruPath("/intern/calendar")?.id, "weekly-meetings");
  });

  it("resolves configured business URLs and rejects non-Teams destinations", () => {
    const key = "NEXT_PUBLIC_SITGURU_TEAMS_CHANNEL_CAMPUS_URL";
    const original = process.env[key];
    try {
      const url = "https://teams.cloud.microsoft/l/channel/example/Campus?tenantId=example";
      process.env[key] = url;
      assert.equal(sitguruTeamsChannelHref("campus-growth"), url);
      assert.equal(sitguruGrowthTeamsChannelLinks().find((item) => item.id === "campus-growth")?.href, url);
      process.env[key] = "https://example.com";
      assert.equal(sitguruTeamsChannelHref("campus-growth"), sitguruTeamsHref());
    } finally {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    }
  });

  it("exposes channel links that fall back to Teams cloud home", () => {
    const links = sitguruGrowthTeamsChannelLinks();
    assert.equal(links.length, 9);
    assert.ok(links.every((item) => item.href.startsWith("https://")));
    assert.ok(links.every((item) => !item.private));
    assert.equal(sitguruGrowthTeamsChannelLinks("lola@sitguru.com").length, 9);
    assert.equal(sitguruGrowthTeamsChannelLinks("ava@sitguru.com").length, 10);
    assert.equal(canSeeLeadershipCollaboration("jason@sitguru.com"), true);
    assert.equal(canSeeLeadershipCollaboration("student@school.edu"), false);
  });
});


describe("Microsoft 365 collaboration panel", () => {
  it("renders the semester archive and nine standard channels without leadership for interns", () => {
    const html = renderToStaticMarkup(createElement(TeamsCollaborationLinks, {
      email: "lola@sitguru.com", audience: "intern",
    }));
    for (const text of ["Announcements", "Campus Growth", "Weekly Meetings", "Spring 2027 shared archive"]) {
      assert.ok(html.includes(text));
    }
    assert.ok(!html.includes("Leadership - Jason"));
  });

  it("provides an account warning to guests and retains the manager leadership shortcut", () => {
    const guest = renderToStaticMarkup(createElement(TeamsCollaborationLinks, {
      email: "student@school.edu", audience: "intern",
    }));
    assert.match(guest, /guest invitation/);
    assert.ok(!guest.includes("Leadership - Jason"));
    const manager = renderToStaticMarkup(createElement(TeamsCollaborationLinks, {
      email: "ava@sitguru.com", audience: "manager",
    }));
    assert.ok(manager.includes("Leadership - Jason"));
  });
});
