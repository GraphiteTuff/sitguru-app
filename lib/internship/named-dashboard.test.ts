import assert from "node:assert/strict";
import { test } from "node:test";
import { canPreviewInternPortal } from "./manager-access";
import { isNamedInternDashboardPath, namedInternDashboardPath, resolveNamedDashboardStudent, schoolDashboardSegment, schoolSlugFromDashboardSegment, studentDashboardSegment, withNamedDashboardQuery } from "./named-dashboard";
import { INTERN_STUDENT_NAV_GROUPS, internPortalNavActive, studentNavGroupItems } from "./intern-portal-nav";

const student = { id: "11111111-aaaa-4000-8000-000000000001", fullName: "Alex Example", preferredName: "Alex" };
const sameName = { id: "11111111-bbbb-4000-8000-000000000002", fullName: "Alex Student" };
const other = { id: "22222222-aaaa-4000-8000-000000000003", fullName: "Jordan Example" };

test("canonical dashboard URL contains school and preferred first name, never surname or full ID", () => {
  assert.equal(namedInternDashboardPath("penn-state-abington", student, [student, other]), "/intern/penn-state-abington/alex");
  assert.equal(namedInternDashboardPath("penn-state-abington", { ...student, preferredName: "Mary-Jane Smith" }, []), "/intern/penn-state-abington/mary-jane");
  assert.equal(namedInternDashboardPath("penn-state-abington", { ...student, preferredName: "李 Example" }, []), "/intern/penn-state-abington/%E6%9D%8E");
});

test("same school and first name receive deterministic distinct suffixes; ambiguous links fail closed", () => {
  const roster = [student, sameName, other];
  const a = studentDashboardSegment(student, roster);
  const b = studentDashboardSegment(sameName, [...roster].reverse());
  assert.notEqual(a, b);
  assert.equal(resolveNamedDashboardStudent(a, roster)?.id, student.id);
  assert.equal(resolveNamedDashboardStudent(b, roster)?.id, sameName.id);
  assert.equal(resolveNamedDashboardStudent("alex", roster), null);
  assert.equal(resolveNamedDashboardStudent(a, [student, other])?.id, student.id);
  assert.equal(resolveNamedDashboardStudent("alex--11111111", roster), null);
});

test("school slugs do not shadow reserved existing routes, and navigation recognizes named dashboard", () => {
  for (const slug of ["assignments", "login", "manage", "portfolio", "u-assignments", "penn-state"]) {
    const segment = schoolDashboardSegment(slug)!;
    assert.equal(schoolSlugFromDashboardSegment(segment), slug);
    assert.equal(isNamedInternDashboardPath(`/intern/${segment}/alex`), true);
  }
  for (const path of ["/intern/assignments/abcd", "/intern/content/reads", "/intern/portfolio", "/intern/manage/alex", "/intern/learning", "/intern/a/%2F"]) {
    assert.equal(isNamedInternDashboardPath(path), false, path);
  }
  const home = INTERN_STUDENT_NAV_GROUPS.flatMap(studentNavGroupItems).find(item => item.id === "home")!;
  assert.equal(internPortalNavActive("/intern/penn-state/alex", "", home), true);
  assert.equal(withNamedDashboardQuery("/intern/penn-state/alex", { view: student.id, ok: "Saved", tab: "home" }), "/intern/penn-state/alex?ok=Saved&tab=home");
});

test("a readable student identifier never overrides existing account and manager authorization", () => {
  const target = resolveNamedDashboardStudent("alex", [student, other])!;
  assert.equal(canPreviewInternPortal({ actor: "intern", actorInternId: other.id, targetInternId: target.id }), false);
  assert.equal(canPreviewInternPortal({ actor: "none", targetInternId: target.id }), false);
  assert.equal(canPreviewInternPortal({ actor: "manager", actorUserId: "manager-a", managerUserId: "manager-b", targetInternId: target.id }), false);
  assert.equal(canPreviewInternPortal({ actor: "manager", actorUserId: "manager-a", managerUserId: "manager-a", targetInternId: target.id }), true);
  assert.equal(canPreviewInternPortal({ actor: "supervisor", canAccessAdmin: true, targetInternId: target.id }), true);
});

test("the personal dashboard route remains compatible with login deep links and existing section URLs", async () => {
  const { internPortalDestination } = await import("./intern-growth");
  const personal = "/intern/penn-state-abington/alex";
  assert.equal(internPortalDestination(personal, true), personal);
  assert.equal(internPortalDestination(personal, false), "/intern/onboarding");
  const { readdirSync } = await import("node:fs");
  const { RESERVED_INTERN_SEGMENTS } = await import("./named-dashboard");
  for (const entry of readdirSync("app/intern", { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith("[")) assert.ok(RESERVED_INTERN_SEGMENTS.has(entry.name), entry.name);
  }
});
