import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("manager submits a confirmed saved period and sends an exact-record alert", () => {
  const action = read("lib/staff-time/actions.ts");
  assert.match(action, /staff_time_submit_period/);
  assert.match(action, /submitted !== true/);
  assert.match(action, /notifyHref: `\/admin\/hr\/people\/payments#period-/);
  assert.match(action, /resourceVersion: now/);
});

test("founder and active HR approvers are the contractor submission notification recipients", () => {
  const receivers = read("lib/realtime/recipients.ts");
  const publisher = read("lib/realtime/publish-staff-time.ts");
  assert.match(receivers, /listContractorHoursApproverIds/);
  assert.match(receivers, /SUPER_USER_EMAILS/);
  assert.match(publisher, /notifyRecipientUserIds/);
  assert.match(publisher, /TIME_PERIOD_SUBMITTED/);
});

test("bell delivery honors targeted recipients and avoids duplicate events", () => {
  const publisher = read("lib/realtime/publish-live-signal.ts");
  assert.match(publisher, /ignoreDuplicates: true/);
  assert.match(publisher, /insertedSignals/);
  assert.match(publisher, /notifyRecipientUserIds/);
});

test("previous periods remain visible in Manager and Admin preview after rollover", () => {
  const queries = read("lib/staff-time/queries.ts");
  assert.match(queries, /listRecentStaffPeriods/);
  assert.match(queries, /recentPeriods,/);
  for (const filename of ["MyTimeDesk", "MyTimePanel", "PaymentsDesk"]) {
    assert.match(read(`components/staff-time/${filename}.tsx`), /data\.recentPeriods/);
  }
});

test("Admin HQ and Action Center link to one contractor record", () => {
  const queue = read("components/staff-time/AdminPaymentQueue.tsx");
  const actions = read("app/admin/action-center/page.tsx");
  assert.match(queue, /id=\{`period-/);
  assert.match(actions, /\/admin\/hr\/people\/payments#period-/);
});


test("manager receives an own-account submission confirmation without Admin review permission", () => {
  const action = read("lib/staff-time/actions.ts");
  const publisher = read("lib/realtime/publish-staff-time.ts");
  assert.match(action, /await publishManagerTimesheetReceipt\(/);
  assert.match(publisher, /export async function publishManagerTimesheetReceipt/);
  assert.match(publisher, /eventType = "time.period.submission_confirmed"/);
  assert.match(publisher, /recipientUserIds: \[input\.engagement\.userId\]/);
  assert.match(publisher, /notifyRecipientUserIds: \[input\.engagement\.userId\]/);
  assert.match(publisher, /actorUserId: null/);
  assert.match(publisher, /notifyTitle: "Your hours were submitted successfully"/);
  assert.match(action, /href: `\$\{myTimeHome\(formData\)\}#period-\$\{periodId\}`/);
});

test("reviewed-and-approved and Paid messages deep-link to the correct manager period", () => {
  const action = read("lib/staff-time/actions.ts");
  assert.match(action, /Your hours were reviewed and approved by Admin/);
  assert.match(action, /Your contractor payment was marked Paid/);
  const expected = 'notifyHref: (await isInternEngagement(engagement.userId)) ? `/intern/time#period-${periodId}` : `/manager/payments#period-${periodId}`,';
  assert.equal(action.split(expected).length - 1, 2, "both approval and Paid must choose the intern or manager record by engagement owner");
  for (const filename of ["MyTimeDesk", "MyTimePanel", "PaymentsDesk"]) {
    const view = read(`components/staff-time/${filename}.tsx`);
    assert.match(view, /id=\{`period-\$\{period\.id\}\`\}/);
    assert.match(view, /id=\{`period-\$\{data\.period\.id\}\`\}/);
  }
});

test("paid intern submission receipt and review alerts link to the authoritative period", () => {
  const action = read("lib/staff-time/paid-intern-actions.ts");
  const panel = read("components/staff-time/PaidInternPayrollPanel.tsx");
  const shared = read("lib/staff-time/actions.ts");
  assert.match(action, /submit_paid_intern_period/);
  assert.match(action, /p_actor_id: user.id/);
  assert.match(action, /data !== true/);
  assert.ok(action.indexOf('data !== true') < action.indexOf('await publishLiveSignals'));
  const review = read('lib/staff-time/intern-manager-actions.ts');
  assert.match(review, /staff_time_manager_review_period/);
  assert.ok(review.indexOf('data!==true') < review.indexOf('await publishStaffTimeEvent'));
  assert.ok(action.includes('recipientUserIds:[managerId]'));
  assert.ok(action.includes('notifyHref:"/manager/intern-hours"'));
  assert.ok(review.includes('notifyHref:"/admin/hr/people/payments?person="+encodeURIComponent(engagement.userId)+"#period-"+periodId'));
  assert.ok(action.includes('notifyHref:"/intern/time#period-"+period.id'));
  assert.ok(shared.includes('.eq("user_id",userId).maybeSingle()'));
  assert.ok(shared.includes('notifyHref: (await isInternEngagement(engagement.userId)) ? `/intern/time#period-${periodId}` : "/manager/my-time"'));
  assert.ok(panel.includes('p.id || "unsubmitted-"+p.start'));
  assert.match(panel, /<MyTimePanel data=\{data.dashboard\} initiatives=\{\[\]\} readOnly/);
  const view = read("components/staff-time/MyTimePanel.tsx");
  assert.match(view, /id=\{\x60period-\$\{period.id\}\x60\}/);
  assert.match(view, /!readOnly && \["draft","needs_correction"\]/);
});


test("paid staff and interns use one authoritative Admin payment desk", () => {
  const desk=read("app/admin/hr/people/payments/page.tsx");
  const tracking=read("lib/staff-time/team-tracking.ts");
  const view=read("components/staff-time/TeamHoursTracking.tsx");
  assert.match(desk,/listContractorPeriods\(person \|\| undefined\)/);
  assert.match(desk,/<TeamHoursTracking team=\{team\} items=\{allItems\}/);
  assert.match(desk,/<AdminPaymentQueue/);
  assert.match(tracking,/loadPaidInternPayroll\(engagement.userId/);
  assert.match(tracking,/p.status==="draft"/);
  assert.doesNotMatch(tracking,/\.insert\(|\.update\(|\.upsert\(|\.rpc\(/);
  assert.match(view,/Awaiting the worker/);
  assert.match(view,/payment\?\.status==="paid"/);
});
