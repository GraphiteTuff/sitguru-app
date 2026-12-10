import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadAiSearchReport } from "@/lib/ai-search/server";
import AiSearchDashboard from "@/components/ai-search/AiSearchDashboard";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}){
 const access=await requireGrowthWorkplace("admin");if(!access.ok)return access.ui;
 const params=await searchParams||{};const raw=Array.isArray(params.period)?params.period[0]:params.period;
 const report=await loadAiSearchReport(raw);
 return <AiSearchDashboard report={report} basePath="/admin/growth/ai-search-intelligence"/>;
}
