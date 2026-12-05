import Link from "next/link";
import {notFound} from "next/navigation";
import {publicCreator} from "@/lib/creators/server";
import {creatorCaption,creatorProfileUrl,creatorVisitUrl,OFFICIAL_LOGOS} from "@/lib/creators/model";
export const dynamic="force-dynamic";
export default async function CreatorBrandKit({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const p=await publicCreator(slug);if(!p)notFound();const base="/api/creators/kit/"+slug+"?asset=";
 return <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
 <header className="rounded-2xl bg-[#102417] p-6"><p className="text-xs font-bold tracking-widest !text-emerald-200">SITGURU · CREATOR PROMOTIONAL KIT</p><h1 className="mt-2 text-3xl font-black !text-white">{p.public_name} × SitGuru</h1><p className="mt-2 !text-emerald-100">{p.organization}</p><a href={base+"bundle"} download className="mt-4 inline-flex rounded-full bg-white px-5 py-3 text-sm font-bold !text-[#166534]">Download complete kit (ZIP) ↓</a></header>
 <section className="rounded-2xl border bg-white p-5"><h2 className="text-xl font-black">Share the partnership</h2><p className="my-2 text-sm text-slate-600">Copy your caption, share your creator page, or use a tracked SitGuru promotion link.</p><textarea aria-label="Ready-to-use social media caption" readOnly rows={5} value={creatorCaption(p)} className="w-full rounded-xl border p-3 text-sm"/><div className="mt-3 space-y-2 break-all text-sm"><p><b>Creator profile: </b><Link href={creatorProfileUrl(slug)}>{creatorProfileUrl(slug)}</Link></p><p><b>Tracked SitGuru link: </b><a href={creatorVisitUrl(slug)}>{creatorVisitUrl(slug)}</a></p></div></section>
 <div className="grid gap-3 sm:grid-cols-3">{[["qr","Tracked QR code"],["square","Feed graphic"],["story","Story graphic"]].map(([asset,label])=><a href={base+asset} download key={asset} className="rounded-xl border border-violet-200 bg-violet-50 p-4 font-bold text-violet-900">{label} (PNG) ↓</a>)}</div>
 <section className="rounded-xl border bg-white p-4"><h2 className="font-black">Official SitGuru logos and usage</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{OFFICIAL_LOGOS.map(l=><a key={l.path} href={l.path} download className="rounded-lg bg-slate-50 p-3 text-sm font-bold text-emerald-800">{l.title} ↓</a>)}<a href={base+"guide"} download className="rounded-lg bg-slate-50 p-3 text-sm font-bold text-emerald-800">Promotion &amp; disclosure guide ↓</a></div><p className="mt-3 text-xs text-slate-600">Do not alter the logos or imply guaranteed earnings or an endorsement. Disclose the creator partnership and any material connection.</p></section>
 <Link href={"/reads/creators/"+slug} className="text-sm font-bold text-emerald-800">← Back to creator profile</Link>
 </main>;
}
