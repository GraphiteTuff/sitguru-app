import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (path: string) => readFileSync(path, "utf8");

test("public and help navigation use Careers & Internships without changing URLs", () => {
  for (const file of ["components/Header.tsx", "components/Footer.tsx"]) {
    const text = source(file);
    assert.ok(text.includes('{ label: "Careers & Internships", href: "/careers" }'));
    assert.ok(!text.includes('{ label: "Careers", href: "/careers" }'));
  }
  assert.match(source("components/help/HelpShell.tsx"), /href="\/help\/careers"[^>]*>\s*Careers &amp; Internships/);
  assert.ok(source("app/careers/page.tsx").includes('title: "Careers & Internships | SitGuru"'));
  assert.ok(source("components/careers/CareerJobDetail.tsx").includes("Back to Careers &amp; Internships"));
});

test("job-board filters preserve the distinct Careers and Internships choices", () => {
  const text = source("components/careers/CareersJobBoard.tsx");
  assert.ok(text.includes('label: "Careers"'));
  assert.ok(text.includes('label: "Internships"'));
});
