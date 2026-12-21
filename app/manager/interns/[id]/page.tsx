import { notFound } from "next/navigation";
import IndividualInternDashboard from "@/components/internship/IndividualInternDashboard";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { getAdminIdentity } from "@/lib/admin/access";
import {
  canGiveCeoReview,
  internshipActorKind,
} from "@/lib/internship/manager-access";
import { loadManagerDashboard } from "@/lib/internship/manager-data";
import { isInternRecordId } from "@/lib/internship/intern-dashboard";
import { listAssignmentIntegrations } from "@/lib/microsoft/assignment-integrations";
import { loadInternReferralSnapshot } from "@/lib/internship/intern-referrals-store";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value || "";
}

export default async function ManagerInternDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("manager");
  if (!access.ok) return access.ui;
  const { id } = await params;
  if (!isInternRecordId(id)) notFound();

  const actor = await getAdminIdentity();
  const kind = internshipActorKind({
    role: actor?.role,
    isSuperUser: actor?.isSuperUser,
  });
  const actorKind = kind === "supervisor" ? "supervisor" : "manager";
  const data = await loadManagerDashboard({
    actorUserId: access.actor.id,
    actorKind,
  });
  const intern = data.interns.find((item) => item.id === id);
  const card = data.cards.find((item) => item.id === id);
  if (!intern || !card) notFound();

  const query = searchParams ? await searchParams : {};
  const ok = first(query.ok);
  const error = first(query.error);
  const internReviews = data.reviews.filter((item) => item.internId === intern.id && item.targetType === "task");
  const integrations = await listAssignmentIntegrations(internReviews.map((item) => item.id));
  const referralSnapshot = await loadInternReferralSnapshot(intern);
  const assignmentFolders = Object.fromEntries(
    integrations
      .filter((item) => item.provider === "sharepoint" && item.externalUrl)
      .map((item) => [item.assignmentId, item.externalUrl]),
  );

  return (
    <IndividualInternDashboard
      intern={intern}
      card={card}
      reviews={data.reviews}
      questions={data.questions}
      canCeo={canGiveCeoReview(kind)}
      notice={ok ? { kind: "ok", message: ok } : error ? { kind: "error", message: error } : null}
      assignmentFolders={assignmentFolders}
      referralSnapshot={referralSnapshot}
    />
  );
}
