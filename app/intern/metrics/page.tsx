import Link from "next/link";
import { redirect } from "next/navigation";
import { legacyInternMetricsHref } from "@/lib/internship/intern-metrics-query";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { parseFiltersFromSearch } from "@/lib/growth-center-v2/date-range";
import { loadGrowthCenterSnapshot } from "@/lib/growth-center-v2/snapshot";
import GrowthCenterInsightsBoard from "@/components/growth-center-v2/GrowthCenterInsightsBoard";
import { loadViewedIntern, withInternView } from "@/lib/internship/intern-portal-view";

export const dynamic = "force-dynamic";

export default async function InternMetricsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const params = searchParams ? await searchParams : {};
  const legacyHref = legacyInternMetricsHref(params);
  if (legacyHref) redirect(legacyHref);
  const viewed = await loadViewedIntern(params);
  const internUserId = viewed.preview ? viewed.intern?.userId || access.actor.id : access.actor.id;
  const viewId = viewed.preview ? viewed.viewId : "";
  const filters = parseFiltersFromSearch(params);
  const snapshot = await loadGrowthCenterSnapshot({
    audience: "intern",
    filters,
    internUserId,
  });
  const exportQuery = new URLSearchParams();
  exportQuery.set("preset", filters.preset);
  exportQuery.set("platform", filters.platform);
  exportQuery.set("audience", filters.audience);

  return (
    <div className="space-y-4">
      <nav aria-label="Intern social reporting" className="flex flex-wrap gap-2 rounded-2xl border border-[#D1EADD] bg-[#F0FDF4] p-4">
        <span aria-current="page" className="inline-flex min-h-11 items-center rounded-xl bg-[#0F2744] px-4 text-sm font-black text-white">My Metrics &amp; Insights</span>
        <Link href={withInternView("/intern/social-intelligence", viewId)} className="inline-flex min-h-11 items-center rounded-xl bg-[#2563EB] px-4 text-sm font-black text-white">My Social Intelligence · Content Performance &amp; Leaderboards</Link>
        <Link href={withInternView("/intern/community-studio/guru-match", viewId)} className="inline-flex min-h-11 items-center rounded-xl border border-[#D1EADD] bg-white px-4 text-sm font-black text-[#0D5C3A]">Guru Match &amp; Share</Link>
        <Link href={withInternView("/intern/community-studio/event-match", viewId)} className="inline-flex min-h-11 items-center rounded-xl border border-[#D1EADD] bg-white px-4 text-sm font-black text-[#0D5C3A]">Event Match &amp; Share</Link>
        <Link href={withInternView("/intern/content", viewId)} className="inline-flex min-h-11 items-center rounded-xl border border-[#DBEAFE] bg-white px-4 text-sm font-black text-[#0F2744]">Create Content</Link>
      </nav>
      <GrowthCenterInsightsBoard
      snapshot={snapshot}
      userId={internUserId}
      exportHref={`/api/growth-center/v2/export?${exportQuery.toString()}`}
      />
    </div>
  );
}
