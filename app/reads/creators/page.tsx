import Link from "next/link";
import type {Metadata} from "next";
import {ArrowRight,AudioLines,BookOpen,CalendarDays,Headphones,HeartHandshake,Mic,PawPrint,ShoppingBag,Video} from "lucide-react";
import {publicCreators,verifiedUser} from "@/lib/creators/server";
import {publicAvatar,CREATOR_SECTIONS,type CreatorProfile} from "@/lib/creators/model";
import {COACH_T} from "@/lib/reads/featured-creator";
import {READS_PODCAST_HERO_IMAGE} from "@/lib/reads/constants";
import {fetchPublishedContent} from "@/lib/reads/queries";
import {canPlayEpisode,orderHomepageEpisodes,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import {creatorSubscriberState,episodeLikeStates,type EngagementState} from "@/lib/reads/studio-engagement";
import StudioEngagement from "@/components/reads/StudioEngagement";
import {StudioPlayButton} from "@/components/reads/StudioEpisodeRail";
import TrackPageView from "@/components/reads/TrackPageView";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Creator Network | SitGuru Reads & Listens",description:"Meet the voices behind the pack. Discover creators, books, conversations and community experiences.",alternates:{canonical:"https://www.sitguru.com/reads/creators"}};
const primary="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 text-center text-sm font-bold !text-white hover:bg-violet-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-300";
const secondary="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-full border border-white/50 px-5 py-2.5 text-center text-sm font-bold !text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-300";
const sectionIcons={episode:Mic,book:BookOpen,video:Video,product:ShoppingBag,event:CalendarDays,donation:HeartHandshake};
const sectionColors={episode:"bg-violet-100 text-violet-800",book:"bg-sky-100 text-sky-800",video:"bg-rose-100 text-rose-800",product:"bg-amber-100 text-amber-800",event:"bg-emerald-100 text-emerald-800",donation:"bg-fuchsia-100 text-fuchsia-800"};
const sectionLinks={episode:"/reads/partner?type=podcast",book:"/reads/partner",video:"/reads/partner",product:"/reads/partner",event:"/reads/partner",donation:"/reads/partner"};
function profileHref(p:CreatorProfile){return "/reads/creators/"+encodeURIComponent(p.slug);}
function countLabel(n:number|null){return n===null?"—":n.toLocaleString("en-US");}
function Avatar({profile,className=""}:{profile:CreatorProfile;className?:string}){
 const image=publicAvatar(profile.avatar_url)||(profile.slug===COACH_T.slug?COACH_T.avatar:null);
 return <div className={"relative isolate grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-violet-100 to-violet-300 "+className}>
  {image?<img src={image} alt={profile.public_name} referrerPolicy="no-referrer" className={"absolute inset-0 h-full w-full "+(profile.slug===COACH_T.slug?"object-contain":"object-cover")}/>:<span className="text-3xl font-black !text-violet-900">{profile.public_name.slice(0,1).toUpperCase()}</span>}
 </div>;
}
export default async function Creators(){
 const [rows,user,podcasts]=await Promise.all([publicCreators().catch(()=>null),verifiedUser().catch(()=>null),fetchPublishedContent({format:"podcast",limit:100}).catch(()=>[])]);
 const creators=rows||[];
 const states:Record<string,EngagementState>={};
 // Bound request concurrency for larger creator directories.
 for(let i=0;i<creators.length;i+=8){
  const batch=creators.slice(i,i+8);
  const counts=await Promise.all(batch.map(p=>creatorSubscriberState(p.slug,user?.id).catch(()=>({count:null,active:false}))));
  batch.forEach((p,index)=>{states[p.slug]=counts[index];});
 }
 const featured=creators.find(p=>p.slug===COACH_T.slug)||creators.find(p=>p.founding)||creators[0];
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(podcasts));
 const episode=episodes.find(e=>featured&&(e.creatorSlug===featured.slug||(featured.slug===COACH_T.slug&&e.coachT))&&canPlayEpisode(e))||episodes.find(canPlayEpisode)||episodes[0];
 const likes:Record<string,EngagementState>=episode?await episodeLikeStates([episode.id],user?.id).catch(()=>({} as Record<string,EngagementState>)):{};
 const totalSubscriptions=rows!==null&&creators.every(p=>states[p.slug].count!==null)?creators.reduce((n,p)=>n+(states[p.slug].count||0),0):null;
 const stats=[{label:"Listed creators",value:rows===null?null:creators.length},{label:"Subscriptions",value:totalSubscriptions},{label:"Founding partners",value:rows===null?null:creators.filter(p=>p.founding).length}];
 const contentSections=[...CREATOR_SECTIONS].sort((a,b)=>["episode","book","video","product","event","donation"].indexOf(a.kind)-["episode","book","video","product","event","donation"].indexOf(b.kind));
 return <div data-creator-network className="w-full min-w-0 bg-[#faf9fc]">
  <TrackPageView eventName="page_view" metadata={{surface:"creator_network"}}/>
  <header className="relative isolate overflow-hidden bg-[#111014] !text-white">
   <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_88%_25%,#35213f_0%,transparent_45%)]"/>
   <div className="mx-auto grid w-full min-w-0 max-w-7xl items-center gap-7 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:px-10 lg:py-14">
    <div className="min-w-0">
     <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.18em] !text-violet-300"><PawPrint aria-hidden="true" className="h-5 w-5 shrink-0"/>SitGuru Reads &amp; Listens</p>
     <h1 data-creator-network-headline className="mt-4 font-serif text-4xl font-black leading-[1.04] tracking-tight !text-white sm:text-5xl lg:text-6xl">Meet the SitGuru <span className="!text-violet-200">Creator Network</span></h1>
     <p className="mt-4 max-w-lg text-base leading-7 !text-slate-200">Discover inspiring creators, conversations, books, products and community experiences for pet lovers and the people who care for them.</p>
     <div className="mt-6 grid min-w-0 gap-3 sm:flex sm:flex-wrap"><Link href="#creator-directory" className={primary}>Explore creators <ArrowRight className="h-4 w-4 shrink-0"/></Link><Link href="/reads/partner" className={secondary}>Become a creator</Link><Link href="/reads/creators/sign-in" className="inline-flex min-h-11 items-center justify-center text-sm font-bold !text-violet-300 underline-offset-4 hover:underline">Creator sign in</Link></div>
     <dl className="mt-7 grid min-w-0 grid-cols-3 divide-x divide-white/15">
      {stats.map((s,i)=><div key={s.label} className={"min-w-0 "+(i?"px-2 sm:px-4":"pr-2 sm:pr-4")}><dt className="break-words text-xs leading-5 !text-slate-300">{s.label}</dt><dd className="mt-1 break-words text-xl font-black tabular-nums !text-white sm:text-2xl">{countLabel(s.value)}</dd></div>)}
     </dl>
    </div>
    <div data-creator-network-collage className="grid min-w-0 items-center gap-3 sm:gap-4">
     <div className="relative min-w-0 overflow-hidden rounded-[48%_48%_42%_42%] border border-violet-400/30 bg-[#33213f]" data-creator-network-pet>
      <img src={READS_PODCAST_HERO_IMAGE} alt="Pet-friendly podcast studio" className="absolute inset-0 h-full w-full object-cover"/>
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-violet-950/25 to-transparent"/>
     </div>
     <div className="min-w-0 space-y-3 sm:space-y-4">
      {episode?<div className="rounded-2xl border border-white/15 bg-[#242328] p-3 shadow-xl sm:p-4">
       <div className="flex min-w-0 items-center gap-2"><div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-violet-900">{episode.image?<img src={episode.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover"/>:<Headphones className="h-6 w-6 text-white"/>}</div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider !text-violet-300">Featured listen{episode.sponsored?" · Sponsored":""}</p><Link href={episode.href} className="line-clamp-2 break-words text-sm font-bold !text-white">{episode.title}</Link><p className="line-clamp-1 text-xs !text-slate-300">{episode.show}</p></div></div>
       <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><AudioLines aria-hidden="true" className="h-6 w-8 shrink-0 text-violet-300"/><StudioPlayButton episode={episode} compact/><StudioEngagement kind="like" id={episode.id} initial={likes[episode.id]||{count:null,active:false}}/></div>
      </div>:<Link href="/reads/podcasts" className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/15 bg-[#242328] p-4 !text-white"><Headphones className="h-7 w-7 shrink-0 text-violet-300"/><span className="text-sm font-bold">Discover On the Mic</span></Link>}
      {featured&&<Link data-creator-network-portrait href={profileHref(featured)} className="mx-auto block w-full max-w-[176px] rounded-[5rem] focus-visible:outline focus-visible:outline-violet-300"><Avatar profile={featured} className="aspect-[4/5] w-full rounded-[5rem] border-2 border-violet-400 bg-[#3b2650]"/><div aria-hidden="true" className="mx-auto mt-2 h-2 w-16 rounded-full bg-violet-400/80"/></Link>}
     </div>
     {featured&&<Link data-creator-network-feature href={profileHref(featured)} className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/15 bg-[#242328] p-3 shadow-xl sm:p-4"><Avatar profile={featured} className="h-12 w-12 rounded-full"/><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider !text-violet-300">Featured creator</p><p className="break-words text-sm font-extrabold !text-white">{featured.public_name}</p><p className="line-clamp-1 text-xs !text-slate-300">{featured.organization}</p></div><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-600 !text-white"><ArrowRight className="h-5 w-5"/></span></Link>}
    </div>
   </div>
  </header>
  <div className="mx-auto w-full min-w-0 max-w-7xl space-y-9 px-4 py-7 sm:px-6 sm:py-10 lg:px-10">
   <section id="creator-directory" className="scroll-mt-24">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h2 className="text-2xl font-black tracking-tight !text-[#18151e] sm:text-3xl">Featured Creators</h2><div aria-hidden="true" className="mt-2 h-1 w-24 rounded-full bg-gradient-to-r from-violet-600 to-violet-100"/></div><AudioLines aria-hidden="true" className="h-8 w-16 text-violet-600"/></div>
    {rows===null?<p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm !text-amber-900">The creator directory is temporarily unavailable. <Link href={COACH_T.href} className="font-bold underline">Meet Coach T</Link>.</p>:!creators.length?<p className="rounded-xl border border-violet-100 bg-white p-5 text-sm !text-slate-700">New creators are coming soon.</p>:<div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
     {creators.map(p=><article key={p.slug} className="min-w-0 rounded-2xl border border-violet-100 bg-white p-4 shadow-sm">
      <Link href={profileHref(p)} className="grid min-w-0 grid-cols-[76px_minmax(0,1fr)] items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-violet-600 sm:grid-cols-[100px_minmax(0,1fr)]">
       <Avatar profile={p} className="h-24 w-[76px] rounded-[2.5rem] sm:h-32 sm:w-[100px]"/>
       <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-wider !text-violet-700">{p.founding?"Founding creator partner":"Creator partner"}</p><h3 className="mt-1 break-words text-lg font-black !text-[#18151e]">{p.public_name}</h3><p className="mt-1 line-clamp-2 text-xs !text-slate-600">{p.organization}</p>{p.show_name&&<p className="mt-2 line-clamp-1 text-xs font-semibold !text-violet-700">{p.show_name}</p>}</div>
      </Link>
      <div className="mt-3 border-t border-violet-100 pt-3"><StudioEngagement kind="subscribe" id={p.slug} initial={states[p.slug]} theme="light"/><Link href={profileHref(p)} className="mt-2 inline-flex min-h-9 items-center gap-1 text-xs font-bold !text-violet-700">Meet creator <ArrowRight className="h-4 w-4 shrink-0"/></Link></div>
     </article>)}
    </div>}
   </section>
   <section>
    <div className="mb-5 grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-end"><div><h2 className="text-2xl font-black tracking-tight !text-[#18151e] sm:text-3xl">Create &amp; Share on SitGuru</h2><div aria-hidden="true" className="mt-2 h-1 w-24 rounded-full bg-gradient-to-r from-violet-600 to-violet-100"/></div><p className="text-sm leading-6 !text-slate-700">Bring your expertise, stories and ideas to the community. Creators can share approved audio, books, videos, products and experiences all in one network.</p></div>
    <div className="grid min-w-0 grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
     {contentSections.map(s=>{const Icon=sectionIcons[s.kind];const href=sectionLinks[s.kind];return <Link key={s.kind} href={href} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-violet-100 bg-[#f5f1fa] p-4 hover:border-violet-400 focus-visible:outline focus-visible:outline-violet-600"><div className="flex items-center justify-between gap-2"><span className={"grid h-9 w-9 shrink-0 place-items-center rounded-lg "+sectionColors[s.kind]}><Icon className="h-5 w-5"/></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-violet-700"/></div><span className="break-words text-sm font-extrabold !text-[#18151e]">{s.label}</span><span className="text-xs leading-5 !text-slate-700">{s.description}</span></Link>})}
    </div>
   </section>
   <section className="grid min-w-0 gap-4 rounded-2xl border border-violet-100 bg-white p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
    <div className="min-w-0"><h2 className="text-xl font-black !text-[#18151e]">Share your voice with the pack.</h2><p className="mt-2 max-w-xl text-sm leading-6 !text-slate-700">Join the SitGuru Creator Network. Submit your work for editorial review, or sign in to manage your existing creator partnership.</p></div>
    <div className="grid min-w-0 gap-2"><Link href="/reads/partner" className={primary}>Become a creator <ArrowRight className="h-4 w-4 shrink-0"/></Link><Link href="/reads/creators/sign-in" className="inline-flex min-h-11 items-center justify-center rounded-full border border-violet-200 px-4 py-2 text-sm font-bold !text-violet-700">Creator sign in</Link></div>
   </section>
  </div>
 </div>;
}
