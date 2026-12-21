import InternReferralHome from "@/components/internship/InternReferralHome";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadInternReferralSnapshot } from "@/lib/internship/intern-referrals-store";
import { findInternByAccount } from "@/lib/internship/queries";

export const dynamic = "force-dynamic";

export default async function InternReferralsPage() {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const intern = await findInternByAccount({ userId: access.actor.id, email: access.actor.email });
  if (!intern) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-black !text-emerald-950">My referral QR</h1>
        <p className="mt-3 text-sm font-semibold text-slate-700">
          SitGuru could not find your intern record, so a personal referral code cannot be created yet.
        </p>
      </main>
    );
  }

  const snapshot = await loadInternReferralSnapshot(intern, { createIfMissing: true });
  return <InternReferralHome snapshot={snapshot} />;
}
