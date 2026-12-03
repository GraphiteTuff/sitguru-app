import { redirect } from "next/navigation";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";

export const dynamic = "force-dynamic";

export default async function AdminRegistrationIntelligencePage({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}) {
  const access=await requireGrowthWorkplace("admin");
  if(!access.ok)return access.ui;
  const params=searchParams?await searchParams:{};
  const period=Array.isArray(params.registrationPeriod)?params.registrationPeriod[0]:params.registrationPeriod;
  redirect("/admin/market-growth"+(period?"?registrationPeriod="+encodeURIComponent(period):""));
}
