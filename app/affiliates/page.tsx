import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Affiliate & Publisher Program | SitGuru",
  description: "Help your audience find trusted pet care through SitGuru’s Affiliate & Publisher Program.",
  alternates: { canonical: "/affiliates" },
};

const steps = [
  { title: "Tell us about your audience", text: "Share how you reach pet families and where you’d like to feature SitGuru." },
  { title: "Review your agreement", text: "SitGuru reviews each application. If approved, you’ll receive an agreement with your program terms." },
  { title: "Share and see what works", text: "Use campaign links or QR codes in your content and view referral activity in your affiliate dashboard." },
];

const questions = [
  { question: "Do I need a website?", answer: "You can apply with a public website, newsletter page, or social profile. Include a link so SitGuru can review how you reach pet families." },
  { question: "Does applying create an affiliate agreement?", answer: "Applying starts our review. Approved applicants receive a separate agreement during onboarding." },
  { question: "What qualifies for a commission?", answer: "Your signed agreement explains eligible referrals, qualifying bookings, the review period, and payout terms." },
  { question: "What should I disclose when I share a link?", answer: "Tell your audience clearly that you may earn a commission through your SitGuru link. Place that disclosure where they’ll see it alongside your recommendation." },
];

export default async function AffiliatesPage() {
  const controls = await getAffiliatePublisherControls();
  if (!controls.public_visibility) notFound();

  return (
    <main className="bg-[#f6faf7] px-5 py-10 text-slate-950 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <Link href="/partners" className="mb-4 inline-flex min-h-11 items-center text-sm font-bold text-emerald-900 underline underline-offset-4">SitGuru Partner Network</Link>
        <section className="grid items-center gap-8 rounded-3xl bg-[#083b2e] p-6 text-white sm:p-10 lg:grid-cols-2 lg:p-12">
          <div>
            <h1 className="text-balance text-4xl font-black !text-white sm:text-5xl">Affiliate &amp; Publisher Program</h1>
            <p className="mt-4 max-w-xl text-lg leading-8 text-emerald-50">Help your audience find trusted pet care through SitGuru. Approved partners can share tracked links and may earn commissions under their signed agreement.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {controls.public_enrollment ? <Link href="/affiliates/apply" className="inline-flex min-h-12 items-center rounded-xl bg-[#d3f4a9] px-5 font-bold !text-emerald-950">Apply to join</Link> : <p className="text-emerald-50">Applications are currently closed.</p>}
              <Link href="/affiliate/dashboard" className="inline-flex min-h-12 items-center rounded-xl border border-white/60 px-5 font-bold !text-white">Affiliate sign-in</Link>
            </div>
          </div>
          <Image src="/images/petperks/petperks-hero-sharing.jpg" alt="A person using a phone at home with their dog" width={1600} height={896} sizes="(min-width: 1024px) 520px, 90vw" preload className="h-auto w-full rounded-2xl" />
        </section>
        <section className="mt-8 rounded-2xl border border-emerald-100 bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-black">Who can apply</h2>
          <p className="mt-3 max-w-prose leading-7">We welcome pet directories, publishers, creators, veterinary practices, boarding and daycare providers, groomers, pet stores, and pet-friendly travel sites with a relevant audience and transparent promotional practices.</p>
          <p className="mt-3 max-w-prose leading-7">Feature SitGuru in articles, guides, newsletters, social posts, or printed materials where pet families are already looking for care.</p>
        </section>
        <section className="mt-8">
          <h2 className="text-2xl font-black">How it works</h2>
          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {steps.map(({ title, text }) => (
              <li key={title} className="rounded-2xl border border-emerald-100 bg-white p-5">
                <h3 className="font-bold text-emerald-950">{title}</h3>
                <p className="mt-2 leading-7 text-slate-700">{text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="mt-8 space-y-3 rounded-2xl border border-emerald-100 bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-black">Frequently asked questions</h2>
          {questions.map(({ question, answer }) => (
            <details key={question} className="rounded-xl bg-emerald-50 px-4">
              <summary className="min-h-11 cursor-pointer py-3 font-bold">{question}</summary>
              <p className="max-w-prose pb-4 leading-7">{answer}</p>
            </details>
          ))}
          <Link href="/affiliates/disclosures" className="inline-flex min-h-11 items-center font-bold text-emerald-800 underline">Agreement and disclosure resources</Link>
        </section>
      </div>
    </main>
  );
}
