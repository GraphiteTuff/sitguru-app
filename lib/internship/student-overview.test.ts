import assert from "node:assert/strict";
import { test } from "node:test";
import { documentationInternWorkspace } from "./documentation-fixture";
import { summarizeInternshipHours } from "./hours";
import { buildStudentOverview, studentMilestoneStatus } from "./student-overview";

test("weekly chart uses the selected student's unique real hours, with schedule adjustments", () => {
  const data = documentationInternWorkspace();
  const row = { id: "approved", internId: data.intern.id, workedOn: "2027-01-12", hours: 3, activity: "Work", workItemType: "task", workItemId: "task", weekNumber: 1, notes: "", evidenceUrl: "", status: "ava_approved", submittedAt: null, managerReviewedAt: null };
  data.timeLogs = [row, { ...row }, { ...row, id: "submitted", hours: 2, status: "submitted" }, { ...row, id: "other", internId: "other" }, { ...row, id: "future", workedOn: "2027-02-01" }, { ...row, id: "invalid", hours: -1 }];
  data.scheduleExceptions = [{ weekNumber: 2, plannedHours: 6 }] as typeof data.scheduleExceptions;
  const summary = summarizeInternshipHours({ requiredHours: 100, plannedWeeklyHours: 8, startDate: "2027-01-11", today: new Date("2027-01-19T12:00:00Z") });
  const overview = buildStudentOverview(data, summary, "2027-01-19");
  assert.deepEqual(overview.weeks, [{ week: 1, logged: 5, approved: 3, target: 8 }, { week: 2, logged: 0, approved: 0, target: 6 }]);
});

test("milestones do not mix cohorts or schools, and assignment counts exclude drafts", () => {
  const data = documentationInternWorkspace();
  const [task] = data.tasks;
  const [milestone] = data.milestones;
  const dueOn = "2027-01-18";
  data.tasks = [
    { ...task, id: "todo", status: "todo", reviewStage: "", supervisorApproved: false },
    { ...task, id: "review", status: "submitted", reviewStage: "submitted_to_ava", supervisorApproved: false },
    { ...task, id: "done", status: "approved", reviewStage: "approved_complete", supervisorApproved: true },
    { ...task, id: "draft", status: "draft" },
  ];
  data.milestones = [
    { ...milestone, id: "ours", cohortId: data.intern.cohortId, universityId: data.intern.universityId, status: "planned", dueOn },
    { ...milestone, id: "completed", cohortId: data.intern.cohortId, universityId: null, status: "complete", dueOn },
    { ...milestone, id: "closed", cohortId: data.intern.cohortId, universityId: null, status: "cancelled", dueOn },
    { ...milestone, id: "other-school", cohortId: data.intern.cohortId, universityId: "other", status: "planned", dueOn },
    { ...milestone, id: "other-cohort", cohortId: "other", universityId: null, status: "planned", dueOn },
  ];
  const summary = summarizeInternshipHours({ today: new Date("2027-01-19T12:00:00Z") });
  const overview = buildStudentOverview(data, summary, "2027-01-19");
  assert.deepEqual(overview.counts, { actionable: 1, awaitingReview: 1, completed: 1 });
  assert.equal(overview.timeline.length, 2);
  assert.equal(overview.milestonesCompleted, 1);
  assert.deepEqual(overview.nextMilestones.map(x => [x.id, x.status]), [["ours", "past_due"]]);
  assert.equal(studentMilestoneStatus("blocked", dueOn, "2027-01-19"), "blocked");
  assert.equal(studentMilestoneStatus("active", "", "2027-01-19"), "in_progress");
  assert.equal(overview.weeks[0].target, null);
});
