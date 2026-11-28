import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import NotificationBell from "@/components/NotificationBell";
import { SiteAccountMenu } from "@/components/sitguru/SiteAccountMenu";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function AffiliateDashboardPage() {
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name")
    .eq("id", user.id)
    .maybeSingle();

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
      <section className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6">
        <h2 className="text-xl font-black">Resources and support</h2>
        <Link href="/contact" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-4 font-semibold !text-white">Contact SitGuru</Link>
      </section>
    </main>
  );
}
