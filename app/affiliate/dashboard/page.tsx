import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import NotificationBell from "@/components/NotificationBell";
import { PublisherReferralLinks } from "@/components/affiliates/PublisherReferralLinks";
import { SiteAccountMenu } from "@/components/sitguru/SiteAccountMenu";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { readAgreementAcceptance } from "@/lib/affiliates/program";
import { acceptAffiliateAgreement } from "./actions";

export const dynamic = "force-dynamic";

export default async function AffiliateDashboardPage({ searchParams }: { searchParams: Promise<{ agreement?: string; links?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Faffiliate%2Fdashboard");

  const { data: affiliates, error } = await supabaseAdmin
    .from("affiliates")
    .select("id,display_name,status")
    .eq("user_id", user.id)
    .in("status", ["active", "paused"])
    .order("display_name");

  if (error) {
    console.error("[affiliate dashboard]", error.code);
    return <main className="mx-auto max-w-4xl px-4 py-8"><p role="alert">The affiliate dashboard is temporarily unavailable.</p></main>;
  }
  if (!affiliates.length) notFound();

  const { agreement: status, links } = await searchParams;
  const activeAccounts = affiliates.filter((affiliate) => affiliate.status === "active");
  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name")
    .eq("id", user.id)
    .maybeSingle();

  const agreements = await Promise.all(affiliates.map(async (affiliate) => {
    const { data, error } = await supabaseAdmin
      .from("affiliate_publisher_agreement_versions")
      .select("id,title,terms,version,published_at,rate_basis_points,attribution_days,hold_days,minimum_payout_cents,affiliate_publisher_agreement_acceptances(accepted_at)")
      .eq("affiliate_id", affiliate.id)
      .order("version", { ascending: false }).limit(1).maybeSingle();
    return { affiliate, agreement: data, error };
  }));

  const firstName = profile?.first_name?.trim();
  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 text-slate-950 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 sm:p-6">
        <Link href="/" className="text-2xl font-black text-emerald-900">SitGuru</Link>
        <div className="flex items-center gap-2"><NotificationBell compact /><SiteAccountMenu compact /></div>
      </header>
      <section className="rounded-3xl bg-emerald-950 p-6 !text-white sm:p-10">
        <h1 className="text-3xl font-black !text-white sm:text-4xl">Welcome back{firstName ? ", " + firstName : ""}</h1>
        <p className="mt-3 text-emerald-50">Affiliate &amp; Publisher Program</p>
      </section>
      <section className="space-y-4 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6">
        <h2 className="text-xl font-black">Your affiliate accounts</h2>
        <ul className="divide-y divide-slate-200">
          {affiliates.map((affiliate) => <li key={affiliate.id} className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-2"><span className="min-w-0 break-words font-semibold">{affiliate.display_name}</span><span>{affiliate.status === "active" ? "Active" : "Paused"}</span></li>)}
        </ul>
      </section>
      <section className="space-y-4 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6">
        <h2 className="text-xl font-black">Agreements</h2>
        {status === "accepted" && <p role="status" className="text-emerald-800">Agreement accepted.</p>}
        {status === "unavailable" && <p role="alert" className="text-red-800">The agreement could not be accepted. Review the current version or contact SitGuru.</p>}
        {status === "invalid" && <p role="alert" className="text-red-800">Confirm that you accept the terms.</p>}
        {agreements.some(({ error }) => error) && <p role="alert">Some agreements are temporarily unavailable.</p>}
        {agreements.every(({ agreement, error }) => !agreement && !error) && <p>No agreements are ready for your accounts.</p>}
        {agreements.map(({ affiliate, agreement }) => {
          if (!agreement) return null;
          const acceptedAt = readAgreementAcceptance(agreement.affiliate_publisher_agreement_acceptances);
          return (
            <div key={agreement.id} className="min-w-0 space-y-3 rounded-xl border border-emerald-100 p-4">
              <h3 className="break-words font-bold">{agreement.title}, version {agreement.version}</h3>
              <p className="break-words">{affiliate.display_name}</p>
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                <div><dt className="font-bold">Commission rate</dt><dd>{agreement.rate_basis_points / 100}%</dd></div>
                <div><dt className="font-bold">Attribution window</dt><dd>{agreement.attribution_days} days</dd></div>
                <div><dt className="font-bold">Settlement hold</dt><dd>{agreement.hold_days} days</dd></div>
                <div><dt className="font-bold">Minimum payout</dt><dd>{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(agreement.minimum_payout_cents / 100)}</dd></div>
              </dl>
              <details className="rounded-lg bg-emerald-50 p-3">
                <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Read full agreement</summary>
                <p className="whitespace-pre-wrap break-words">{agreement.terms}</p>
              </details>
              {acceptedAt ? <p className="font-semibold text-emerald-800">Accepted {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(acceptedAt))} UTC</p> : (
                <form action={acceptAffiliateAgreement} className="space-y-3">
                  <input type="hidden" name="agreement" value={agreement.id} />
                  <label className="flex min-h-11 items-start gap-2">
                    <input type="checkbox" name="terms" value="accepted" className="mt-1 size-5 shrink-0 accent-emerald-800" required />
                    I have read this version and agree to its terms on behalf of this affiliate.
                  </label>
                  <button className="min-h-11 rounded-xl bg-emerald-800 px-4 font-semibold !text-white">Accept agreement</button>
                </form>
              )}
            </div>
          );
        })}
      </section>
      {activeAccounts.length > 0 && <PublisherReferralLinks actor={user.id} accounts={activeAccounts} result={links} />}
      <section className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6">
        <h2 className="text-xl font-black">Resources and support</h2>
        <Link href="/contact" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-4 font-semibold !text-white">Contact SitGuru</Link>
      </section>
    </main>
  );
}
