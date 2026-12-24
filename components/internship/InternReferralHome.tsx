import Link from "next/link";
import InternReferralShareCard from "@/components/internship/InternReferralShareCard";
import {
  INTERN_REFERRAL_ROLE_LABELS,
  INTERN_REFERRAL_ROLES,
  internReferralCreditCopy,
  internReferralJoinLinks,
  internReferralRoleLabel,
  type InternReferralSnapshot,
} from "@/lib/internship/intern-referrals";
import { INTERN_CRM_CARD, INTERN_CRM_HERO, INTERN_CRM_METRIC } from "@/lib/internship/intern-crm-theme";

export default function InternReferralHome({
  snapshot,
  preview = false,
}: {
  snapshot: InternReferralSnapshot;
  preview?: boolean;
}) {
  const firstName = snapshot.internName.split(" ")[0] || "Intern";
  const links = snapshot.code ? internReferralJoinLinks(snapshot.code) : null;

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-5 pb-12">
      <section className="rounded-3xl border border-emerald-200 p-5 shadow-sm sm:p-8" style={{ background: INTERN_CRM_HERO }}>
        <p className="text-xs font-black uppercase tracking-widest !text-emerald-900">Community growth</p>
        <h1 className="mt-2 text-3xl font-black !text-slate-950 sm:text-4xl">My referral QR</h1>
        <p className="mt-3 max-w-3xl text-sm font-semibold leading-6 text-slate-700">
          Share your personal SitGuru QR as you grow. When someone signs up with your code, SitGuru records intern growth credit for {firstName}.
        </p>
        {preview ? (
          <p className="mt-3 text-xs font-bold text-amber-900">Read-only referral view for this intern. Sharing and new codes stay on their login.</p>
        ) : null}
      </section>

      {snapshot.unavailable ? (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">
          Your referral QR is not available yet. Ask Ava if this page stays empty.
        </p>
      ) : null}

      {snapshot.code ? (
        <InternReferralShareCard internName={snapshot.internName} code={snapshot.code} invitationUrl={snapshot.invitationUrl} />
      ) : (
        <p className={`${INTERN_CRM_CARD} text-sm font-semibold text-slate-700`}>
          Open this page again after SitGuru creates your personal referral code.
        </p>
      )}

      <section aria-label="Referral growth credit" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Growth credit", value: String(snapshot.totalCredit), gradient: INTERN_CRM_METRIC.hours },
          { label: "Pending review", value: String(snapshot.pendingCredit), gradient: INTERN_CRM_METRIC.reviews },
          { label: "Verified credit", value: String(snapshot.verifiedCredit), gradient: INTERN_CRM_METRIC.messages },
          { label: "Roles tracked", value: "5", gradient: INTERN_CRM_METRIC.assignments },
        ].map((item) => (
          <div key={item.label} className={`min-w-0 overflow-hidden rounded-2xl bg-gradient-to-br p-4 shadow-sm ${item.gradient}`}>
            <p className="break-words text-2xl font-black !text-white">{item.value}</p>
            <p className="mt-1 text-xs font-bold !text-white">{item.label}</p>
          </div>
        ))}
      </section>

      <section className={INTERN_CRM_CARD}>
        <h2 className="text-lg font-black text-slate-950">Signups by role</h2>
        <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{internReferralCreditCopy()}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          {INTERN_REFERRAL_ROLES.map((role) => (
            <div key={role} className="rounded-2xl bg-slate-50 px-3 py-3">
              <p className="text-[10px] font-black uppercase tracking-[0.12em] text-emerald-800">{INTERN_REFERRAL_ROLE_LABELS[role]}</p>
              <p className="mt-1 text-2xl font-black text-slate-950">{snapshot.counts[role]}</p>
            </div>
          ))}
        </div>
      </section>

      {links ? (
        <section className={INTERN_CRM_CARD}>
          <h2 className="text-lg font-black text-slate-950">Invitation paths</h2>
          <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
            Your QR opens one invitation. The visitor chooses how they want to join, and your code stays attached.
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              ["Pet Parent signup", links.petParent],
              ["Guru signup", links.guru],
              ["Ambassador application", links.ambassador],
              ["Creator application", links.creator],
              ["Partner application", links.partner],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="flex min-h-11 items-center rounded-xl border border-slate-200 px-3 text-sm font-bold text-emerald-900 hover:bg-emerald-50">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={INTERN_CRM_CARD}>
        <h2 className="text-lg font-black text-slate-950">Recent referral credit</h2>
        {snapshot.recent.length ? (
          <ul className="mt-3 divide-y divide-slate-100">
            {snapshot.recent.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-bold text-slate-950">{item.referredName || "New SitGuru member"}</p>
                  <p className="text-slate-600">{internReferralRoleLabel(item.referredRole)}</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-900">
                  {item.status === "verified" ? "Verified credit" : item.status === "declined" ? "Declined" : "Pending review"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm font-semibold text-slate-600">No referral signups yet. Share your QR to start earning growth credit.</p>
        )}
      </section>

      <p className="text-sm font-semibold text-slate-600">
        Campus Growth QR codes stay separate. Those campus links track outreach visits. This personal QR is the one that records intern referral signups.
      </p>
      <Link href="/intern/growth/referrals" className="inline-flex min-h-11 items-center text-sm font-bold text-emerald-900 underline-offset-4 hover:underline">
        Open community referral results
      </Link>
    </div>
  );
}
