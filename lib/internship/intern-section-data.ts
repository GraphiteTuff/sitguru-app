import { internPortalFirstName } from "@/lib/internship/portal";
import { documentationInternWorkspace } from "@/lib/internship/documentation-fixture";
import { internDocumentationModeEnabled } from "@/lib/internship/documentation-mode";
import { summarizeInternshipHours } from "@/lib/internship/hours";
import {
  internViewIdFromParams,
  readInternSearchParams,
  resolveInternPortalView,
  type InternSearchParams,
} from "@/lib/internship/intern-portal-view";
import { getInternWorkspace } from "@/lib/internship/queries";
import type { InternshipWorkspaceData } from "@/lib/internship/types";
import type { HourSummary } from "@/lib/internship/hours";

export async function loadInternSectionWorkspace(
  searchParams?: InternSearchParams | Promise<InternSearchParams>,
): Promise<{
  workspace: InternshipWorkspaceData;
  hourSummary: HourSummary;
  firstName: string;
  preview: boolean;
  viewId: string;
} | null> {
  const documentation = internDocumentationModeEnabled();
  const params = await readInternSearchParams(searchParams);
  const viewId = internViewIdFromParams(params);
  const resolved = documentation ? null : await resolveInternPortalView(viewId);
  const workspace = documentation
    ? documentationInternWorkspace()
    : resolved?.intern
      ? await getInternWorkspace(resolved.intern.id)
      : null;
  if (!workspace) return null;

  const hourSummary = summarizeInternshipHours({
    requiredHours: workspace.intern.requiredHours,
    requirementStatus: workspace.intern.requirementStatus,
    plannedWeeklyHours: workspace.intern.plannedWeeklyHours,
    internshipWeeks: workspace.intern.internshipWeeks,
    startDate: workspace.intern.academicStartDate,
    entries: (workspace.timeLogs || []).map((row) => ({
      workedOn: row.workedOn,
      hours: row.hours,
      status: row.status,
      weekNumber: row.weekNumber,
    })),
    exceptions: workspace.scheduleExceptions,
    weekZeroReady: true,
    internshipStatus: workspace.intern.status,
  });

  const firstName = internPortalFirstName(workspace.intern);

  return {
    workspace,
    hourSummary,
    firstName,
    preview: Boolean(resolved?.preview),
    viewId: resolved?.preview ? resolved.viewId : "",
  };
}
