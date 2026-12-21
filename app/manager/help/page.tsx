import type { Metadata } from "next";
import Link from "next/link";
import { CircleHelp } from "lucide-react";
import DeskPageHero from "@/components/manager/DeskPageHero";
import ManagerHelpExplorer from "@/components/manager/ManagerHelpExplorer";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";

export const metadata:Metadata={
  title:"Manager Help Center | SitGuru",
  description:"Step-by-step guides, searchable FAQs and troubleshooting for SitGuru Growth Managers.",
};
export const dynamic="force-dynamic";

export default async function ManagerHelpPage({searchParams}:{
  searchParams?:Promise<Record<string,string|string[]|undefined>>;
}) {
  const access=await requireGrowthWorkplace("manager");
  if(!access.ok)return access.ui;
  const params=searchParams?await searchParams:{};
  const search=Array.isArray(params.q)?params.q[0]:params.q||"";
  return (
    <main className="mx-auto w-full max-w-7xl min-w-0 space-y-5 px-3 pb-28 sm:px-5 lg:px-6 lg:pb-8">
      <DeskPageHero
        icon={<CircleHelp size={22}/>}
        title="Manager Help Center"
        subtitle="Clear answers for managing interns, campaigns, approvals and SitGuru growth."
        quote="Learn. Support. Grow Together."
      />
      <Link
        href="/manager/intern-help"
        className="flex min-h-14 items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-black text-emerald-950"
      >
        Add or edit Intern Success Center answers
        <span aria-hidden="true">→</span>
      </Link>
      <ManagerHelpExplorer initialQuery={search.slice(0,200)}/>
    </main>
  );
}
