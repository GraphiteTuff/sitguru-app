import Link from "next/link";
import { notFound } from "next/navigation";
import AffiliateApplicationForm from "@/components/affiliates/AffiliateApplicationForm";
import { applicationAcknowledgment, getAffiliatePublisherControls } from "@/lib/affiliates/program";

export const dynamic = "force-dynamic";

export default async function AffiliateApplyPage() {
  const controls = await getAffiliatePublisherControls();
  if (!controls.public_visibility || !controls.public_enrollment) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-slate-950 sm:px-8">
      <Link href="/affiliates" className="font-semibold text-emerald-800 underline">Affiliate &amp; Publisher Program</Link>
      <h1 className="my-5 text-4xl font-black">Apply to become an affiliate</h1>
      <AffiliateApplicationForm acknowledgment={applicationAcknowledgment} />
    </main>
  );
}
