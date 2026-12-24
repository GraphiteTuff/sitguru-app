import InternReferralHome from "@/components/internship/InternReferralHome";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadInternReferralSnapshot } from "@/lib/internship/intern-referrals-store";
import { loadViewedIntern } from "@/lib/internship/intern-portal-view";

export const dynamic = "force-dynamic";

export default async function InternReferralsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const viewed = await loadViewedIntern(searchParams);
  const intern = viewed.intern;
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

  const snapshot = await loadInternReferralSnapshot(intern, { createIfMissing: !viewed.preview });
  return <InternReferralHome snapshot={snapshot} preview={viewed.preview} />;
}
