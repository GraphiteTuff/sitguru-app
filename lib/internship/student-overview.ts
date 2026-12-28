import { isApprovedInternshipHourStatus, weekNumberForEntry, type HourSummary } from "./hours";
import { buildLearningDashboard } from "./learning-dashboard";
import type { InternshipWorkspaceData } from "./types";

const completedMilestones = new Set(["done", "complete", "completed", "approved"]);
const closedMilestones = new Set(["cancelled", "canceled", "excused", "not_accepted"]);

export function studentMilestoneStatus(status: string, dueOn: string, today: string) {
  const normalized = String(status || "").toLowerCase();
  if (completedMilestones.has(normalized)) return "completed" as const;
  if (closedMilestones.has(normalized)) return "closed" as const;
  if (normalized === "blocked") return "blocked" as const;
  if (dueOn && /^\d{4}-\d{2}-\d{2}$/.test(dueOn) && dueOn < today) return "past_due" as const;
  if (["in_progress", "active"].includes(normalized)) return "in_progress" as const;
  return "scheduled" as const;
}

/** All figures are from the selected workspace, never from the signed-in reviewer. */
export function buildStudentOverview(workspace: InternshipWorkspaceData, hours: HourSummary, today: string) {
  const learning = buildLearningDashboard(workspace, today);
  const start = workspace.intern.academicStartDate || workspace.cohort?.startsOn || null;
  const week = new Map<number, { week: number; logged: number; approved: number; target: number | null }>();
  const ensureWeek = (number: number) => {
    if (!week.has(number)) {
      const exception = workspace.scheduleExceptions?.find(row => row.weekNumber === number);
      week.set(number, { week: number, logged: 0, approved: 0, target: number === 0 ? null : exception?.plannedHours ?? hours.plannedWeeklyHours });
    }
    return week.get(number)!;
  };
  const last = Math.max(0, Math.min(52, hours.weekNumber));
  if (last === 0) ensureWeek(0);
  else for (let number = 1; number <= last; number++) ensureWeek(number);
  const seen = new Set<string>();
  for (const entry of workspace.timeLogs || []) {
    if (entry.internId !== workspace.intern.id || !entry.id || seen.has(entry.id) || !Number.isFinite(entry.hours) || entry.hours <= 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(entry.workedOn) || entry.workedOn > today) continue;
    const number = entry.weekNumber ?? weekNumberForEntry(start, entry.workedOn);
    if (!Number.isInteger(number) || number < 0 || number > 52) continue;
    seen.add(entry.id);
    const row = ensureWeek(number);
    row.logged += entry.hours;
    if (isApprovedInternshipHourStatus(entry.status)) row.approved += entry.hours;
  }
  const weeks = [...week.values()].sort((a, b) => a.week - b.week).map(row => ({
    ...row, logged: Math.round(row.logged * 100) / 100, approved: Math.round(row.approved * 100) / 100,
  }));
  const timeline = (workspace.milestones || [])
    .filter(item => (!item.universityId || item.universityId === workspace.intern.universityId) &&
      (!item.cohortId || item.cohortId === workspace.intern.cohortId))
    .map(item => ({ id: item.id, title: item.title, dueOn: item.dueOn, status: studentMilestoneStatus(item.status, item.dueOn, today) }))
    .filter(item => item.status !== "closed")
    .sort((a, b) => (a.dueOn || "9999").localeCompare(b.dueOn || "9999") || a.title.localeCompare(b.title));
  return {
    weeks,
    counts: {
      actionable: learning.actionable.length,
      awaitingReview: learning.awaitingReview.length,
      completed: learning.completedCount,
    },
    timeline,
    milestonesCompleted: timeline.filter(item => item.status === "completed").length,
    nextMilestones: timeline.filter(item => item.status !== "completed").slice(0, 3),
  };
}

export type StudentOverview = ReturnType<typeof buildStudentOverview>;
