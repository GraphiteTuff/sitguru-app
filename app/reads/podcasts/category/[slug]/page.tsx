import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeft,ArrowRight,Headphones,Mic,PawPrint} from "lucide-react";
import {podcastCategoryMembers} from "@/lib/creators/podcast-categories";
import {verifiedUser} from "@/lib/creators/server";
import {creatorSubscriberState} from "@/lib/reads/studio-engagement";
import StudioEngagement from "@/components/reads/StudioEngagement";
import StudioCommunityBanner from "@/components/reads/StudioCommunityBanner";
import {getPodcastRecruitmentTopic,podcastRecruitmentHref} from "@/lib/reads/podcast-recruitment-topics";
export const dynamic="force-dynamic";
export default async function Category({params}:{params:Promise<{slug:string}>}){
 const topic=getPodcastRecruitmentTopic((await params).slug);
 if(!topic)notFound();
 const [rows,user]=await Promise.all([podcastCategoryMembers(topic.slug),verifiedUser().catch(()=>null)]);
 const members=rows.sort((a,b)=>Number(b.featured)-Number(a.featured)||a.name.localeCompare(b.name));
 const subscriptions=await Promise.all(members.map(m=>creatorSubscriberState(m.slug,user?.id).catch(()=>({count:null,active:false}))));
 return <main className="mx-auto min-w-0 max-w-7xl space-y-6 px-4 py-5 sm:px-6 lg:px-8">
  <Link href="/reads/podcasts" className="inline-flex items-center gap-2 text-sm font-bold !text-violet-200"><ArrowLeft className="h-4 w-4"/>All podcasts</Link>
  <header className="relative overflow-hidden rounded-[26px] border border-violet-300/20 bg-[radial-gradient(ellipse_at_85%_25%,#633792_0%,#302340_45%,#191826_85%)] p-6 sm:p-9">
   <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider !text-violet-300"><PawPrint className="h-5 w-5"/>On the Mic · SitGuru</p>
   <h1 className="mt-3 text-4xl font-black tracking-tight !text-white sm:text-5xl">{topic.label}</h1>
   <p className="mt-3 max-w-xl text-sm leading-6 !text-slate-200 sm:text-base">{topic.description}</p>
   <p className="mt-4 text-sm font-semibold !text-violet-200">{members.length} {members.length===1?"creator":"creators"}</p>
  </header>
  <section className="space-y-3">
   <h2 className="border-l-4 border-[#ff747e] pl-3 text-xl font-extrabold !text-white">Meet the creators</h2>
   {members.length?<div className="grid min-w-0 gap-3 sm:grid-cols-2">{members.map((m,index)=><article key={m.slug} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-white/10 bg-[#242133] p-4">
    <Link href={"/reads/creators/"+encodeURIComponent(m.slug)} className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-violet-300">
     <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-violet-900">{m.avatar?<img src={m.avatar} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover"/>:<Mic className="h-7 w-7 text-violet-200"/>}</span>
     <span className="min-w-0 flex-1">{m.featured&&<span className="block text-xs font-bold !text-violet-300">Featured creator</span>}<span className="block break-words text-lg font-bold !text-white">{m.name}</span><span className="block break-words text-sm !text-slate-300">{m.show}</span></span><ArrowRight className="h-5 w-5 shrink-0 text-violet-300"/>
    </Link>
    <StudioEngagement kind="subscribe" id={m.slug} initial={subscriptions[index]}/>
   </article>)}</div>:<div className="flex items-center gap-3 rounded-xl border border-dashed border-white/20 bg-[#242133] p-5"><Headphones className="h-7 w-7 shrink-0 text-violet-300"/><p className="text-sm !text-slate-300">Our first {topic.label} creator is coming soon.</p></div>}
  </section>
  <StudioCommunityBanner title="Share your voice with the pack" description="Submit your show for editorial review." href={podcastRecruitmentHref(topic)} label="Share your podcast"/>
 </main>;
}
