import Link from "next/link";
import {notFound} from "next/navigation";
import {podcastCategoryMembers} from "@/lib/creators/podcast-categories";
import {getPodcastRecruitmentTopic,podcastRecruitmentHref} from "@/lib/reads/podcast-recruitment-topics";
export const dynamic="force-dynamic";
export default async function Category({params}:{params:Promise<{slug:string}>}){
 const topic=getPodcastRecruitmentTopic((await params).slug);
 if(!topic)notFound();
 const members=(await podcastCategoryMembers(topic.slug)).sort((a,b)=>Number(b.featured)-Number(a.featured)||a.name.localeCompare(b.name));
 return <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
  <Link href="/reads/podcasts" className="font-bold text-violet-800">← All podcasts</Link>
  <header className="rounded-2xl bg-violet-50 p-5"><h1 className="text-3xl font-black text-slate-950">{topic.label}</h1><p>{topic.description}</p></header>
  {members.length?<div className="grid gap-3 sm:grid-cols-2">{members.map(m=><Link key={m.slug} href={"/reads/creators/"+m.slug} className="flex items-center gap-3 rounded-xl border border-violet-200 p-4">
   {m.avatar&&<img src={m.avatar} alt="" className="h-14 w-14 rounded-full object-cover"/>}
   <div>{m.featured&&<p className="text-xs font-bold text-violet-800">Featured creator</p>}<h2 className="font-bold">{m.name}</h2><p>{m.show}</p></div>
  </Link>)}</div>:<p>Our first {topic.label} creator is coming soon.</p>}
  <Link className="inline-flex rounded-full bg-violet-700 px-4 py-2 font-bold !text-white" href={podcastRecruitmentHref(topic)}>Share your podcast</Link>
 </main>;
}
