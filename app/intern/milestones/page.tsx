import SyllabusGrowthOverview from "@/components/internship/SyllabusGrowthOverview";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadInternSectionWorkspace } from "@/lib/internship/intern-section-data";
import { InternMilestonesPageView } from "@/components/internship/InternSectionPages";

export const dynamic = "force-dynamic";

export default async function InternMilestonesPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const data = await loadInternSectionWorkspace(searchParams);
  if (!data) {
    return (
      <div className="mx-auto max-w-lg rounded-[1.75rem] border border-rose-100 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-black text-slate-950">Milestones unavailable</h1>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div id="syllabus" className="scroll-mt-24"><SyllabusGrowthOverview mode="intern" /></div>
      <InternMilestonesPageView workspace={data.workspace} hourSummary={data.hourSummary} viewId={data.viewId} />
    </div>
  );
}
