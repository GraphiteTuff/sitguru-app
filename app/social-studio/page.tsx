import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SocialStudio from "@/components/social-studio/SocialStudio";
export const dynamic = "force-dynamic";
export const metadata = { title: "Social Studio", description: "Free content planning and social tools for SitGuru members." };
export default async function SocialStudioPage({ searchParams }: { searchParams: Promise<{ tiktok?: string }> }) {
  const { data: { user } } = await (await createClient()).auth.getUser();
  const status = (await searchParams).tiktok;
  if (!user || user.is_anonymous) return <main className="mx-auto max-w-5xl px-4 py-12">
    <section className="rounded-3xl bg-gradient-to-br from-violet-900 via-indigo-800 to-teal-800 p-8 text-white sm:p-12">
      <h1 className="text-4xl font-black !text-white">SitGuru Social Studio</h1>
      <p className="mt-4 max-w-2xl text-lg !text-white">A free public workspace for independent SitGuru members — Pet Gurus, creators, partners, ambassadors, and pet parents — to plan original content and manage their own social presence.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href="/login?next=%2Fsocial-studio" className="rounded-xl bg-white px-6 py-3 font-bold !text-indigo-900">Sign in</Link><Link href="/signup" className="rounded-xl border border-white px-6 py-3 font-bold !text-white">Join for free</Link></div>
      <div className="mt-5 flex flex-wrap gap-4 text-sm"><Link href="/privacy" className="font-semibold !text-white underline">Privacy policy</Link><Link href="/terms" className="font-semibold !text-white underline">Terms of use</Link></div>
    </section>
    <section className="mt-6 grid gap-4 sm:grid-cols-3">{[
      ["Private content planner", "Save original captions and ideas with planned dates. Dates are reminders, not automatic posts."],
      ["Your account insights", "After you sign in, you can connect your own TikTok account when authorization is available. SitGuru company analytics stay separate."],
      ["TikTok video sharing", "Transfer original videos with your explicit permission when TikTok access is available. Nothing is posted automatically."],
    ].map(([title, copy]) => <article key={title} className="rounded-2xl border bg-white p-5 text-slate-900"><h2 className="text-lg font-bold">{title}</h2><p className="mt-2 text-sm text-slate-600">{copy}</p></article>)}</section>
    <p className="mt-4 text-sm text-slate-600">TikTok connectivity is pending platform approval. The planner works independently of TikTok. SitGuru does not claim TikTok production approval while review is open.</p>
    <div className="mt-4 flex flex-wrap gap-4 text-sm"><Link href="/privacy" className="underline">Privacy policy</Link><Link href="/terms" className="underline">Terms of use</Link><Link href="/help" className="underline">Help</Link></div>
  </main>;
  return <SocialStudio initialStatus={status === "connected" ? "TikTok connected." : status === "not_connected" ? "TikTok was not connected. Please try again when authorization is available." : ""} />;
}
