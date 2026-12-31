import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { CORE_VALUES, SITGURU_IDENTITY, TRUST_APPLICATIONS, TRUST_FRAMEWORK } from "./identity";

describe("SitGuru corporate identity", () => {
  it("keeps the five approved TRUST principles in acronym order", () => {
    assert.equal(TRUST_FRAMEWORK.map(p => p.letter).join(""), "TRUST");
    assert.deepEqual(TRUST_FRAMEWORK.map(p => p.title), ["Transparency", "Relationships", "Unified Community", "Safety & Stewardship", "Technology with Integrity"]);
    assert.equal(new Set(TRUST_FRAMEWORK.map(p => p.id)).size, 5);
  });
  it("gives every audience a practical example for every principle", () => {
    for (const examples of Object.values(TRUST_APPLICATIONS)) {
      assert.equal(examples.length, TRUST_FRAMEWORK.length);
      assert.ok(examples.every(e => e.trim().length > 0));
    }
  });
  it("keeps the corporate playbook aligned with the shared source", () => {
    const playbook = readFileSync("docs/corporate/sitguru-corporate-playbook.md", "utf8");
    for (const copy of Object.values(SITGURU_IDENTITY)) assert.ok(playbook.includes(copy));
    for (const p of TRUST_FRAMEWORK) {
      assert.ok(playbook.includes(p.title));
      assert.ok(playbook.includes(p.description));
      assert.ok(playbook.includes(p.question));
    }
    for (const value of CORE_VALUES) assert.ok(playbook.includes(value.description));
  });
  it("integrates About, academies, learning and company playbooks", () => {
    const surfaces = [
      "app/about/page.tsx",
      "app/guru/dashboard/university/page.tsx",
      "app/customer/dashboard/university/page.tsx",
      "app/ambassador/training/page.tsx",
      "app/intern/learning/page.tsx",
      "app/intern/onboarding/page.tsx",
      "components/portal/TrainingBoard.tsx",
      "components/internship/InternshipPlaybook.tsx",
      "components/internship/LivingGrowthPlaybook.tsx",
      "components/admin/growth/GrowthPlaybookPanel.tsx",
      "app/help/careers/internship-program/page.tsx",
    ];
    for (const file of surfaces) assert.match(readFileSync(file, "utf8"), /@\/components\/sitguru\/CorporateIdentity/, file);
    assert.match(readFileSync("app/about/page.tsx", "utf8"), /<CorporateIdentity anchors \/>/);
    assert.match(readFileSync("components/Footer.tsx", "utf8"), /\/about#trust-framework/);
  });
});
