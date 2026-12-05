import Link from "next/link";
import {publicCreators} from "@/lib/creators/server";
import {publicAvatar} from "@/lib/creators/model";
export const dynamic="force-dynamic";
export default async function Creators(){
 const rows=await publicCreators().catch(()=>null);
 return <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
  <header className="rounded-2xl bg-[#102417] p-6 sm:p-8"><p className="text-xs font-bold tracking-widest text-emerald-200">SITGURU · READS &amp; LISTENS</p><h1 className="mt-2 text-3xl font-black !text-white sm:text-4xl">Creator Network</h1><p className="mt-2 max-w-xl !text-emerald-100">Discover creators, uplifting conversations, books, products and community experiences.</p><div className="mt-4 flex flex-wrap gap-2"><Link href="/reads/creators/studio" className="rounded-full bg-white px-4 py-2 text-sm font-bold !text-[#166534]">Creator sign in</Link><Link href="/reads/partner?type=podcast" className="rounded-full border border-white/60 px-4 py-2 text-sm font-bold !text-white">Become a creator</Link></div></header>
  {rows===null?<p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">The creator directory is temporarily unavailable. <Link href="/reads/creators/coach-t" className="underline">Meet Coach T</Link>.</p>:!rows.length?<p className="text-slate-600">New creators are coming soon.</p>:<section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map(p=><Link key={p.slug} href={"/reads/creators/"+p.slug} className="flex gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm hover:border-emerald-500">
   {publicAvatar(p.avatar_url)?<img src={publicAvatar(p.avatar_url)!} alt="" referrerPolicy="no-referrer" className="h-20 w-20 shrink-0 rounded-full object-cover"/>:<div className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-emerald-100 text-2xl font-black text-emerald-800">{p.public_name.slice(0,1)}</div>}
   <div className="min-w-0"><p className="text-[10px] font-bold uppercase text-emerald-800">{p.founding?"Founding Creator Partner":"Creator Partner"}</p><h2 className="text-lg font-black !text-[#0F2744]">{p.public_name}</h2><p className="text-sm text-slate-600">{p.organization}</p><p className="mt-2 text-sm font-bold text-emerald-800">Meet creator →</p></div></Link>)}</section>}
 </main>;
}
