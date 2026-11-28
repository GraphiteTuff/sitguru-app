import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Affiliate & Publisher Program | SitGuru" };

export default async function AffiliatesPage() {
  const controls = await getAffiliatePublisherControls();
  if (!controls.public_visibility) notFound();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
      <div className="rounded-3xl bg-emerald-950 p-6 text-white sm:p-12">
        <h1 className="text-4xl font-black !text-white sm:text-5xl">Affiliate &amp; Publisher Program</h1>
        <p className="mt-4 max-w-2xl text-lg text-emerald-50">Help your audience find pet care through SitGuru. Approved affiliates can share tracked links and marketing materials and may earn commissions under their signed agreement.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {controls.public_enrollment ? <Link href="/affiliates/apply" className="rounded-xl bg-white px-5 py-3 font-bold !text-emerald-950">Apply to join</Link> : <p>Applications are currently closed.</p>}
          <Link href="/affiliate/dashboard" className="rounded-xl border border-white/60 px-5 py-3 font-bold !text-white">Affiliate sign-in</Link>
        </div>
      </div>
      <section className="mt-8 space-y-4 rounded-3xl border border-emerald-100 bg-white p-6 text-slate-950">
        <h2 className="text-2xl font-black">Who can apply</h2>
        <p>We welcome pet directories, publishers, creators, veterinary practices, boarding and daycare providers, groomers, pet stores, and pet-friendly travel sites with a relevant audience and transparent promotional practices.</p>
        <h2 className="text-2xl font-black">How it works</h2>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Tell us about your audience and how you would promote SitGuru.</li>
          <li>SitGuru reviews your application and provides an agreement if approved.</li>
          <li>Use approved links and marketing materials in articles, newsletters, social posts, and printed promotions.</li>
        </ol>
        <h2 className="text-2xl font-black">Frequently asked questions</h2>
        <details className="rounded-xl bg-emerald-50 p-4"><summary className="cursor-pointer font-bold">Does applying create an affiliate agreement?</summary><p className="mt-2">An application starts our review. Approved affiliates will receive their applicable agreement during onboarding.</p></details>
        <details className="rounded-xl bg-emerald-50 p-4"><summary className="cursor-pointer font-bold">What qualifies for a commission?</summary><p className="mt-2">Your signed agreement explains eligible referrals, qualifying bookings, the review period, and payout terms.</p></details>
        <Link href="/affiliates/disclosures" className="inline-flex min-h-11 items-center font-bold text-emerald-800 underline">Agreement and disclosure resources</Link>
      </section>
    </main>
  );
}
