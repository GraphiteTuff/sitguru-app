import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Admin Finance separates read-only drafts from the payable ledger", () => {
  const page = source("app/admin/hr/people/payments/page.tsx");
  const queue = source("components/staff-time/AdminPaymentQueue.tsx");
  const query = source("lib/staff-time/queries.ts");
  assert.doesNotMatch(page, /Saved drafts|count\("draft"\)|#drafts/);
  assert.doesNotMatch(queue, /Saved, Not Submitted|Draft — not submitted|id="drafts"/);
  const tracking = source("lib/staff-time/team-tracking.ts");
  assert.match(page, /TeamHoursTracking/);
  assert.match(tracking, /p.status==="draft"/);
  assert.doesNotMatch(tracking, /\.insert\(|\.update\(|\.rpc\(/);
  const financeStatuses = query.slice(query.indexOf("const CONTRACTOR_STATUSES"), query.indexOf("async function queryPaymentPeriodQueue"));
  assert.doesNotMatch(financeStatuses, /"draft"/);
  assert.ok(query.includes('.in("employment_classification", ["contractor","unpaid_intern"])'));
  assert.match(query, /manager_approved/);
  assert.match(query, /finalized/);
});

test("Contractor finance transitions are all server-authorized atomic RPC calls", () => {
  const action = source("lib/staff-time/actions.ts");
  const migration = source("supabase/migrations/20261115_staff_payments_atomic_finance.sql");
  for (const name of [
    "staff_time_submit_period", "staff_time_approve_period",
    "staff_time_return_period", "staff_time_record_confirmed_ach",
  ]) {
    assert.match(action, new RegExp(name));
    assert.match(migration, new RegExp("function public\\." + name));
  }
  assert.match(migration, /staff_period_audit_events/);
  assert.match(migration, /security invoker/g);
  assert.match(migration, /revoke all on function/);
  assert.match(action, /amountCents !== Number\(periodRow\.amount_cents\)/);
});

test("Weekly cadence is engagement-specific, previous approved periods remain immutable", () => {
  const period = source("lib/staff-time/periods.ts");
  const query = source("lib/staff-time/queries.ts");
  assert.match(period, /paymentPeriodContaining/);
  assert.match(query, /engagement\.paymentCadence/);
  assert.match(query, /if \(!\["draft", "needs_correction"\]\.includes\(period\.status\)\) return period/);
});

test("Manager views show submitted, Admin reviewed and Paid stages", () => {
  for (const file of ["MyTimeDesk", "MyTimePanel", "PaymentsDesk"]) {
    const code = source(`components/staff-time/${file}.tsx`);
    assert.match(code, /submittedAt/);
    assert.match(code, /approvedAt/);
    assert.match(code, /paidAt/);
  }
});


test("payment desk uses stored member avatars without altering the payment ledger", () => {
  const page=source("app/admin/hr/people/payments/page.tsx");
  const tracking=source("components/staff-time/TeamHoursTracking.tsx");
  const queue=source("components/staff-time/AdminPaymentQueue.tsx");
  const lookup=source("lib/staff-time/team-avatars.ts");
  assert.ok(page.indexOf("if (!canAccessContractorFinance)") < page.indexOf("await loadTeamPaymentAvatars("));
  assert.match(page, /avatars=\{avatars\}/);
  assert.match(lookup, /\.from\("profiles"\)/);
  assert.match(lookup, /\.in\("id",batch\)/);
  assert.match(lookup, /\.in\("user_id",batch\)/);
  assert.doesNotMatch(lookup, /\.insert\(|\.update\(|\.upsert\(|\.rpc\(/);
  assert.match(tracking, /src=\{avatars\[e.userId\]\}/);
  assert.equal(queue.split('src={avatars[item.engagement.userId]}').length-1,5);
});
