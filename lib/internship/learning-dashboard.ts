import { isApprovedInternshipHourStatus } from "@/lib/internship/hours";
import { assignmentGrowthPillar, assignmentIsVisibleToIntern, isAssignmentDate, readAssignmentBrief } from "@/lib/internship/manager-assignment";
import type { InternshipTask, InternshipWorkspaceData } from "@/lib/internship/types";
import { GROWTH_PILLARS } from "@/lib/internship/university-syllabus";

const completed = new Set(["approved", "complete", "completed", "done"]);
const closed = new Set(["cancelled", "canceled", "not_accepted", "excused"]);
const finalReviewStages = new Set(["approved_complete", "ceo_approved"]);

export function assignmentComplete(task: InternshipTask) {
  if (task.reviewStage === "submitted_to_jason" || task.reviewStage === "ceo_review_required") {
    return false;
  }
  return completed.has(task.status) || task.supervisorApproved || finalReviewStages.has(task.reviewStage || "");
}

export function approvedHoursByAssignment(workspace: InternshipWorkspaceData) {
  const eligible = new Set(workspace.tasks.filter(
    (task) => task.internId === workspace.intern.id && assignmentIsVisibleToIntern(task.status),
  ).map((task) => task.id));
  const seen = new Set<string>();
  const hours = new Map<string, number>();
  for (const entry of workspace.timeLogs || []) {
    if (entry.internId !== workspace.intern.id || !entry.id || seen.has(entry.id) ||
      !isApprovedInternshipHourStatus(entry.status) || !Number.isFinite(entry.hours) || entry.hours <= 0 ||
      entry.workItemType !== "task" || !eligible.has(entry.workItemId)) continue;
    seen.add(entry.id);
    hours.set(entry.workItemId, (hours.get(entry.workItemId) || 0) + entry.hours);
  }
  return hours;
}

export function buildLearningDashboard(workspace: InternshipWorkspaceData, today: string) {
  const assignments = workspace.tasks.filter(
    (task) => task.internId === workspace.intern.id && assignmentIsVisibleToIntern(task.status),
  );
  const categorized = assignments.filter((task) => !closed.has(task.status));
  const active = categorized.filter((task) => !assignmentComplete(task));
  const awaitingReview = active.filter((task) =>
    ["submitted", "submitted_to_ava", "submitted_to_jason", "ceo_review_required", "ava_approved"].includes(task.reviewStage || task.status),
  );
  const awaitingIds = new Set(awaitingReview.map((task) => task.id));
  const actionable = active.filter((task) => !awaitingIds.has(task.id));
  const needsRevision = (task: InternshipTask) => task.status === "revision_requested" || task.reviewStage === "changes_requested";
  const overdue = actionable.filter((task) => task.dueOn && isAssignmentDate(task.dueOn) && task.dueOn < today);
  const priorities = [...actionable].sort((a, b) =>
    Number(needsRevision(b)) - Number(needsRevision(a)) ||
    (a.dueOn || "9999").localeCompare(b.dueOn || "9999") ||
    a.title.localeCompare(b.title)
  );
  const approvedHours = approvedHoursByAssignment(workspace);
  const pillars = GROWTH_PILLARS.map((pillar) => {
    const tasks = categorized.filter(
      (task) => assignmentGrowthPillar(readAssignmentBrief(task.briefPayload)) === pillar.id,
    );
    return {
      ...pillar,
      assigned: tasks.length,
      completed: tasks.filter(assignmentComplete).length,
      approvedHours: tasks.reduce((total, task) => total + (approvedHours.get(task.id) || 0), 0),
    };
  });
  const upcoming = [
    ...assignments
      .filter((task): task is InternshipTask & { dueOn: string } => Boolean(
        task.dueOn && isAssignmentDate(task.dueOn) && task.dueOn >= today &&
        !closed.has(task.status) && !assignmentComplete(task),
      ))
      .map((task) => ({ id: task.id, type: "Assignment", title: task.title, date: task.dueOn, href: `/intern/assignments/${encodeURIComponent(task.id)}` })),
    ...workspace.milestones
      .filter((milestone) => isAssignmentDate(milestone.dueOn) && milestone.dueOn >= today &&
        (!milestone.universityId || milestone.universityId === workspace.intern.universityId) &&
        (!milestone.cohortId || milestone.cohortId === workspace.intern.cohortId) &&
        !closed.has(milestone.status) && !completed.has(milestone.status))
      .map((milestone) => ({ id: milestone.id, type: "Milestone", title: milestone.title, date: milestone.dueOn, href: "/intern/milestones" })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title)).slice(0, 5);

  return {
    assignments,
    active,
    actionable,
    awaitingReview,
    overdue,
    priorities,
    completedCount: categorized.filter(assignmentComplete).length,
    pillars,
    unclassified: categorized.length - pillars.reduce((total, pillar) => total + pillar.assigned, 0),
    upcoming,
  };
}
