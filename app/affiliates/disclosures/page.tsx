import Link from "next/link";
import { notFound } from "next/navigation";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";

export const dynamic = "force-dynamic";

export default async function AffiliateDisclosuresPage() {
  const controls = await getAffiliatePublisherControls();
  if (!controls.public_visibility) notFound();

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-10 text-slate-950 sm:px-8">
      <Link href="/affiliates" className="font-semibold text-emerald-800 underline">Affiliate &amp; Publisher Program</Link>
      <h1 className="text-4xl font-black">Agreements and disclosures</h1>
      <p>SitGuru provides the applicable agreement during onboarding. Review its promotion, eligibility, and payment terms before signing.</p>
      <h2 className="text-2xl font-bold">Disclose your relationship with SitGuru</h2>
      <p>Place a clear disclosure close to each endorsement or referral link. Keep it visible alongside the recommendation in articles, social posts, emails, and videos.</p>
      <blockquote className="rounded-xl bg-emerald-50 p-5">I may earn a commission if you book through my SitGuru link.</blockquote>
      <a href="https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers" className="font-semibold text-emerald-800 underline">FTC disclosure guide</a>
    </main>
  );
}
