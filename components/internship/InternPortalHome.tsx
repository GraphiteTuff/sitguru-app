import Link from "next/link";
import {
  ArrowRight, BarChart3, BookOpen, CalendarDays, ChevronRight, ClipboardCheck, ClipboardList, FileCheck2, CheckCircle2,
  Clock3, Flag, FolderOpen, GraduationCap, Handshake, Megaphone, MessageCircle, PawPrint, PenLine, Users,
} from "lucide-react";
import InternAvatar from "@/components/internship/InternAvatar";
import AskAvaForm from "@/components/internship/AskAvaForm";
import InternWorkSystemsCard from "@/components/internship/InternWorkSystemsCard";
import { buildLearningDashboard } from "@/lib/internship/learning-dashboard";
import { formatHours, type HourSummary } from "@/lib/internship/hours";
import { INTERN_ROUTES } from "@/lib/internship/intern-routes";
import { taskStatusLabel } from "@/lib/internship/labels";
import type { InternshipWorkspaceData } from "@/lib/internship/types";
import {
  INTERN_CRM_CARD,
  INTERN_CRM_HERO,
  INTERN_CRM_METRIC,
  INTERN_CRM_STRIPE,
} from "@/lib/internship/intern-crm-theme";
import { staffMessageHref } from "@/lib/internship/intern-dashboard";
import { expectedInternFolder, internStoredWorkHref, isMicrosoft365StorageUrl } from "@/lib/microsoft/intern-storage";
import { withInternView } from "@/lib/internship/intern-view-links";

const learningLinks = [
  { label: "Syllabus", href: "/intern/milestones#syllabus", icon: BookOpen },
  { label: "Learning Modules", href: INTERN_ROUTES.training, icon: GraduationCap },
  { label: "Assignments", href: INTERN_ROUTES.assignments, icon: ClipboardList },
  { label: "Grades", href: "/intern/grades", icon: FileCheck2 },
  { label: "Calendar", href: INTERN_ROUTES.calendar, icon: CalendarDays },
  { label: "Discussions & Messages", href: INTERN_ROUTES.messages, icon: MessageCircle },
  { label: "Announcements", href: "/intern/announcements", icon: Megaphone },
  { label: "My Files", href: "/intern/files", icon: FolderOpen },
  { label: "My Hours", href: INTERN_ROUTES.hours, icon: Clock3 },
  { label: "Weekly Check-Ins", href: INTERN_ROUTES.checkIns, icon: ClipboardCheck },
];

const growthLinks = [
  { label: "Weekly research & Growth Playbook", href: "/intern/final-project#growth-study", icon: BookOpen },
  { label: "Final Business Growth Project", href: "/intern/final-project", icon: Flag },
  { label: "Growth Results", href: INTERN_ROUTES.results, icon: BarChart3 },
  { label: "Community Studio", href: INTERN_ROUTES.communityStudio, icon: Users },
  { label: "Campus Growth", href: INTERN_ROUTES.campusGrowth, icon: GraduationCap },
  { label: "My Referral QR", href: INTERN_ROUTES.referrals, icon: Handshake },
  { label: "Content Studio", href: INTERN_ROUTES.content, icon: PenLine },
  { label: "Referral & Partner Results", href: "/intern/growth/referrals", icon: Handshake },
];

const card = INTERN_CRM_CARD;
const row = "flex min-h-12 min-w-0 items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-[#183b31] hover:border-emerald-700 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700";
const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default function InternPortalHome({
  data,
  hourSummary,
  firstName,
  weeklyDone,
  preview = false,
  viewId = "",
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
  const feedback = data.comments.filter((comment) => comment.authorRole === "supervisor" && comment.internId === data.intern.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const targetHours = hourSummary.pendingRequirement ? null : hourSummary.requiredHours;
  const messageHref = href(staffMessageHref("intern", data.intern.managerUserId));
  const semester = data.intern.semester || data.cohort?.name || "Internship";
  const manager = data.intern.dayToDayManagerName || data.intern.managerName || "your manager";
  const internFolder = expectedInternFolder(data.intern.fullName);
  const storedWork = data.tasks
    .filter((task) => isMicrosoft365StorageUrl(task.workUrl))
    .slice(0, 4);

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-3xl border border-indigo-100 shadow-sm" style={{ background: INTERN_CRM_HERO }}>
        <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <InternAvatar name={data.intern.fullName} email={data.intern.email} src={data.intern.avatarUrl} size="md" />
              <div className="min-w-0">
                <h1 className="break-words text-2xl font-black tracking-tight !text-slate-950 sm:text-3xl">Hey, {firstName}! 👋</h1>
                <p className="mt-1 text-sm font-semibold text-slate-700">{[semester, data.intern.internshipTitle || data.intern.academicProgram].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <p className="mt-3 text-sm font-medium text-slate-700">{hourSummary.weekNumber === 0 ? "Get ready for your internship. Explore the syllabus and check your upcoming work." : "Here’s your work, progress, and support for the week ahead."}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={href(INTERN_ROUTES.assignments)} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold !text-white hover:bg-emerald-800">Open assignments <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link href={messageHref} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800">Message {manager} <MessageCircle size={17} aria-hidden="true" /></Link>
            </div>
          </div>
          <section aria-label="Academic progress" className="rounded-2xl border border-indigo-100 bg-white/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-black text-indigo-950">Your semester progress</h2>
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-900">{hourSummary.weekLabel}</span>
            </div>
            <p className="mt-2 text-3xl font-black text-indigo-900">{hourSummary.progressPercent == null ? "—" : `${hourSummary.progressPercent}%`}</p>
            <p className="mt-1 text-sm font-medium text-slate-700">{formatHours(hourSummary.approvedHours)} approved hours{targetHours != null ? ` of ${formatHours(targetHours)} required` : " · Requirement pending"}</p>
            {hourSummary.progressPercent != null ? <progress aria-label="Approved academic hours completed" className="mt-3 h-3 w-full accent-indigo-700" max="100" value={hourSummary.progressPercent} /> : null}
            <p className="mt-2 text-sm text-slate-700">{hourSummary.remainingHours != null ? `${formatHours(hourSummary.remainingHours)} hours remaining` : "Your school hour target will appear when confirmed."}</p>
          </section>
        </div>
      </section>
      <section aria-label="Weekly snapshot" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Needs your attention", value: String(actionable.length), href: href(INTERN_ROUTES.assignments), gradient: INTERN_CRM_METRIC.assignments, icon: ClipboardList },
          { label: "Hours logged this week", value: `${formatHours(hourSummary.loggedThisWeek)}${hourSummary.plannedWeeklyHours != null ? ` / ${formatHours(hourSummary.plannedWeeklyHours)}` : ""}`, href: href(INTERN_ROUTES.hours), gradient: INTERN_CRM_METRIC.hours, icon: Clock3 },
          { label: "Awaiting feedback", value: String(awaitingReview.length), href: href(INTERN_ROUTES.assignments), gradient: INTERN_CRM_METRIC.reviews, icon: FileCheck2 },
          { label: "Past due", value: String(overdue.length), href: href(INTERN_ROUTES.assignments), gradient: INTERN_CRM_METRIC.messages, icon: CalendarDays },
        ].map((item) => (
          <Link key={item.label} href={item.href} className={`min-w-0 rounded-2xl bg-gradient-to-br p-4 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${item.gradient}`}>
            <item.icon className="!text-white" size={20} aria-hidden="true" />
            <p className="mt-2 break-words text-2xl font-black !text-white">{item.value}</p>
            <p className="mt-1 text-sm font-semibold !text-white">{item.label}</p>
          </Link>
        ))}
      </section>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={`${card} ${INTERN_CRM_STRIPE.assignments}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-black text-slate-950">Your next priorities</h2>
            <Link href={href(INTERN_ROUTES.assignments)} className="text-sm font-bold text-indigo-800">All assignments</Link>
          </div>
          {priorities.length ? <ul className="mt-3 divide-y divide-slate-100">{priorities.slice(0, 4).map(task => (
            <li key={task.id}>
              <Link href={href(`/intern/assignments/${encodeURIComponent(task.id)}`)} className="flex min-h-14 items-center gap-3 py-3 focus-visible:outline-2 focus-visible:outline-indigo-700">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800"><ClipboardList size={18} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-bold text-slate-900">{task.title}</span>
                  <span className="block text-sm text-slate-600">{task.dueOn && !Number.isNaN(Date.parse(task.dueOn)) ? `Due ${dateFormatter.format(new Date(task.dueOn))} · ` : ""}{taskStatusLabel(task.status, task.reviewStage)}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
              </Link>
            </li>
          ))}</ul> : <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">{active.length ? "Your work is awaiting review. Check back for feedback." : "You’re all caught up! New assignments will appear here."}</p>}
          {hourSummary.weekNumber > 0 ? <Link href={href(INTERN_ROUTES.checkIns)} className="mt-3 flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-800">
            <ClipboardCheck size={19} className={weeklyDone ? "text-emerald-700" : "text-amber-700"} aria-hidden="true" />{weeklyDone ? "Weekly check-in submitted" : "Submit this week’s check-in"}<ArrowRight size={16} className="ml-auto" aria-hidden="true" />
          </Link> : null}
        </section>
        <section className={`${card} ${INTERN_CRM_STRIPE.hours}`}>
          <h2 className="text-xl font-black text-slate-950">Quick access</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              { label: "Log hours", href: href(INTERN_ROUTES.hours), icon: Clock3, tone: "bg-emerald-50 text-emerald-800" },
              { label: "Calendar", href: href(INTERN_ROUTES.calendar), icon: CalendarDays, tone: "bg-sky-50 text-sky-800" },
              { label: "Messages", href: messageHref, icon: MessageCircle, tone: "bg-pink-50 text-pink-800" },
              { label: "Grades", href: href("/intern/grades"), icon: GraduationCap, tone: "bg-violet-50 text-violet-800" },
              { label: "My files", href: href("/intern/files"), icon: FolderOpen, tone: "bg-indigo-50 text-indigo-800" },
              { label: "Get help", href: href(INTERN_ROUTES.help), icon: PawPrint, tone: "bg-orange-50 text-orange-800" },
            ].map(item => <Link key={item.label} href={item.href} className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl p-2 text-center text-sm font-bold focus-visible:outline-2 focus-visible:outline-indigo-700 ${item.tone}`}><item.icon size={22} aria-hidden="true" />{item.label}</Link>)}
          </div>
        </section>
      </div>
          <section className={`${card} ${INTERN_CRM_STRIPE.reviews}`} aria-labelledby="intern-deadlines-heading">
            <h2 id="intern-deadlines-heading" className="text-xl font-black text-[#183b31]">Upcoming deadlines</h2>
            {upcoming.length ? (
              <ul className="mt-3 divide-y divide-slate-100">
                {upcoming.map((event) => (
                  <li key={`${event.type}-${event.id}`} className="flex min-h-12 items-start gap-3 py-3 text-sm">
                    <time dateTime={event.date} className="w-14 shrink-0 font-bold text-emerald-900">
                      {dateFormatter.format(new Date(`${event.date}T00:00:00Z`))}
                    </time>
                    <div className="min-w-0">
                      <Link href={href(event.href)} className="break-words font-semibold text-[#10583f] underline-offset-4 hover:underline">{event.title}</Link>
                      <p className="text-slate-600">{event.type}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-slate-600">No upcoming assignment or milestone dates.</p>}
          </section>
      <section className={`${card} ${INTERN_CRM_STRIPE.feedback}`} aria-labelledby="intern-feedback-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="intern-feedback-heading" className="text-xl font-black text-[#183b31]">Recent feedback</h2>
          <Link href={messageHref} className="text-sm font-bold text-indigo-800">Message your manager</Link>
        </div>
        {feedback.length ? <ul className="mt-3 divide-y divide-slate-100">{feedback.map(comment => <li key={comment.id} className="break-words py-3 text-sm text-slate-700">{comment.body}</li>)}</ul> : <p className="mt-3 text-sm text-slate-600">Feedback will appear here when your supervisor reviews your work.</p>}
        {!preview ? <div className="mt-4"><AskAvaForm internId={data.intern.id} /></div> : null}
      </section>
      <section className={`${card} ${INTERN_CRM_STRIPE.growth}`}>
        <h2 className="text-xl font-black text-[#183b31]">My milestones</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {[
            { label: "First assignment approved", done: completedCount > 0 },
            { label: "Community work approved", done: pillars.some(p => p.id === "community" && p.completed > 0) },
            { label: "Social media work approved", done: pillars.some(p => p.id === "social" && p.completed > 0) },
          ].map(item => <div key={item.label} className={`flex min-h-14 items-center gap-2 rounded-xl p-3 text-sm font-semibold ${item.done ? "bg-emerald-50 text-emerald-900" : "bg-slate-50 text-slate-700"}`}><CheckCircle2 size={20} className="shrink-0" aria-hidden="true" /><span>{item.label}<span className="block text-xs font-normal">{item.done ? "Achieved" : "Not yet achieved"}</span></span></div>)}
        </div>
        <Link href={href("/intern/milestones")} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-indigo-800">View all milestones <ArrowRight size={16} aria-hidden="true" /></Link>
      </section>

      <section aria-labelledby="intern-pillar-heading" className={`${card} ${INTERN_CRM_STRIPE.growth}`}>
        <h2 id="intern-pillar-heading" className="text-xl font-black text-[#183b31]">Growth pillar progress</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {pillars.map((pillar) => (
            <article key={pillar.id} className={`min-w-0 rounded-xl border p-4 ${pillar.id === "community" ? "border-emerald-200 bg-emerald-50" : "border-orange-200 bg-orange-50"}`}>
              <h3 className="break-words text-base font-bold text-[#183b31]">{pillar.label}</h3>
              <p className="mt-1 text-sm text-slate-700">
                Planned workload · {pillar.weight}%
                {targetHours != null ? ` · ${formatHours(targetHours * pillar.weight / 100)} hours` : ""}
              </p>
              {pillar.approvedHours > 0 ? (
                <p className="mt-1 text-sm font-semibold text-slate-700">{formatHours(pillar.approvedHours)} approved hours linked to this pillar</p>
              ) : null}
              {pillar.assigned ? (
                <div className="mt-3">
                  <progress aria-label={`${pillar.label} assignments completed`} value={pillar.completed} max={pillar.assigned} className={`block h-2 w-full ${pillar.id === "community" ? "accent-emerald-700" : "accent-orange-700"}`} />
                  <p className="mt-2 text-sm font-semibold text-slate-800">{pillar.completed} of {pillar.assigned} assignments completed</p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-700">No assignments classified in this pillar yet.</p>
              )}
            </article>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-600">Pillar hours come from approved time entries linked to classified assignments.</p>
        {unclassified > 0 ? (
          <p className="mt-3 text-sm text-slate-600">{unclassified} {unclassified === 1 ? "assignment has" : "assignments have"} no clear pillar category yet.</p>
        ) : null}
      </section>

          <section className={`${card} ${INTERN_CRM_STRIPE.assignments}`} aria-labelledby="intern-learning-heading">
            <h2 id="intern-learning-heading" className="text-xl font-black text-[#183b31]">Learning workspace</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {learningLinks.map(({ label, href: itemHref, icon: Icon }) => (
                <li key={itemHref} className="min-w-0">
                  <Link href={href(itemHref)} className={row}>
                    <Icon size={18} className="shrink-0 text-[#10583f]" aria-hidden="true" />
                    <span className="min-w-0 flex-1 break-words">{label}</span>
                    <ChevronRight size={16} className="shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
      <section className={`${card} ${INTERN_CRM_STRIPE.growth}`} aria-labelledby="intern-growth-heading">
        <h2 id="intern-growth-heading" className="text-xl font-black text-[#183b31]">Growth workspace</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {growthLinks.map(({ label, href: itemHref, icon: Icon }) => (
            <li key={itemHref} className="min-w-0">
              <Link href={href(itemHref)} className={row}>
                <Icon size={18} className="shrink-0 text-[#10583f]" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{label}</span>
                <ChevronRight size={16} className="shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${card} ${INTERN_CRM_STRIPE.assignments}`} aria-labelledby="intern-storage-heading">
        <h2 id="intern-storage-heading" className="text-xl font-black text-[#183b31]">Work in SitGuru, saved to Microsoft 365</h2>
        <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
          Write, save, and submit assignments in SitGuru. SitGuru stores the files in your Microsoft 365 Intern Projects folder.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={href("/intern/files")} className="inline-flex min-h-11 items-center rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold !text-white">
            Open my files in SitGuru
          </Link>
          <a href={internFolder.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800">
            Saved Microsoft 365 folder
          </a>
        </div>
        {storedWork.length ? (
          <ul className="mt-3 space-y-2">
            {storedWork.map((task) => (
              <li key={task.id} className="flex flex-wrap items-center justify-between gap-2">
                <Link href={href(`/intern/assignments/${encodeURIComponent(task.id)}`)} className="inline-flex min-h-11 items-center text-sm font-bold text-[#10583f]">
                  {task.title}
                </Link>
                <a href={internStoredWorkHref({ internName: data.intern.fullName, title: task.title, workUrl: task.workUrl })} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-bold text-blue-800">
                  Saved copy
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-600">Saved assignment files will appear here after you save a draft in SitGuru.</p>
        )}
      </section>

      <InternWorkSystemsCard askAvaHref={href("/intern/messages")} viewId={viewId} />
    </div>
  );
}
