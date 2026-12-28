import Link from "next/link";
import {
  ArrowRight, BookOpen, CalendarDays, ChevronRight, ClipboardCheck, ClipboardList, FileCheck2, CheckCircle2,
  Clock3, Flag, FolderOpen, GraduationCap, MessageCircle, PawPrint, Trophy, Users, Megaphone,
} from "lucide-react";
import InternAvatar from "@/components/internship/InternAvatar";
import InternProgressCharts from "@/components/internship/InternProgressCharts";
import { buildLearningDashboard } from "@/lib/internship/learning-dashboard";
import { buildStudentOverview } from "@/lib/internship/student-overview";
import { formatHours, type HourSummary } from "@/lib/internship/hours";
import { INTERN_ROUTES } from "@/lib/internship/intern-routes";
import { taskStatusLabel } from "@/lib/internship/labels";
import type { InternshipWorkspaceData } from "@/lib/internship/types";
import { INTERN_CRM_HERO, INTERN_CRM_METRIC } from "@/lib/internship/intern-crm-theme";
import { staffMessageHref } from "@/lib/internship/intern-dashboard";
import { withInternView } from "@/lib/internship/intern-view-links";
import { internPortalFirstName } from "@/lib/internship/portal";

const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const prettyDate = (date: string | null | undefined) => date && !Number.isNaN(Date.parse(date)) ? dateFormatter.format(new Date(date)) : "Not scheduled";
const linkClass = "inline-flex min-h-10 items-center gap-1 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function InternPortalHome({
  data, hourSummary, weeklyDone, preview = false, viewId = "",
}: {
  data: InternshipWorkspaceData;
  hourSummary: HourSummary;
  firstName: string;
  weeklyDone: boolean;
  preview?: boolean;
  viewId?: string;
}) {
  const href = (path: string) => withInternView(path, viewId);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const { active, actionable, awaitingReview, overdue, priorities, completedCount, pillars, unclassified, upcoming } = buildLearningDashboard(data, today);
  const overview = buildStudentOverview(data, hourSummary, today);
  const feedback = data.comments.filter(comment => comment.authorRole === "supervisor" && comment.internId === data.intern.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const targetHours = hourSummary.pendingRequirement ? null : hourSummary.requiredHours;
  const messageHref = href(staffMessageHref("intern", data.intern.managerUserId));
  const firstName = internPortalFirstName(data.intern);
  const semester = data.intern.semester || data.cohort?.name || "Internship";
  const managerName = data.intern.dayToDayManagerName?.trim() || data.intern.managerName?.trim();
  const manager = managerName ? internPortalFirstName({ fullName: managerName }) : "your manager";
  const milestones = [
    { label: "First assignment", done: completedCount > 0, icon: Trophy, tone: "bg-amber-100 text-amber-900" },
    { label: "Community work", done: pillars.some(p => p.id === "community" && p.completed > 0), icon: Users, tone: "bg-teal-100 text-teal-900" },
    { label: "Social media work", done: pillars.some(p => p.id === "social" && p.completed > 0), icon: Megaphone, tone: "bg-violet-100 text-violet-900" },
  ];
  return (
    <div className="space-y-3">
      <section className="rounded-3xl border border-indigo-100 shadow-sm" style={{ background: INTERN_CRM_HERO }}>
        <div className="grid items-center gap-3 p-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] sm:p-5">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <InternAvatar name={firstName} email={data.intern.email} src={data.intern.avatarUrl} size="md" />
              <div className="min-w-0">
                {preview ? <p className="text-xs font-bold text-indigo-900">Student preview · staff account</p> : null}
                <h1 className="break-words text-2xl font-black tracking-tight !text-slate-950 sm:text-3xl">{preview ? `Viewing ${firstName}’s dashboard` : `Hey, ${firstName}! 👋`}</h1>
                <p className="mt-1 text-sm font-semibold text-slate-700">{[semester, data.intern.internshipTitle || data.intern.academicProgram].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-700">{hourSummary.weekNumber === 0 ? "Get ready for your internship. Explore the syllabus and upcoming work." : "Your work and progress for the week ahead."}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={href(INTERN_ROUTES.assignments)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold !text-white hover:bg-emerald-800">Open assignments <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link href={messageHref} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2 text-sm font-bold text-slate-800">Message {manager} <MessageCircle size={16} aria-hidden="true" /></Link>
            </div>
          </div>
          <Link href={href(INTERN_ROUTES.hours)} className="flex items-center gap-4 rounded-2xl border border-indigo-100 bg-white/90 p-3 focus-visible:outline-2 focus-visible:outline-indigo-700" aria-label="View semester hours progress">
            <div role="img" aria-label={hourSummary.progressPercent == null ? "Academic hour requirement pending" : `${hourSummary.progressPercent}% of required hours approved`} className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full" style={{ background: hourSummary.progressPercent == null ? "#e2e8f0" : `conic-gradient(#4f46e5 ${hourSummary.progressPercent}%, #e0e7ff 0)` }}>
              <div className="flex h-[77%] w-[77%] items-center justify-center rounded-full bg-white text-xl font-black text-indigo-900">{hourSummary.progressPercent == null ? "—" : `${hourSummary.progressPercent}%`}</div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-black text-indigo-950">Semester progress</p>
              <p className="mt-1 text-xs font-bold text-indigo-800">{hourSummary.weekLabel}</p>
              <p className="mt-1 text-sm text-slate-700">{formatHours(hourSummary.approvedHours)} approved{targetHours != null ? ` / ${formatHours(targetHours)} required hours` : " hours · Requirement pending"}</p>
              <p className="text-xs text-slate-600">{hourSummary.remainingHours != null ? `${formatHours(hourSummary.remainingHours)}h remaining` : "School goal not confirmed"}</p>
            </div>
            <ChevronRight size={17} className="shrink-0 text-indigo-800" aria-hidden="true" />
          </Link>
        </div>
      </section>
      <section aria-label="Weekly snapshot" className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {[
          { label: "Needs attention", value: String(actionable.length), href: href(INTERN_ROUTES.assignments), gradient: INTERN_CRM_METRIC.assignments, icon: ClipboardList },
          { label: "Hours this week", value: `${formatHours(hourSummary.loggedThisWeek)}${hourSummary.weekNumber > 0 && hourSummary.plannedWeeklyHours != null ? ` / ${formatHours(hourSummary.plannedWeeklyHours)}` : ""}`, href: href(INTERN_ROUTES.hours), gradient: INTERN_CRM_METRIC.hours, icon: Clock3 },
          { label: "Awaiting review", value: String(awaitingReview.length), href: href(INTERN_ROUTES.assignments), gradient: INTERN_CRM_METRIC.reviews, icon: FileCheck2 },
          { label: "Past due", value: String(overdue.length), href: href(INTERN_ROUTES.assignments), gradient: INTERN_CRM_METRIC.messages, icon: CalendarDays },
        ].map(item => <Link key={item.label} href={item.href} className={`min-w-0 rounded-2xl bg-gradient-to-br p-3 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${item.gradient}`}><div className="flex items-center justify-between"><p className="break-words text-2xl font-black !text-white">{item.value}</p><item.icon size={21} className="shrink-0 !text-white" aria-hidden="true" /></div><p className="text-sm font-semibold !text-white">{item.label}</p></Link>)}
      </section>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="min-w-0 rounded-2xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/50 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-950">Your next priorities</h2>
            <Link href={href(INTERN_ROUTES.assignments)} className={`${linkClass} text-indigo-800`}>All assignments <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          {priorities.length ? <ul className="divide-y divide-indigo-100">{priorities.slice(0, 3).map(task => <li key={task.id}>
            <Link href={href(`/intern/assignments/${encodeURIComponent(task.id)}`)} className="flex min-h-12 items-center gap-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-700">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800"><ClipboardList size={18} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block break-words text-sm font-bold text-slate-900">{task.title}</span><span className="block text-xs text-slate-600">{task.dueOn ? `Due ${prettyDate(task.dueOn)} · ` : ""}{taskStatusLabel(task.status, task.reviewStage)}</span></span><ChevronRight size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
            </Link>
          </li>)}</ul> : <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">{active.length ? "Your work is awaiting review." : "You’re all caught up! New assignments will appear here."}</p>}
          {hourSummary.weekNumber > 0 ? <Link href={href(INTERN_ROUTES.checkIns)} className="mt-2 flex min-h-11 items-center gap-2 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-bold text-slate-800"><ClipboardCheck size={18} className={weeklyDone ? "text-emerald-700" : "text-amber-700"} aria-hidden="true" />{weeklyDone ? "Weekly check-in submitted" : "Submit this week’s check-in"}<ArrowRight size={16} className="ml-auto" aria-hidden="true" /></Link> : null}
        </section>
        <section className="min-w-0 rounded-2xl border border-teal-100 bg-gradient-to-br from-white to-teal-50/60 p-4 shadow-sm">
          <h2 className="text-lg font-black text-slate-950">Quick access</h2>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              { label: "Log hours", href: href(INTERN_ROUTES.hours), icon: Clock3, tone: "bg-emerald-100 text-emerald-900" },
              { label: "Calendar", href: href(INTERN_ROUTES.calendar), icon: CalendarDays, tone: "bg-sky-100 text-sky-900" },
              { label: "Messages", href: messageHref, icon: MessageCircle, tone: "bg-pink-100 text-pink-900" },
              { label: "Grades", href: href("/intern/grades"), icon: GraduationCap, tone: "bg-violet-100 text-violet-900" },
              { label: "My files", href: href("/intern/files"), icon: FolderOpen, tone: "bg-indigo-100 text-indigo-900" },
              { label: "Learning Center", href: href("/intern/learning"), icon: BookOpen, tone: "bg-orange-100 text-orange-900" },
            ].map(item => <Link key={item.label} href={item.href} className={`flex min-h-[4rem] flex-col items-center justify-center gap-1 rounded-xl p-2 text-center text-xs font-bold focus-visible:outline-2 focus-visible:outline-indigo-700 sm:text-sm ${item.tone}`}><item.icon size={21} aria-hidden="true" />{item.label}</Link>)}
          </div>
        </section>
      </div>
      <InternProgressCharts weeks={overview.weeks} counts={overview.counts} hoursHref={href(INTERN_ROUTES.hours)} assignmentsHref={href(INTERN_ROUTES.assignments)} />
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-orange-100 bg-gradient-to-br from-white to-orange-50/60 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-lg font-black text-slate-950"><CalendarDays size={19} className="text-orange-700" aria-hidden="true" /> Coming up</h2><Link href={href(INTERN_ROUTES.calendar)} className={`${linkClass} text-orange-800`}>Calendar <ArrowRight size={15} aria-hidden="true" /></Link></div>
          {upcoming.length ? <ul className="divide-y divide-orange-100">{upcoming.slice(0, 3).map(event => <li key={`${event.type}-${event.id}`} className="flex items-center gap-3 py-2"><time dateTime={event.date} className="w-14 shrink-0 rounded-lg bg-orange-100 px-1 py-2 text-center text-xs font-black text-orange-900">{prettyDate(event.date)}</time><Link href={href(event.href)} className="min-w-0 flex-1 break-words text-sm font-bold text-slate-800 hover:underline">{event.title}<span className="block text-xs font-medium text-slate-600">{event.type}</span></Link></li>)}</ul> : <p className="mt-2 text-sm text-slate-600">No upcoming deadlines.</p>}
        </section>
        <section className="min-w-0 rounded-2xl border border-pink-100 bg-gradient-to-br from-white to-pink-50/70 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-black text-slate-950">Recent feedback</h2><Link href={messageHref} className={`${linkClass} text-pink-800`}>Message manager <ArrowRight size={15} aria-hidden="true" /></Link></div>
          {feedback.length ? <><p className="mt-2 line-clamp-3 break-words rounded-xl bg-white p-3 text-sm text-slate-700">{feedback[0].body}</p><Link href={href(feedback[0].itemType === "task" ? `/intern/assignments/${encodeURIComponent(feedback[0].itemId)}` : INTERN_ROUTES.content)} className={`${linkClass} mt-1 text-pink-800`}>Open feedback <ArrowRight size={15} aria-hidden="true" /></Link></> : <p className="mt-2 text-sm text-slate-600">Your supervisor’s comments will appear here.</p>}
        </section>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-violet-100 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-lg font-black text-slate-950"><Flag size={19} className="text-violet-700" aria-hidden="true" /> Semester timeline</h2><Link href={href(INTERN_ROUTES.milestones)} className={`${linkClass} text-violet-800`}>All milestones <ArrowRight size={15} aria-hidden="true" /></Link></div>
          <p className="text-sm text-slate-600">{overview.milestonesCompleted} of {overview.timeline.length} recorded milestones complete</p>
          {overview.timeline.length ? <progress className="mt-2 h-2 w-full accent-violet-700" aria-label="Milestones completed" value={overview.milestonesCompleted} max={overview.timeline.length} /> : null}
          <ol className="mt-2 space-y-1 border-l-2 border-violet-200 pl-3">
            {overview.nextMilestones.map(item => <li key={item.id} className="relative py-1"><span className="absolute -left-[19px] top-2 h-3 w-3 rounded-full bg-violet-600 ring-2 ring-white" aria-hidden="true" /><p className="break-words text-sm font-semibold text-slate-900">{item.title}</p><p className={`text-xs ${item.status === "past_due" || item.status === "blocked" ? "font-bold text-rose-800" : "text-slate-600"}`}>{prettyDate(item.dueOn)} · {item.status.replaceAll("_", " ")}</p></li>)}
          </ol>
          {!overview.nextMilestones.length ? <p className="mt-2 text-sm text-slate-600">{overview.timeline.length ? "All milestones are complete." : "No milestones scheduled yet."}</p> : null}
        </section>
        <section className="min-w-0 rounded-2xl border border-teal-100 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-black text-slate-950">Growth & achievements</h2><Link href={href("/intern/final-project#growth-study")} className={`${linkClass} text-teal-800`}>Growth Playbook <ArrowRight size={15} aria-hidden="true" /></Link></div>
          <div className="grid grid-cols-3 gap-2">
            {milestones.map(item => <div key={item.label} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-center ${item.done ? item.tone : "bg-slate-100 text-slate-700"}`}><item.icon size={22} aria-hidden="true" /><p className="text-xs font-bold">{item.label}</p><p className="text-xs">{item.done ? <span className="flex items-center gap-1"><CheckCircle2 size={12} /> Earned</span> : "Not yet earned"}</p></div>)}
          </div>
          {pillars.map(pillar => <div key={pillar.id} className="mt-3"><div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-slate-800"><span>{pillar.label} · {pillar.weight}% plan</span><span>{pillar.completed}/{pillar.assigned} approved</span></div>{pillar.assigned ? <progress className={`mt-1 h-2 w-full ${pillar.id === "community" ? "accent-teal-700" : "accent-orange-600"}`} value={pillar.completed} max={pillar.assigned} aria-label={`${pillar.label} completed assignments`} /> : <p className="text-xs text-slate-600">No classified assignments yet</p>}</div>)}
          {unclassified > 0 ? <p className="mt-1 text-xs text-slate-600">{unclassified} unclassified assignment{unclassified === 1 ? "" : "s"}</p> : null}
        </section>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-1"><PawPrint size={18} className="text-emerald-800" aria-hidden="true" /><span className="flex-1 text-sm font-semibold text-emerald-900">Need help with your internship?</span><Link href={href("/intern/learning")} className={`${linkClass} text-emerald-900`}>Learning Center <ArrowRight size={15} aria-hidden="true" /></Link><Link href={href(INTERN_ROUTES.help)} className={`${linkClass} text-emerald-900`}>Success Center <ArrowRight size={15} aria-hidden="true" /></Link></div>
    </div>
  );
}
