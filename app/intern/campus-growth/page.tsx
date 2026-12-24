import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import InternCampusGrowthHome from "@/components/internship/InternCampusGrowthHome";
import { loadCampusGrowth } from "@/lib/internship/campus-growth-data";
import { loadViewedIntern } from "@/lib/internship/intern-portal-view";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value || "";
}

export default async function InternCampusGrowthPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const params = searchParams ? await searchParams : {};
  const error = first(params.error);
  const ok = first(params.ok);
  const viewed = await loadViewedIntern(params);
  const intern = viewed.intern;
  const data = await loadCampusGrowth({
    actor: "intern",
    actorUserId: viewed.preview ? intern?.userId || access.actor.id : access.actor.id,
    actorInternId: intern?.id,
  });
  return (
    <InternCampusGrowthHome
      card={data.cards[0] || null}
      opportunities={data.opportunities}
      leads={data.leads}
      links={data.links}
      missions={data.missions}
      results={data.results}
      sourceHealth={data.sourceHealth}
      sourceIssues={data.sourceIssues}
      notice={error || ok}
      error={Boolean(error)}
    />
  );
}
