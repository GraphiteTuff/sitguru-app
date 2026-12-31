import CorporateIdentity from "@/components/sitguru/CorporateIdentity";
import Link from "next/link";
import { BookOpen, GraduationCap, ClipboardList, FileCheck2, CalendarDays, MessageCircle, Megaphone, FolderOpen, Clock3, ClipboardCheck, Wrench, HelpCircle, Flag, ArrowRight } from "lucide-react";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadInternSectionWorkspace } from "@/lib/internship/intern-section-data";
import { withInternView } from "@/lib/internship/intern-view-links";
import InternWorkSystemsCard from "@/components/internship/InternWorkSystemsCard";
import AskAvaForm from "@/components/internship/AskAvaForm";
import { INTERN_ROUTES } from "@/lib/internship/intern-routes";

export const dynamic = "force-dynamic";

const links = [
  ["Syllabus", "/intern/milestones#syllabus", BookOpen, "bg-violet-100 text-violet-950"],
  ["Learning modules", INTERN_ROUTES.training, GraduationCap, "bg-indigo-100 text-indigo-950"],
  ["Assignments", INTERN_ROUTES.assignments, ClipboardList, "bg-blue-100 text-blue-950"],
  ["Grades", "/intern/grades", FileCheck2, "bg-purple-100 text-purple-950"],
  ["Calendar", INTERN_ROUTES.calendar, CalendarDays, "bg-sky-100 text-sky-950"],
  ["Messages", INTERN_ROUTES.messages, MessageCircle, "bg-pink-100 text-pink-950"],
  ["Announcements", "/intern/announcements", Megaphone, "bg-orange-100 text-orange-950"],
  ["Files & saved work", "/intern/files", FolderOpen, "bg-teal-100 text-teal-950"],
  ["My hours", INTERN_ROUTES.hours, Clock3, "bg-emerald-100 text-emerald-950"],
  ["Weekly check-ins", INTERN_ROUTES.checkIns, ClipboardCheck, "bg-cyan-100 text-cyan-950"],
  ["Intern toolkit", INTERN_ROUTES.toolkit, Wrench, "bg-amber-100 text-amber-950"],
  ["Resources", INTERN_ROUTES.resources, BookOpen, "bg-lime-100 text-lime-950"],
  ["Growth Playbook", "/intern/final-project#growth-study", Flag, "bg-orange-100 text-orange-950"],
  ["Success Center", INTERN_ROUTES.help, HelpCircle, "bg-rose-100 text-rose-950"],
] as const;

export default async function InternLearningPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const data = await loadInternSectionWorkspace(searchParams);
  if (!data) return <p className="rounded-2xl bg-white p-5">Learning Center requires a linked intern account.</p>;
  const href = (path: string) => withInternView(path, data.viewId);
  return (
    <main className="space-y-4">
      <header className="rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-100 via-white to-indigo-100 p-5">
        <h1 className="flex items-center gap-3 text-2xl font-black !text-slate-950"><BookOpen className="text-teal-800" /> Learning Center</h1>
        <p className="mt-2 text-sm font-semibold text-slate-700">Course materials, academic progress, work tools, and support in one place.</p>
      </header>
      <nav aria-label="Learning Center destinations" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(([label, path, Icon, tone]) => <Link key={path} href={href(path)} className={`flex min-h-16 items-center gap-3 rounded-2xl p-3 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${tone}`}><Icon size={21} className="shrink-0" aria-hidden="true" /><span className="flex-1">{label}</span><ArrowRight size={16} aria-hidden="true" /></Link>)}
      </nav>
      <CorporateIdentity audience="intern" />
      <InternWorkSystemsCard viewId={data.viewId} />
      {!data.preview ? <section className="rounded-2xl border border-pink-100 bg-white p-4"><h2 className="mb-3 text-lg font-black text-slate-950">Ask Ava</h2><AskAvaForm internId={data.workspace.intern.id} /></section> : null}
    </main>
  );
}
