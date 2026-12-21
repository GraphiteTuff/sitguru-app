import Link from "next/link";
import {
  ClipboardList,
  Clock3,
  FolderOpen,
  MessageCircle,
  UserRound,
} from "lucide-react";
import PersonFace from "@/components/portal/PersonFace";
import { answerInternQuestion, reviewPortalSubmission } from "@/lib/internship/portal-actions";
import {
  INTERN_CRM_CARD,
  INTERN_CRM_HERO,
  INTERN_CRM_METRIC,
  INTERN_CRM_STRIPE,
} from "@/lib/internship/intern-crm-theme";
import {
  internDashboardReturnTo,
  managerAssignInternHref,
  staffMessageHref,
} from "@/lib/internship/intern-dashboard";
import type { ManagerInternCard, ManagerQuestion, ManagerReviewItem } from "@/lib/internship/manager-dashboard";
import type { InternshipIntern } from "@/lib/internship/types";
import {
  INTERN_REFERRAL_ROLE_LABELS,
  INTERN_REFERRAL_ROLES,
  type InternReferralSnapshot,
} from "@/lib/internship/intern-referrals";
import {
  expectedInternFolder,
  internStoredWorkHref,
  isMicrosoft365StorageUrl,
} from "@/lib/microsoft/intern-storage";

const fieldClass =
  "mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base font-semibold text-slate-900";

export default function IndividualInternDashboard({
  intern,
  card,
  reviews,
  questions,
  canCeo,
  notice,
  assignmentFolders = {},
  referralSnapshot,
}: {
  intern: InternshipIntern;
  card: ManagerInternCard;
  reviews: ManagerReviewItem[];
  questions: ManagerQuestion[];
  canCeo: boolean;
  notice?: { kind: "ok" | "error"; message: string } | null;
  assignmentFolders?: Record<string, string>;
  referralSnapshot?: InternReferralSnapshot | null;
}) {
  const returnTo = internDashboardReturnTo(intern.id);
  const name = intern.preferredName || intern.fullName;
  const internFolder = expectedInternFolder(intern.fullName);
  const pendingReviews = reviews.filter((item) => item.internId === intern.id);
  const openQuestions = questions.filter(
    (item) => item.internId === intern.id && item.status === "open",
  );
  const hoursValue = card.summary.pendingRequirement
    ? "Pending"
    : `${card.summary.approvedHours} / ${card.summary.requiredHours ?? "—"}`;

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-5 pb-12">
      {notice ? (
        <p
          role="status"
          className={`rounded-2xl px-4 py-3 text-sm font-semibold ${
            notice.kind === "ok"
              ? "bg-emerald-50 text-emerald-900"
              : "bg-rose-50 text-rose-800"
          }`}
        >
          {notice.message}
        </p>
      ) : null}

      <section
        className="rounded-3xl border border-emerald-200 p-5 shadow-sm sm:p-8"
        style={{ background: INTERN_CRM_HERO }}
      >
        <p className="text-xs font-black uppercase tracking-widest !text-emerald-900">
          Individual intern dashboard
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <PersonFace name={name} src={intern.avatarUrl} size="lg" />
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-black !text-slate-950 sm:text-4xl">{name}</h1>
            <p className="mt-1 text-sm font-semibold !text-slate-700">
              {card.school || intern.academicProgram || "Internship"} · {card.weekLabel}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={managerAssignInternHref(intern.id)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold !text-white"
          >
            <ClipboardList size={16} /> Assign work
          </Link>
          <Link
            href={staffMessageHref("manager", intern.userId)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800"
          >
            <MessageCircle size={16} /> Message {name.split(" ")[0]}
          </Link>
          <Link
            href={`/intern?view=${encodeURIComponent(intern.id)}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800"
          >
            <UserRound size={16} /> Student view
          </Link>
          <a
            href={internFolder.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800"
          >
            <FolderOpen size={16} /> Microsoft 365 files
          </a>
          <Link
            href="/manager/team"
            className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800"
          >
            Back to team
          </Link>
        </div>
      </section>

      <section aria-label="Intern metrics" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Hours approved", value: hoursValue, icon: Clock3, gradient: INTERN_CRM_METRIC.hours },
          { label: "Awaiting review", value: String(card.awaitingReview), icon: ClipboardList, gradient: INTERN_CRM_METRIC.reviews },
          { label: "Open questions", value: String(openQuestions.length), icon: MessageCircle, gradient: INTERN_CRM_METRIC.messages },
          { label: "Pace", value: card.paceLabel, icon: UserRound, gradient: INTERN_CRM_METRIC.assignments },
        ].map(({ label, value, icon: Icon, gradient }) => (
          <div key={label} className={`min-w-0 overflow-hidden rounded-2xl bg-gradient-to-br p-4 shadow-sm ${gradient}`}>
            <Icon size={22} className="!text-white" aria-hidden />
            <p className="mt-3 break-words text-2xl font-black !text-white">{value}</p>
            <p className="mt-1 text-xs font-bold !text-white">{label}</p>
          </div>
        ))}
      </section>

      {referralSnapshot ? (
        <section className={`${INTERN_CRM_CARD} ${INTERN_CRM_STRIPE.growth}`}>
          <h2 className="text-lg font-black text-slate-950">Referral growth credit</h2>
          <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
            {name.split(" ")[0]} has a personal intern QR like Ambassadors. Recorded signups stay pending until SitGuru verifies them.
          </p>
          <p className="mt-3 text-sm font-bold text-slate-950">
            Code: {referralSnapshot.code || "Not created yet"} · Growth credit {referralSnapshot.totalCredit} · Pending {referralSnapshot.pendingCredit} · Verified {referralSnapshot.verifiedCredit}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-5">
            {INTERN_REFERRAL_ROLES.map((role) => (
              <div key={role} className="rounded-xl bg-slate-50 px-3 py-2">
                <p className="text-[10px] font-black uppercase tracking-[0.12em] text-emerald-800">{INTERN_REFERRAL_ROLE_LABELS[role]}</p>
                <p className="mt-1 font-black text-slate-950">{referralSnapshot.counts[role]}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className={`${INTERN_CRM_CARD} ${INTERN_CRM_STRIPE.assignments}`}>
        <h2 className="text-lg font-black text-slate-950">Work stored in Microsoft 365</h2>
        <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
          {name.split(" ")[0]} completes assignments in SitGuru. SitGuru stores the saved files in Microsoft 365 under Intern Projects / {internFolder.internFolder}.
        </p>
        <a
          href={internFolder.url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-blue-800"
        >
          Open {internFolder.internFolder} files
        </a>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className={`${INTERN_CRM_CARD} ${INTERN_CRM_STRIPE.hours}`}>
          <h2 className="text-lg font-black text-slate-950">Progress</h2>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {[
              ["Required", card.requiredLabel],
              ["Submitted", card.submittedLabel],
              ["Approved", card.approvedLabel],
              ["Remaining", card.remainingLabel],
              ["Phase", card.phase],
              ["Milestone", card.milestone],
              ["Next deadline", card.nextDeadline],
              ["Last submission", card.lastSubmission],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 px-3 py-2">
                <dt className="text-[10px] font-black uppercase tracking-[0.12em] text-emerald-800">{label}</dt>
                <dd className="mt-1 font-bold text-slate-950">{value}</dd>
              </div>
            ))}
          </dl>
        </article>

        <article className={`${INTERN_CRM_CARD} ${INTERN_CRM_STRIPE.assignments}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-950">Give feedback</h2>
            <Link href="/manager/assignments" className="inline-flex min-h-11 items-center text-sm font-bold text-blue-800">
              All assignments
            </Link>
          </div>
          <div className="mt-3 space-y-3">
            {pendingReviews.map((item) => {
              const locked = item.ceo && !canCeo;
              return (
                <article key={item.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="font-black text-slate-950">{item.title}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-600">
                    {item.statusLabel} · {item.targetType} · {item.weekLabel}
                  </p>
                  {item.targetType === "task" || item.evidence ? (
                    <a
                      href={internStoredWorkHref({
                        internName: intern.fullName,
                        title: item.title,
                        workUrl: item.evidence,
                        folderUrl: assignmentFolders[item.id],
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex min-h-11 items-center text-sm font-bold text-blue-800"
                    >
                      {isMicrosoft365StorageUrl(item.evidence) || item.targetType === "task"
                        ? "Open stored work in Microsoft 365"
                        : "Open evidence"}
                    </a>
                  ) : null}
                  {locked ? (
                    <p className="mt-2 text-sm font-semibold text-amber-800">Needs CEO review. Jason takes this one.</p>
                  ) : (
                    <form action={reviewPortalSubmission} className="mt-3 space-y-2">
                      <input type="hidden" name="internId" value={intern.id} />
                      <input type="hidden" name="targetType" value={item.targetType} />
                      <input type="hidden" name="targetId" value={item.id} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <textarea name="comment" rows={3} placeholder="Feedback for the intern" className={fieldClass} />
                      <div className="flex flex-wrap gap-2">
                        <button
                          name="reviewAction"
                          value={item.ceo ? "ceo_approve" : "approve"}
                          className="min-h-11 rounded-xl bg-emerald-700 px-4 text-sm font-bold !text-white"
                        >
                          {item.ceo ? "CEO approve" : "Approve"}
                        </button>
                        <button
                          name="reviewAction"
                          value={item.ceo ? "ceo_request_changes" : "request_changes"}
                          className="min-h-11 rounded-xl border border-amber-300 bg-amber-50 px-4 text-sm font-bold text-amber-950"
                        >
                          Request changes
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
            {!pendingReviews.length ? (
              <p className="text-sm font-semibold text-slate-600">Nothing is waiting on review for this intern.</p>
            ) : null}
          </div>
        </article>
      </section>

      <section className={`${INTERN_CRM_CARD} ${INTERN_CRM_STRIPE.messages}`}>
        <h2 className="text-lg font-black text-slate-950">Questions from {name.split(" ")[0]}</h2>
        <div className="mt-3 space-y-3">
          {openQuestions.map((question) => (
            <article key={question.id} className="rounded-xl border border-amber-100 bg-amber-50/70 p-3">
              <p className="text-sm font-semibold text-slate-800">{question.question}</p>
              <form action={answerInternQuestion} className="mt-3 space-y-2">
                <input type="hidden" name="internId" value={intern.id} />
                <input type="hidden" name="id" value={question.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <textarea name="answer" required rows={3} placeholder="Answer, or point them to the right guide" className={fieldClass} />
                <button className="min-h-11 rounded-xl bg-emerald-700 px-4 text-sm font-bold !text-white">
                  Save answer
                </button>
              </form>
            </article>
          ))}
          {!openQuestions.length ? (
            <p className="text-sm font-semibold text-slate-600">No open questions.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
