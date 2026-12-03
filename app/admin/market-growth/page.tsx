import Link from "next/link";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadMarketDensity } from "@/lib/admin/load-market-density";
import { loadRegistrationIntelligence } from "@/lib/growth-center-v2/load-registration-intelligence";
import { loadGrowthCharts } from "@/lib/growth-center-v2/load-growth-charts";
import { registrationWindow } from "@/lib/growth-center-v2/registration-intelligence";
import RegistrationIntelligenceBoard from "@/components/growth-center-v2/RegistrationIntelligenceBoard";
import MarketGrowthBoard from "@/components/admin/MarketGrowthBoard";
import LiveSocialAutoRefresh from "@/components/portal/LiveSocialAutoRefresh";

export const dynamic = "force-dynamic";
export default async function AdminMarketGrowthPage({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}){
  const access=await requireGrowthWorkplace("admin");
  if(!access.ok)return access.ui;
  const params=searchParams?await searchParams:{};
  const requested=Array.isArray(params.registrationPeriod)?params.registrationPeriod[0]:params.registrationPeriod;
  const selected=requested||"week";
  const now=new Date();
  const [snapshot,chartExtras,density]=await Promise.all([
    loadRegistrationIntelligence(selected,now),
    loadGrowthCharts(access.actor,registrationWindow(selected,now)),
    loadMarketDensity().catch(()=>null),
  ]);
  return <main className="min-h-screen bg-slate-50 px-2 py-4 sm:px-4 lg:px-6">
    <div className="mx-auto flex max-w-[1600px] flex-col gap-5">
      <LiveSocialAutoRefresh intervalMs={90_000}/>
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/admin" className="rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-bold text-emerald-900">Operations Dashboard</Link>
        <Link href="/admin/sales-marketing" className="rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-bold text-emerald-900">Sales &amp; Marketing</Link>
        <a href="#market-density" className="rounded-xl bg-[#17634B] px-4 py-3 text-sm font-bold !text-white">Market Density &amp; heat map</a>
      </div>
      <RegistrationIntelligenceBoard snapshot={snapshot} chartExtras={chartExtras} basePath="/admin/market-growth"/>
      <section id="market-density" className="scroll-mt-24 rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-3 text-2xl font-black text-slate-900">Market Density &amp; launch readiness</h2>
        <p className="mb-4 text-sm text-slate-600">Current recorded ZIP-level marketplace coverage. Confirm demand and service availability before spending on marketing.</p>
        {density?<MarketGrowthBoard markets={density.markets} summary={density.summary}/>:<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Market Density is temporarily unavailable. Registration Intelligence remains available above.</p>}
      </section>
    </div>
  </main>;
}
