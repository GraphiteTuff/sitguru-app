import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadRegistrationIntelligence } from "@/lib/growth-center-v2/load-registration-intelligence";
import RegistrationIntelligenceBoard from "@/components/growth-center-v2/RegistrationIntelligenceBoard";
import LiveSocialAutoRefresh from "@/components/portal/LiveSocialAutoRefresh";

export const dynamic = "force-dynamic";

export default async function AdminRegistrationIntelligencePage({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}) {
  const access=await requireGrowthWorkplace("admin");
  if(!access.ok)return access.ui;
  const params=searchParams?await searchParams:{};
  const period=Array.isArray(params.registrationPeriod)?params.registrationPeriod[0]:params.registrationPeriod;
  const snapshot=await loadRegistrationIntelligence(period||"week");
  return <div className="space-y-4 pb-28 lg:pb-8"><LiveSocialAutoRefresh intervalMs={90_000}/><RegistrationIntelligenceBoard snapshot={snapshot} basePath="/admin/growth/registration-intelligence"/></div>;
}
