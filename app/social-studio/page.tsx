import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SocialStudio from "@/components/social-studio/SocialStudio";
export const dynamic="force-dynamic";
export const metadata={title:"Social Studio",description:"Free content planning and social tools for SitGuru members."};
export default async function SocialStudioPage({searchParams}:{searchParams:Promise<{tiktok?:string}>}) {
  const {data:{user}}=await (await createClient()).auth.getUser();
  const status=(await searchParams).tiktok;
  if(!user||user.is_anonymous) return <main className="mx-auto max-w-5xl px-4 py-12">
    <section className="rounded-3xl bg-gradient-to-br from-violet-900 via-indigo-800 to-teal-800 p-8 text-white sm:p-12">
      <h1 className="text-4xl font-black !text-white">SitGuru Social Studio</h1>
      <p className="mt-4 max-w-xl text-lg !text-white">Free tools for independent pet care professionals, creators, partners, ambassadors and pet parents to plan original content and manage their own social presence.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href="/login?next=%2Fsocial-studio" className="rounded-xl bg-white px-6 py-3 font-bold !text-indigo-900">Sign in</Link><Link href="/signup" className="rounded-xl border border-white px-6 py-3 font-bold !text-white">Join for free</Link></div>
    </section>
    <section className="mt-6 grid gap-4 sm:grid-cols-3">{["Private content planner","Your account insights","TikTok video sharing"].map((title,i)=><article key={title} className="rounded-2xl border bg-white p-5 text-slate-900"><h2 className="text-lg font-bold">{title}</h2><p className="mt-2 text-sm text-slate-600">{["Save original captions and ideas with planned dates.","Connect your own TikTok account when authorization is available.","Transfer original videos with your explicit permission when TikTok approves access."][i]}</p></article>)}</section>
    <p className="mt-4 text-sm text-slate-600">TikTok connectivity is subject to platform approval. Your planner works independently of TikTok.</p>
    <div className="mt-4 flex gap-4 text-sm"><Link href="/privacy">Privacy policy</Link><Link href="/terms">Terms of use</Link><Link href="/help">Help</Link></div>
  </main>;
  return <SocialStudio initialStatus={status==="connected"?"TikTok connected.":status==="not_connected"?"TikTok was not connected. Please try again when authorization is available.":""}/>;
}
