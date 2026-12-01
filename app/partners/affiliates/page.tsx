import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Affiliate Applications | SitGuru",
  robots: { index: false, follow: true },
};

export default async function LegacyAffiliatePartnersPage() {
  const controls = await getAffiliatePublisherControls();
  if (controls.public_visibility) redirect("/affiliates");

  return (
    <main className="bg-[#f6faf7] px-5 py-12 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-3xl rounded-3xl border border-emerald-100 bg-white p-6 sm:p-10">
        <h1 className="text-3xl font-black text-emerald-950 sm:text-4xl">Affiliate applications are closed</h1>
        <p className="mt-4 max-w-prose leading-7 text-slate-700">You can explore other ways to work with SitGuru through our Partner Network.</p>
        <Link href="/partners" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-emerald-800 px-5 font-bold !text-white">Explore the Partner Network</Link>
      </div>
    </main>
  );
}
