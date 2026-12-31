import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, Handshake, MousePointerClick, QrCode, TrendingUp, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAdminIdentity } from "@/lib/admin/access";
import PartnerMarketingKitClient from "@/components/partners/PartnerMarketingKitClient";
import ReferralResetBanner from "@/components/referrals/ReferralResetBanner";
import { loadPartnerPerformance, ownedPartner, type Partner } from "@/lib/partners/performance";
import { CommandCenterNav } from "@/components/creators/CommandCenterNav";

export const dynamic = "force-dynamic";

const toNumber = (value: number) => new Intl.NumberFormat("en-US").format(value);

export default async function PartnerDashboardPage({
  searchParams,
}: { searchParams?: Promise<{ partner?: string; period?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fpartners%2Fdashboard");

  const admin = await getAdminIdentity();
  const isAdmin = Boolean(admin?.canAccessAdmin);
  const query = searchParams ? await searchParams : {};
  const partnerSlug = String(query.partner || "").trim().slice(0, 100);

  let partner: Partner | null = null;
  if (isAdmin && partnerSlug) {
    const { data } = await supabaseAdmin.from("partners")
      .select("id,owner_user_id,business_name,referral_code,slug,status,website,city,state")
      .eq("slug", partnerSlug).limit(1).maybeSingle();
    partner = (data || null) as Partner | null;
  }
  if (!partner) {
    partner = await ownedPartner(user.id);
  }

  if (!partner) {
    const { data: adminPartners } = isAdmin
      ? await supabaseAdmin.from("partners").select("id,business_name,slug,status").eq("status", "active").limit(50)
      : { data: null };
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-slate-950">
        <h1 className="text-3xl font-black">SitGuru Partner Dashboard</h1>
        {isAdmin ? (
          <section className="mt-6 rounded-2xl border border-emerald-100 bg-white p-6">
            <h2 className="text-xl font-black">View a partner as Admin</h2>
            <div className="mt-4 space-y-2">
              {(adminPartners || []).map(row => (
                <Link key={row.id} href={`/partners/dashboard?partner=${encodeURIComponent(row.slug || "")}`} className="block min-h-11 rounded-xl border border-emerald-100 p-3 text-sm font-black text-emerald-900 hover:bg-emerald-50">
                  {row.business_name || "Partner"} — View performance
                </Link>
              ))}
            </div>
          </section>
        ) : (
          <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <p className="text-base font-black text-amber-950">No active SitGuru Partner profile is linked to this account.</p>
            <p className="mt-2 text-sm font-semibold text-slate-700">Ask SitGuru to connect your partner account to your approved business before viewing private referral data.</p>
            <Link href="/partners" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-4 text-sm font-black text-white">Partner Network</Link>
          </section>
        )}
      </main>
    );
  }

  const {epoch, period, code, registry, clicks, events, linkVisits, qrScans, signupCount,
    bookingCount, pendingAmount, pendingCount, activeCampaignCount, warnings, codeVerified} =
    await loadPartnerPerformance(partner, query.period);
  const metrics = [
    { label: "Website visits", value: toNumber(linkVisits), icon: MousePointerClick, subtitle: "Tracked link visits" },
    { label: "QR scans", value: toNumber(qrScans), icon: QrCode, subtitle: "In-person referrals" },
    { label: "Signups", value: toNumber(signupCount), icon: Users, subtitle: "Captured signups" },
    { label: "Bookings", value: toNumber(bookingCount), icon: BadgeCheck, subtitle: "Attributed booking events" },
    { label: "Campaigns", value: toNumber(activeCampaignCount), icon: TrendingUp, subtitle: "Active partner campaigns" },
    { label: "Rewards in review", value: "$" + pendingAmount.toFixed(2), icon: Handshake, subtitle: "Lifetime obligations · subject to approval" },
  ];

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f2fcf8_0%,#ffffff_55%)] px-3 py-6 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <section className="rounded-[28px] border border-emerald-100 bg-[linear-gradient(125deg,#c6f4df_0%,#e4fbf5_50%,#e5f2ff_100%)] p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-emerald-800">SitGuru Partner Network · Private Dashboard</p>
          <h1 className="mt-2 break-words text-3xl font-black !text-slate-950 sm:text-5xl">Welcome, {partner.business_name || "Partner"}!</h1><Link href="/social-studio" className="inline-flex mt-3 rounded-xl bg-indigo-700 px-4 py-3 text-sm font-bold !text-white">Social Studio</Link>
          <p className="mt-3 max-w-3xl text-sm font-semibold leading-7 text-slate-700">See what your SitGuru website badge, QR code and introductions are generating. The numbers below are actual recorded events, not sample data.</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white bg-white/90 px-4 py-2 text-xs font-black text-emerald-900">Status: {partner.status}</span>
            <span className="rounded-full border border-white bg-white/90 px-4 py-2 text-xs font-black text-emerald-900">{period === "history" ? "All-time activity" : period === "since_reset" ? "Since Reset" : `Last ${period} days · since reset`}</span>
            <Link href="/partners/dashboard/community/events" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-4 text-xs font-black text-white">Pet Event Manager</Link>
            <Link href="/account/settings" className="inline-flex min-h-11 items-center rounded-xl border border-emerald-200 bg-white px-4 text-sm font-bold !text-emerald-800">Account settings</Link>
          </div>
        </section>

        <CommandCenterNav items={[{label:"Performance",href:"#partner-metrics"},{label:"Marketing kit",href:"#partner-marketing-kit"},{label:"Referrals & rewards",href:"#partner-rewards"},{label:"Team support",href:"#partner-support"}]}/>
        {period !== "history" ? <ReferralResetBanner epoch={epoch} /> : (
          <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
            Historical partner activity view. Earned rewards and existing financial obligations are always preserved.
          </p>
        )}
        <nav aria-label="Partner referral reporting period" className="flex flex-wrap gap-2 rounded-xl bg-white p-2">
          {([
            { key: "since_reset", label: "Since Reset" },
            { key: "7", label: "7 days" },
            { key: "30", label: "30 days" },
            { key: "90", label: "90 days" },
            { key: "history", label: "History" },
          ] as const).map(option => (
            <Link key={option.key}
              href={`/partners/dashboard?${partnerSlug ? `partner=${encodeURIComponent(partnerSlug)}&` : ""}period=${option.key}#partner-metrics`}
              aria-current={option.key === period ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-xl px-4 text-xs font-black ${option.key === period ? "bg-emerald-800 !text-white" : "bg-emerald-50 text-emerald-900"}`}>
              {option.label}
            </Link>
          ))}
        </nav>
        <section id="partner-metrics" aria-label="Partner metrics" className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,140px),1fr))] gap-3">
          {metrics.map(metric=>{const Icon=metric.icon;return(
            <div key={metric.label} className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
              <Icon size={21} className="text-emerald-700" aria-hidden="true"/>
              <p className="mt-2 text-xs font-black text-slate-600">{metric.label}</p>
              <p className="mt-2 break-words text-3xl font-black tabular-nums text-emerald-950">{warnings.length ? "Unavailable" : metric.value}</p>
              <p className="mt-1 text-[11px] font-semibold text-slate-500">{metric.subtitle}</p>
            </div>
          )})}
        </section>

        {codeVerified && code && partner.slug ? (
          <PartnerMarketingKitClient partnerName={partner.business_name || "SitGuru Partner"} referralCode={code} slug={partner.slug}/>
        ) : (
          <section id="partner-marketing-kit" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-950">
            Your partner profile needs a referral code and link before promotion. Contact SitGuru Admin to complete setup.
          </section>
        )}
        <section id="partner-rewards" className="rounded-[26px] border border-emerald-100 bg-white p-5">
          <h2 className="text-2xl font-black text-emerald-950">Your referral activity</h2>
          <p className="mt-2 text-sm font-semibold text-slate-600">Link visits, QR scans, signups and booking events are measured separately. Rewards are subject to the agreed partner program and review.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-bold text-slate-600">Code status</p><p className="mt-2 text-lg font-black text-emerald-950">{registry.length ? "Connected" : "Registry link pending"}</p></div>
            <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-bold text-slate-600">Open reward reviews</p><p className="mt-2 text-lg font-black text-emerald-950">{pendingCount}</p></div>
            <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-bold text-slate-600">Most recent visit</p><p className="mt-2 text-lg font-black text-emerald-950">{clicks[0]?.created_at || events[0]?.created_at ? new Date(String(clicks[0]?.created_at || events[0]?.created_at)).toLocaleDateString("en-US") : "Not yet"}</p></div>
          </div>
        </section>
        <section id="partner-support" className="scroll-mt-24 rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
          <h2 className="text-xl font-black">Growth &amp; team support</h2>
          <p className="mt-2 text-sm text-slate-700">Contact the SitGuru team for partner onboarding, promotional materials and community outreach.</p>
          <a href="mailto:jason@sitguru.com" className="mt-3 inline-flex min-h-12 items-center rounded-xl bg-indigo-700 px-4 text-sm font-bold !text-white">Contact SitGuru</a>
        </section>
        {warnings.length ? <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-950">Tracking sources require attention: Some figures may be incomplete. Please try again later.</p> : null}
      </div>
    </main>
  );
}
