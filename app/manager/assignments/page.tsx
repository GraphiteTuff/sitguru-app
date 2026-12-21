import InstructorCenter from "@/components/internship/InstructorCenter";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadManagerDeskBundle } from "@/lib/admin/growth/manager-desk-data";
import ManagerAssignmentsHome, {
  type ManagerAssignmentRow,
} from "@/components/manager/ManagerAssignmentsHome";
import { readAssignmentBrief } from "@/lib/internship/manager-assignment";
import { defaultFinalSectionForCategory } from "@/lib/internship/syllabus-alignment";
import { listCohortMilestones } from "@/lib/internship/queries";
import { listAssignmentIntegrations } from "@/lib/microsoft/assignment-integrations";
import { expectedInternAssignmentFolder } from "@/lib/microsoft/assignment-sharepoint";
import { routeAssignmentCategory } from "@/lib/admin/growth/work-routing";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isJasonManagerAssignmentTestIntern } from "@/lib/internship/manager-assignment-test-intern";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value || "";
}

function statusLabel(status: string) {
  if (status === "draft") return "Draft";
  if (status === "excused") return "Excused";
  if (status === "in_progress") return "In Progress";
  if (status === "submitted") return "Needs Review";
  if (status === "approved") return "Approved";
  if (status === "revision_requested") return "Changes requested";
  if (status === "todo") return "Not started";
  return status.replaceAll("_", " ");
}

function dueLabel(value: string) {
  if (!value) return "No date";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default async function ManagerAssignmentsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("manager");
  if (!access.ok) return access.ui;
  const desk = await loadManagerDeskBundle();
  if (!desk) {
    return (
      <div className="mx-auto max-w-lg rounded-[1.75rem] border border-rose-100 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-black text-slate-950">Assignments unavailable</h1>
      </div>
    );
  }

  const params = searchParams ? await searchParams : {};
  // Jason's former test intern record must not appear in Ava's live assignment
  // queue, counts, due dates, project selectors, or Microsoft 365 status columns.
  // This is a view exclusion, not a destructive database deletion.
  const teamIds = desk.cards.map((card) => card.id);
  const { data: teamPeople } = teamIds.length
    ? await supabaseAdmin
        .from("internship_interns")
        .select("id,full_name,preferred_name,email,work_email,academic_program,cohort_id,university_id")
        .in("id", teamIds)
    : { data: [] };
  const people = (teamPeople || []).filter((person) => !isJasonManagerAssignmentTestIntern(person));
  const ids = people.map((person) => String(person.id));
  const universityIds = [...new Set((people || []).map((row) => String(row.university_id || "")).filter(Boolean))];
  const { data: schools } = universityIds.length
    ? await supabaseAdmin.from("internship_universities").select("id,display_name,name").in("id", universityIds)
    : { data: [] };
  const schoolName = new Map(
    (schools || []).map((row) => [String(row.id), String(row.display_name || row.name || "")]),
  );
  const interns = (people || []).map((row) => ({
    id: String(row.id),
    name: String(row.preferred_name || row.full_name || "Intern"),
    school: schoolName.get(String(row.university_id || "")) || "",
    program: String(row.academic_program || ""),
    avatarUrl: desk.cards.find((card) => card.id === row.id)?.avatarUrl || "",
  }));
  const cohortIds = [...new Set((people || []).map((row) => String(row.cohort_id || "")).filter(Boolean))];
  const milestoneGroups = await Promise.all(cohortIds.map((id) => listCohortMilestones(id)));
  const { data: cohortProjects } = cohortIds.length
    ? await supabaseAdmin
        .from("internship_projects")
        .select("id,name,cohort_id")
        .in("cohort_id", cohortIds)
        .order("name")
    : { data: [] };
  const projects = (people || []).flatMap((intern) =>
    (cohortProjects || [])
      .filter((project) => String(project.cohort_id) === String(intern.cohort_id))
      .map((project) => ({ id: String(project.id), title: String(project.name), internId: String(intern.id) })),
  );
  const cohortMilestones = new Map(cohortIds.map((id, index) => [id, milestoneGroups[index] || []]));
  const milestones = (people || []).flatMap((person) =>
    (cohortMilestones.get(String(person.cohort_id || "")) || [])
      .filter((item) => !item.universityId || item.universityId === person.university_id)
      .map((item) => ({ id: item.id, title: item.title, internId: String(person.id) })),
  );

  const { data: tasks } = ids.length
    ? await supabaseAdmin
        .from("internship_tasks")
        .select("id,intern_id,project_id,final_section,title,due_on,status,metric_affected,business_objective,brief_payload")
        .in("intern_id", ids)
        .order("due_on", { ascending: true })
    : { data: [] };
  const names = new Map(interns.map((intern) => [intern.id, intern.name]));
  const fullNames = new Map((people || []).map((person) => [String(person.id), String(person.full_name || "")]));
  const rows: ManagerAssignmentRow[] = (tasks || []).map((row) => {
    const brief = readAssignmentBrief(row.brief_payload);
    const status = String(row.status || "todo");
    const dueOn = String(row.due_on || "");
    return {
      id: String(row.id),
      taskId: String(row.id),
      internId: String(row.intern_id),
      intern: names.get(String(row.intern_id)) || "Intern",
      avatarUrl: interns.find((intern) => intern.id === String(row.intern_id))?.avatarUrl || "",
      title: String(row.title || ""),
      category: brief.category || String(row.metric_affected || "Other"),
      primaryGrowthPillar: brief.primaryGrowthPillar,
      targetAudiences: brief.targetAudiences,
      learningObjective: brief.learningObjective,
      estimatedHours: brief.estimatedHours,
      expectedOutcomes: brief.expectedOutcomes,
      milestoneId: brief.milestoneId || "",
      projectId: String(row.project_id || brief.projectId || ""),
      finalSection: String(row.final_section || brief.finalSection || defaultFinalSectionForCategory(brief.category || String(row.metric_affected || "Other"))),
      dueOn,
      dueLabel: dueLabel(dueOn),
      priority: brief.priority || "Normal",
      description: brief.description || String(row.business_objective || ""),
      deliverables: brief.deliverables?.length ? brief.deliverables : [""],
      review: brief.review || "Manager Review Required",
      freedom: brief.freedom || "Guided",
      resources: brief.resources?.length ? brief.resources : [""],
      notes: brief.notes || "",
      clientRequestId: brief.clientRequestId || String(row.id),
      statusLabel: statusLabel(status),
    };
  });
  const integrations = await listAssignmentIntegrations(rows.map((row) => row.id));
  const links: Record<string, { planner: string; files: string; teams: string; plannerUrl: string; filesUrl: string; teamsUrl: string }> = {};
  for (const row of rows) {
    const mine = integrations.filter((item) => item.assignmentId === row.id);
    const pick = (provider: string) => mine.find((item) => item.provider === provider);
    const internFullName = fullNames.get(row.internId) || row.intern;
    const knownLola = internFullName.trim().toLowerCase() === "lola uhl";
    const filesUrl = pick("sharepoint")?.externalUrl ||
      (knownLola ? expectedInternAssignmentFolder(internFullName, row.title).url : "");
    const analyticsUrl = "https://teams.cloud.microsoft/l/channel/19%3A6a3c6f8904244ca8b62e4f3a8bbbe042%40thread.tacv2/Analytics%20and%20Results?groupId=e338678f-1008-4dd8-8705-0669b1e76ef8&tenantId=6942aff2-2055-4354-a6de-38bfc2d65548&allowXTenantAccess=False";
    const teamsUrl = pick("teams")?.externalUrl ||
      (routeAssignmentCategory(row.category).channelKey === "analytics-results" ? analyticsUrl : "");
    links[row.id] = {
      planner: pick("planner")?.status === "linked_manually" ? "Linked manually (unverified)" : pick("planner")?.status.replaceAll("_", " ") || "Not configured",
      files: pick("sharepoint")?.status === "connected" ? "Connected" : filesUrl ? "Folder found - sync pending" : "Not configured",
      teams: pick("teams")?.status === "connected" ? "Channel link" : teamsUrl ? "Channel found" : "Not configured",
      plannerUrl: pick("planner")?.externalUrl || "",
      filesUrl,
      teamsUrl,
    };
  }
  const ok = first(params.ok);
  const error = first(params.error);

  return (
    <div className="space-y-4"><InstructorCenter mode="manager" />
    <ManagerAssignmentsHome
      rows={rows}
      today={new Date().toLocaleDateString("sv-SE", { timeZone: "America/New_York" })}
      interns={interns}
      milestones={milestones}
      projects={projects}
      initialOpen={first(params.create) === "true"}
      initialInternId={first(params.intern)}
      initialMarket={first(params.create)==="true"&&/^[\p{L} .,-]{1,100}$/u.test(first(params.market))?first(params.market):undefined}
      links={links}
      notice={ok ? { kind: "ok", message: ok } : error ? { kind: "error", message: error } : null}
    /></div>
  );
}
