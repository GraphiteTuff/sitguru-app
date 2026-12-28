import Link from "next/link";
import { FolderOpen, GraduationCap, ArrowRight } from "lucide-react";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadInternSectionWorkspace } from "@/lib/internship/intern-section-data";
import { withInternView } from "@/lib/internship/intern-view-links";

export const dynamic = "force-dynamic";

export default async function InternPortfolioPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const data = await loadInternSectionWorkspace(searchParams);
  if (!data) return <p className="rounded-2xl bg-white p-5">My Portfolio requires a linked intern account.</p>;
  return (
    <section className="space-y-4">
      <header className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-100 via-white to-teal-50 p-5">
        <h1 className="text-2xl font-black !text-slate-950">My Portfolio</h1>
        <p className="mt-2 text-sm font-semibold text-slate-700">Find your saved work, research, and final internship project.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {([
          ["My files", "/intern/files", FolderOpen, "Saved assignment copies in Microsoft 365", "bg-teal-100 text-teal-950"],
          ["Final project", "/intern/final-project", GraduationCap, "Research, growth playbook, and academic deliverables", "bg-indigo-100 text-indigo-950"],
        ] as const).map(([label, path, TileIcon, detail, tone]) => {
          return <Link key={path} href={withInternView(path, data.viewId)} className={`flex min-h-24 items-center gap-3 rounded-2xl p-4 ${tone}`}><TileIcon size={26} aria-hidden="true" /><span className="flex-1"><strong className="block">{label}</strong><span className="text-sm">{detail}</span></span><ArrowRight size={18} aria-hidden="true" /></Link>;
        })}
      </div>
    </section>
  );
}
