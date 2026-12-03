import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadRegistrationIntelligence } from "@/lib/growth-center-v2/load-registration-intelligence";
import { loadGrowthCharts } from "@/lib/growth-center-v2/load-growth-charts";
import { registrationWindow } from "@/lib/growth-center-v2/registration-intelligence";
import RegistrationIntelligenceBoard from "@/components/growth-center-v2/RegistrationIntelligenceBoard";
import LiveSocialAutoRefresh from "@/components/portal/LiveSocialAutoRefresh";
export const dynamic = "force-dynamic";
export default async function GrowthIntelligencePage({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}) {
  const access = await requireGrowthWorkplace("manager");
  if (!access.ok) return access.ui;
  const params = searchParams ? await searchParams : {};
  const period = Array.isArray(params.registrationPeriod) ? params.registrationPeriod[0] : params.registrationPeriod;
  const selected=period||"week";
  const now=new Date();
  const [snapshot,chartExtras]=await Promise.all([loadRegistrationIntelligence(selected,now),loadGrowthCharts(access.actor,registrationWindow(selected,now))]);
  return <div className="space-y-4 pb-28 lg:pb-8"><LiveSocialAutoRefresh intervalMs={90_000}/><RegistrationIntelligenceBoard snapshot={snapshot} chartExtras={chartExtras} basePath="/manager/growth-intelligence"/></div>;
}
