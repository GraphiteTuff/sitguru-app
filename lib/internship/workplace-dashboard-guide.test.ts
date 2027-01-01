import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { workplaceGuideForRole, WORKPLACE_GUIDE_SECTIONS } from "./workplace-dashboard-guide";
import { INTERN_STUDENT_DESTINATIONS, INTERN_STUDENT_NAV_GROUPS } from "./intern-portal-nav";

describe("workplace dashboard guide", () => {
  it("covers every student navigation destination once", () => {
    const items = WORKPLACE_GUIDE_SECTIONS.flatMap((section) => section.items);
    const titles = items.map((item) => item.title);
    assert.equal(new Set(titles).size, titles.length);
    const ids = INTERN_STUDENT_NAV_GROUPS.flatMap((group) => [...group.ids]);
    for (const id of ids) {
      const destination = INTERN_STUDENT_DESTINATIONS.find((item) => item.id === id);
      assert.ok(destination, id);
      assert.ok(titles.includes(id === "home" ? "My Dashboard" : destination.label), id);
    }
    for (const item of items) {
      assert.ok(item.intern.length > 20 && item.manager.length > 20 && item.admin.length > 20);
    }
  });

  it("returns only student instructions in the intern view, and staff instructions in staff workspaces", () => {
    const student = workplaceGuideForRole("intern").flatMap((section) => section.items);
    assert.ok(student.every((item) => item.instructions.length === 1 && item.instructions[0].role === "intern"));
    for (const role of ["manager", "admin"] as const) {
      const staff = workplaceGuideForRole(role).flatMap((section) => section.items);
      assert.equal(staff.length, student.length);
      assert.ok(staff.every((item) => item.instructions.length === 3 && item.instructions[0].role === role));
    }
    assert.doesNotMatch(JSON.stringify(WORKPLACE_GUIDE_SECTIONS), /phaedra|rosario|@stu-mail|\bava\b|\bjason\b/i);
  });

  it("uses the existing authenticated shared toolkit in all three portals", () => {
    const shared = readFileSync("components/portal/SharedTeamToolkitAssets.tsx", "utf8");
    assert.match(shared, /<WorkplaceDashboardGuide role=\{role\}/);
    for (const role of ["intern", "manager", "admin"]) {
      const source = readFileSync(`app/${role}/toolkit/page.tsx`, "utf8");
      assert.ok(source.includes(`<SharedTeamToolkitAssets role="${role}"`));
      assert.ok(role === "admin" ? source.includes("getAdminIdentity") : source.includes(`requireGrowthWorkplace("${role}")`));
    }
  });
});
