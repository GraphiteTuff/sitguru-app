import Link from "next/link";
import { capstoneOutputs, expansionTargets, plannedPillars, readResearchFocus } from "@/lib/internship/growth-program-plan";
import type { InternshipIntern } from "@/lib/internship/types";

export default function GrowthProgramPlan({interns=[],mode}:{interns?:Pick<InternshipIntern,"id"|"fullName"|"academicSnapshot">[];mode:"admin"|"manager"|"intern"}){
  const staff=mode!=="intern";
  return <section className="space-y-4 rounded-3xl border border-sky-200 bg-white p-4 text-slate-950 sm:p-6">
    <header><h2 className="text-xl font-black">Internship &amp; Career Development Center</h2><p className="text-sm text-slate-700">Applied Business Development, Marketing &amp; Sustainable Growth · Understand why, test how, measure outcomes and share reviewed lessons.</p></header>
    <div className="grid gap-3 sm:grid-cols-3">
      {[[92,"Gurus","bg-sky-50 text-sky-950"],[50,"Pet Parents","bg-teal-50 text-teal-950"],[0,"Reported Guru contacts","bg-amber-50 text-amber-950"]].map(([n,l,c])=><div key={l} className={"rounded-2xl p-3 "+c}><p className="text-2xl font-black">{n}</p><p className="font-semibold">{l}</p></div>)}
    </div>
    <p className="text-xs text-slate-600">December 2026 founder-reported research baseline. Refresh with actual analytics, verify contact tracking and identify overlapping markets before testing. This is a historic snapshot.</p>
    <details open={staff}><summary className="cursor-pointer font-bold">2027–2028 cohort capacity plan</summary>
      <div className="mt-3 space-y-3">{expansionTargets.map(t=><div key={t.semester}><div className="flex justify-between gap-2 font-bold text-sm"><span>{t.semester}</span><span>{t.minimum===t.maximum?t.maximum:t.minimum+"–"+t.maximum} interns</span></div><div className="my-1 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-600" style={{width:t.maximum/50*100+"%"}}/></div><p className="text-xs text-slate-700">{t.objective}</p></div>)}</div>
      <p className="mt-2 text-xs">Recruitment targets, subject to academic agreements and supervisor capacity. Summer 2028 is undetermined.</p>
    </details>
    {staff && interns.length>0 && <div className="grid gap-2 sm:grid-cols-2">{interns.map(i=><article key={i.id} className="rounded-xl bg-sky-50 p-3"><p className="font-bold">{i.fullName}</p><p className="text-sm">{readResearchFocus(i.academicSnapshot)||"Research focus to be selected"}</p><p className="text-xs">Campus development and both academic pillars remain shared requirements.</p></article>)}</div>}
    <details><summary className="cursor-pointer font-bold">50/50 syllabus workload guide</summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{plannedPillars.map((p,i)=><div key={p.label} className={"rounded-2xl p-4 "+(i?"bg-teal-50 text-teal-950":"bg-violet-50 text-violet-950")}><h3 className="text-lg font-black">{p.label} · 50%</h3>{p.topics.map(([topic,percent])=><div key={topic} className="my-2 flex justify-between gap-2 text-sm"><span>{topic}</span><strong>{percent}%</strong></div>)}</div>)}</div>
      <p className="mt-2 text-xs">Percentages are planning guidance across total academic hours, counted once per activity. School-approved hours and dates govern.</p>
    </details>
    <details><summary className="cursor-pointer font-bold">Individual academic outcomes and weekly roundtable</summary><div className="mt-3 grid gap-2 sm:grid-cols-2">{capstoneOutputs.map(([title,desc])=><div key={title} className="rounded-xl border border-slate-200 p-3"><h3 className="font-bold">{title}</h3><p className="text-sm">{desc}</p></div>)}</div><p className="mt-3 text-sm">Weekly roundtable · Bring a question, a finding, the method and limitations, and a suggested next test. Use the check-in to document supervisor feedback and follow-up. Students are assessed on research and learning.</p></details>
    <nav className="flex flex-wrap gap-2">{(mode==="admin"?[["Review research","/admin/internship/playbook"],["Manage assignments","/admin/internship/assign"]]:mode==="manager"?[["Assign work","/manager/assignments"],["Weekly check-ins","/manager/check-ins"],["Campus growth","/manager/campus-growth"]]:[["My weekly research","/intern/final-project#growth-study"],["My assignments","/intern/assignments"],["Weekly check-ins","/intern/check-ins"]]).map(([label,url])=><Link key={url} href={url} className="rounded-xl bg-blue-50 px-4 py-3 text-sm font-bold !text-blue-900">{label}</Link>)}</nav>
  </section>
}
