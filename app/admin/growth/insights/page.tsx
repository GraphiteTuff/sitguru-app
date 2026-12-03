import Link from "next/link";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { parseFiltersFromSearch } from "@/lib/growth-center-v2/date-range";
import { loadGrowthCenterSnapshot } from "@/lib/growth-center-v2/snapshot";
import GrowthCenterInsightsBoard from "@/components/growth-center-v2/GrowthCenterInsightsBoard";

export const dynamic = "force-dynamic";

export default async function AdminGrowthInsightsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("admin");
  if (!access.ok) return access.ui;
  const params = searchParams ? await searchParams : {};
  const filters = parseFiltersFromSearch(params);
  const snapshot = await loadGrowthCenterSnapshot({
    audience: "admin",
    filters,
  });
  const exportQuery = new URLSearchParams();
  exportQuery.set("preset", filters.preset);
  exportQuery.set("platform", filters.platform);
  exportQuery.set("audience", filters.audience);
  if (filters.campaignId) exportQuery.set("campaign", filters.campaignId);

  return (
    <div className="space-y-4"><Link href="/admin/growth/registration-intelligence" className="inline-flex min-h-12 items-center rounded-xl bg-[#17634B] px-4 text-sm font-bold !text-white">Open Growth Intelligence →</Link><GrowthCenterInsightsBoard
      snapshot={snapshot}
      userId={access.actor.id}
      exportHref={`/api/growth-center/v2/export?${exportQuery.toString()}`}
    /></div>
  );
}
