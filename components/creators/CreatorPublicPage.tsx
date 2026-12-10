import Link from "next/link";
import {Headphones,ShoppingBag,BookOpen,Video,CalendarDays,HeartHandshake,Globe,ArrowRight,Mic,PawPrint} from "lucide-react";
import StudioEpisodeRail,{StudioPlayButton} from "@/components/reads/StudioEpisodeRail";
import StudioEpisodeCard from "@/components/reads/StudioEpisodeCard";
import StudioEngagement from "@/components/reads/StudioEngagement";
import {episodeLikeStates,creatorSubscriberState,type EngagementState} from "@/lib/reads/studio-engagement";
import {publicCreatorItems,verifiedUser} from "@/lib/creators/server";
import {CREATOR_SECTIONS,creatorProfileUrl,publicAvatar,publicHttps,type CreatorProfile,type CreatorItem} from "@/lib/creators/model";
import {COACH_T} from "@/lib/reads/featured-creator";
import {fetchPublishedContent} from "@/lib/reads/queries";
import {orderHomepageEpisodes,toHomepageEpisodes,canPlayEpisode} from "@/lib/reads/homepage-podcast";
import TrackPageView from "@/components/reads/TrackPageView";
import CreatorShare from "./CreatorShare";
const icons={episode:Headphones,product:ShoppingBag,book:BookOpen,video:Video,event:CalendarDays,donation:HeartHandshake};
const outbound=(id:string)=>"/api/creators/out/"+id;
function ItemCard({item}:{item:CreatorItem}){
 const photo=publicHttps(item.image_url);const date=item.event_date?new Date(item.event_date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):null;
 return <article className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
  {photo&&<img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-40 w-full object-contain bg-slate-50"/>}
  <div className="space-y-2 p-4"><h3 className="break-words font-extrabold !text-[#0F2744]">{item.title}</h3>{item.description&&<p className="whitespace-pre-wrap break-words text-sm text-slate-700">{item.description}</p>}{item.price_label&&<p className="text-sm font-bold text-emerald-800">{item.price_label}</p>}{date&&<p className="text-xs font-semibold text-slate-600">{date}</p>}
  <a href={outbound(item.id)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-[#166534] px-4 py-2 text-xs font-bold !text-white">{item.kind==="product"||item.kind==="book"?"Visit seller":item.kind==="donation"?"Support on official site":item.kind==="event"?"Event details":item.kind==="episode"?"Listen at source":"Watch at source"}<ArrowRight className="h-3.5 w-3.5"/></a>
  {(item.kind==="product"||item.kind==="book"||item.kind==="donation")&&<p className="text-xs text-slate-500">External website · handled by the creator or seller.</p>}</div>
 </article>;
}
export default async function CreatorPublicPage({profile:p}:{profile:CreatorProfile}){
 const [items,user,allPodcasts]=await Promise.all([publicCreatorItems(p.slug).catch(()=>null),verifiedUser().catch(()=>null),fetchPublishedContent({format:"podcast",limit:100})]);
 const ids=new Set((items||[]).filter(i=>i.kind==="episode").map(i=>i.id));
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(allPodcasts)).filter(x=>ids.has(x.id)||x.creatorSlug===p.slug||(p.slug==="coach-t"&&x.coachT&&!x.id.startsWith("demo-")));
 const episodeIds=new Set(episodes.filter(e=>e.audioUrl||e.player).map(e=>e.id));
 const photo=publicAvatar(p.avatar_url);const website=publicHttps(p.website);const coach=p.slug==="coach-t";
 const playable=episodes.find(canPlayEpisode)||episodes[0];
 const listed=episodes.filter(e=>episodeIds.has(e.id)||!ids.has(e.id));
 const external=(items||[]).filter(i=>i.kind==="episode"&&!episodeIds.has(i.id));
 const [likes,subscription]:[Record<string,EngagementState>,EngagementState]=await Promise.all([episodeLikeStates(listed.map(e=>e.id),user?.id).catch(()=>({})),creatorSubscriberState(p.slug,user?.id).catch(()=>({count:null,active:false}))]);
 return <div className="bg-[#11111c] !text-white"><main className="mx-auto max-w-7xl space-y-6 px-4 py-5 sm:px-6 lg:px-8">
  <TrackPageView eventName="page_view" metadata={{surface:"creator_profile",creator:p.slug}}/>
  <div className="flex flex-wrap justify-between gap-2"><Link href="/reads/creators" className="text-sm font-bold !text-violet-300">← Creator Network</Link><Link href={"/reads/creators/brand-kit/"+p.slug} className="text-sm font-bold !text-violet-300">Share &amp; media kit →</Link></div>
  <header className="relative isolate grid min-w-0 gap-5 overflow-hidden rounded-[26px] border border-violet-300/25 bg-[radial-gradient(ellipse_at_8%_50%,#633792_0%,#302340_43%,#191826_80%)] p-5 sm:p-8 lg:grid-cols-[210px_1fr] lg:items-center lg:gap-8">
   <div className="relative mx-auto flex h-40 w-40 items-center justify-center rounded-3xl border border-violet-300/50 bg-[#2d2341] shadow-[0_0_40px_#7c3aed45] sm:h-48 sm:w-48">
    {photo?<img src={photo} alt={p.public_name} referrerPolicy="no-referrer" className="h-full w-full rounded-3xl object-contain"/>:<div className="grid h-full w-full place-items-center rounded-3xl bg-violet-900 text-5xl font-black !text-white">{p.public_name[0]}</div>}
   </div>
   <div className="min-w-0"><p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.15em] !text-violet-300"><Mic className="h-4 w-4"/>{p.founding?"Founding Creator Partner":"Creator Partner"}</p><h1 className="mt-2 break-words text-4xl font-black tracking-tight !text-white sm:text-5xl">{p.public_name}</h1><p className="mt-1 text-sm font-bold !text-violet-200">{p.organization}</p>{coach&&<p className="mt-1 text-xs !text-slate-300">{COACH_T.name} · {COACH_T.credentials}</p>}
    <div className="mt-4 flex flex-wrap items-center gap-3"><StudioEngagement kind="subscribe" id={p.slug} initial={subscription}/><CreatorShare url={creatorProfileUrl(p.slug)} title={p.public_name}/>{website&&<a href={website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-white/40 px-4 py-2 text-sm font-bold !text-white"><Globe className="h-4 w-4"/> Website</a>}</div>
    <div className="mt-4 flex flex-wrap gap-3 text-xs !text-slate-300"><span className="inline-flex items-center gap-1.5"><Headphones className="h-4 w-4 text-violet-300"/>{listed.length+external.length} listed episodes</span><span className="inline-flex items-center gap-1.5"><PawPrint className="h-4 w-4 text-violet-300"/>SitGuru Reads &amp; Listens</span></div>
   </div>
  </header>
  <div id="episode" className="scroll-mt-20 space-y-4">
   {playable&&<section className="flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-violet-300/25 bg-[#252237] p-4"><div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-violet-900">{playable.image?<img src={playable.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover"/>:<Headphones className="h-7 w-7 text-white"/>}</div><div className="min-w-0 flex-1"><p className="text-[10px] font-extrabold uppercase tracking-wider !text-violet-300">Featured listen{playable.sponsored?" · Sponsored":""}</p><Link href={playable.href} className="line-clamp-2 text-base font-bold !text-white">{playable.title}</Link><p className="truncate text-xs !text-slate-300">{playable.show}</p></div><StudioPlayButton episode={playable} compact/></section>}
   <StudioEpisodeRail title="On the Mic" description="Browse episodes, listen and show your support." entries={[...listed.map(episode=><StudioEpisodeCard key={episode.id} episode={episode} likes={likes[episode.id]}/>),...external.map(item=><article key={item.id} className="flex min-h-[116px] min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-[#232333] p-3"><Headphones className="h-8 w-8 shrink-0 text-violet-300"/><div className="min-w-0 flex-1"><h3 className="line-clamp-3 text-sm font-bold !text-white">{item.title}</h3><a href={outbound(item.id)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold !text-violet-300">Listen at source <ArrowRight className="h-3.5 w-3.5"/></a></div></article>)]} empty="Approved episodes will appear here when available."/>
  </div>
  <section className="rounded-2xl border border-violet-300/20 bg-[#242133] p-5"><h2 className="text-xl font-extrabold !text-white">The mission</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 !text-slate-300">{p.bio||"Learn more from the creator's official website."}</p>{coach&&<div className="mt-3 flex flex-wrap gap-3">{COACH_T.socials.map(s=><a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="text-sm font-bold !text-violet-300">{s.label} ↗</a>)}</div>}</section>
  {items===null&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Creator listings are temporarily unavailable. Please check back.</p>}
  <div className="grid gap-4 lg:grid-cols-2">{CREATOR_SECTIONS.filter(s=>s.kind!=="episode").map(s=>{const Icon=icons[s.kind];const list=(items||[]).filter(i=>i.kind===s.kind);const label=coach&&s.kind==="product"?"Shop WAVE":coach&&s.kind==="donation"?"Support WAVE":s.label;return <section key={s.kind} id={s.kind} className={"min-w-0 rounded-2xl border p-4 "+s.tone}><h2 className="flex items-center gap-2 text-lg font-extrabold !text-[#0F2744]"><Icon className="h-5 w-5"/>{label}</h2><p className="mt-1 text-xs text-slate-700">{s.description}</p>
   {list.length>0?<div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{list.map(i=><ItemCard item={i} key={i.id}/>)}</div>:items!==null?<p className="mt-3 text-sm text-slate-600">Approved {s.kind==="donation"?"support links":"listings"} will appear here when available.</p>:null}
  </section>})}</div>
  <section className="rounded-xl border border-emerald-200 bg-white p-4"><h2 className="font-bold !text-[#0F2744]">Discover SitGuru</h2><p className="mt-1 text-sm text-slate-700">Find pet care and connect with our community. Creator subscriptions on SitGuru are free; paid exclusives are not active.</p><Link href="/find-care" className="mt-3 inline-flex rounded-full bg-[#166534] px-4 py-2 text-sm font-bold !text-white">Explore pet care</Link></section>
 </main></div>;
}
