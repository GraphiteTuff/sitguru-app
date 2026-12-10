import Link from "next/link";
import {Headphones,ArrowRight,ChevronDown,PawPrint,Mic,HeartPulse,Stethoscope,Cat,Bone,HeartHandshake,Users,AudioLines} from "lucide-react";
import ReadsBrowseControls from "@/components/reads/ReadsBrowseControls";
import StudioEpisodeRail,{StudioPlayButton} from "@/components/reads/StudioEpisodeRail";
import StudioEpisodeCard from "@/components/reads/StudioEpisodeCard";
import StudioEngagement from "@/components/reads/StudioEngagement";
import TrackPageView from "@/components/reads/TrackPageView";
import {READS_CATEGORY_CONFIG} from "@/lib/reads/category-config";
import {READS_PODCAST_HERO_IMAGE} from "@/lib/reads/constants";
import {COACH_T} from "@/lib/reads/featured-creator";
import {publicCreators,verifiedUser} from "@/lib/creators/server";
import {publicAvatar} from "@/lib/creators/model";
import {creatorSubscriberState,episodeLikeStates,type EngagementState} from "@/lib/reads/studio-engagement";
import {canPlayEpisode,orderHomepageEpisodes,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import {PODCAST_RECRUITMENT_TOPICS,podcastRecruitmentHref} from "@/lib/reads/podcast-recruitment-topics";
import type {ReadsContentDetail,ReadsTopic} from "@/lib/reads/types";

const categoryIcons=[HeartPulse,PawPrint,Users,Stethoscope,Cat,Bone,HeartHandshake,PawPrint,HeartPulse,Mic,PawPrint,HeartHandshake,Users];
const categoryColors=["#23665f","#285685","#563f87","#256a72","#88513b","#76612d","#843b66"];
const outline="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-bold !text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-violet-300";

export default async function PodcastsListenShell({items,topics,searchParams,featured,spotlight}:{items:ReadsContentDetail[];topics:ReadsTopic[];searchParams?:Record<string,string|undefined>;featured:ReadsContentDetail[];spotlight:ReadsContentDetail|null}){
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(items));
 const catalog=new Map(items.map(item=>[item.id,item]));
 const shows=new Map<string,typeof episodes>();
 for(const episode of episodes){
  const key=episode.show.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
  const group=shows.get(key);
  if(group)group.push(episode);else shows.set(key,[episode]);
 }
 const filtered=Object.values(searchParams||{}).some(Boolean);
 const featuredIds=new Set(featured.map(x=>x.id));
 const main=episodes.find(x=>x.coachT&&canPlayEpisode(x))||episodes.find(x=>x.id===spotlight?.id&&canPlayEpisode(x))||episodes.find(canPlayEpisode)||episodes[0];
 const picks=episodes.filter(x=>featuredIds.has(x.id));
 const config={...READS_CATEGORY_CONFIG.podcasts,filters:[{label:"New Episodes",param:"new",value:"1"},...READS_CATEGORY_CONFIG.podcasts.filters]};
 const [user,creators]=await Promise.all([verifiedUser().catch(()=>null),publicCreators().catch(()=>[])]);
 const creatorMap=new Map(creators.map(c=>[c.slug,c]));
 const coach=creatorMap.get(COACH_T.slug);
 const featuredCreator=!filtered?(coach||creators[0]):undefined;
 // Use the same verified account and persisted engagement as the hub and creator pages.
 const likes:Record<string,EngagementState>={};
 const ids=episodes.map(e=>e.id);
 for(let offset=0;offset<ids.length;offset+=100){
  Object.assign(likes,await episodeLikeStates(ids.slice(offset,offset+100),user?.id).catch(()=>({})));
 }
 const subscription=featuredCreator?await creatorSubscriberState(featuredCreator.slug,user?.id).catch(()=>({count:null,active:false})):null;
 const card=(episode:typeof episodes[number])=><StudioEpisodeCard key={episode.id} episode={episode} likes={likes[episode.id]} disclosureLabel={catalog.get(episode.id)?.disclosure_label}/>;
 return <div className="bg-[#10101b] !text-white">
  <TrackPageView eventName="page_view" contentType="podcast" metadata={{surface:"podcasts_listen"}}/>
  <main className="mx-auto w-full min-w-0 max-w-7xl space-y-7 px-4 py-5 sm:px-6 lg:px-8">
   <section className="relative isolate overflow-hidden rounded-[26px] border border-violet-400/20 bg-[#1b152e]">
    <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_35%,#783bb1_0%,#342148_44%,#141320_80%)]"/>
    <div className="grid min-w-0 items-center lg:grid-cols-[1.04fr_1fr]">
     <div className="px-5 py-7 sm:p-9">
      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider !text-violet-300"><PawPrint className="h-5 w-5"/>SitGuru Reads &amp; Listens</p>
      <h1 className="mt-3 text-4xl font-black leading-tight tracking-tight !text-white sm:text-5xl">On the Mic <span className="!text-[#ff747e]">with SitGuru</span></h1>
      <p className="mt-3 max-w-lg text-sm leading-6 !text-slate-200 sm:text-base">Real voices. Inspiring stories. Meaningful connections. Discover pet-care podcasts and conversations from our community.</p>
      <div className="mt-5 flex flex-wrap gap-3">{main&&<StudioPlayButton episode={main}/>}<Link href="/reads/creators" className={outline}><Users className="h-4 w-4"/>Explore creators</Link></div>
      <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold !text-violet-200"><span>{shows.size} {shows.size===1?"show":"shows"}</span><span>{episodes.length} {episodes.length===1?"episode":"episodes"}</span>{filtered&&<span>Matching your filters</span>}</p>
     </div>
     <div className="relative isolate flex min-h-[225px] items-end justify-center overflow-hidden p-4 sm:min-h-[285px] lg:self-stretch lg:p-6">
      <img src={READS_PODCAST_HERO_IMAGE} alt="Pet-friendly podcast studio" className="absolute inset-0 -z-20 h-full w-full object-cover object-center"/>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#171321] via-transparent to-[#241735]/20 lg:bg-gradient-to-r lg:from-[#21172e] lg:via-transparent lg:to-[#21172e]/15"/>
      <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full border border-violet-300/40 bg-[#242033]/90 px-3 py-2 text-xs font-bold !text-violet-100"><Mic className="h-4 w-4"/>On the Mic</div>
      {main&&<div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-violet-300/40 bg-[#242033]/95 p-3 shadow-xl"><div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-violet-900">{main.image?<img src={main.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover"/>:<Headphones className="h-6 w-6 text-white"/>}</div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider !text-violet-300">Featured listen{main.sponsored?" · Sponsored":""}</p><Link href={main.href} className="line-clamp-2 text-sm font-bold !text-white">{main.title}</Link><p className="truncate text-xs !text-slate-300">{main.show}</p></div><StudioPlayButton episode={main} compact/></div>}
     </div>
    </div>
   </section>
   <ReadsBrowseControls config={config} searchParams={searchParams} podcast studio/>
   {!filtered&&episodes.length>0&&<StudioEpisodeRail title="Featured Episodes" description="Swipe to discover your next listen." entries={(picks.length?picks:episodes.slice(0,8)).map(card)}/>}
   {featuredCreator&&subscription&&<section className="grid min-w-0 gap-4 rounded-2xl border border-violet-300/20 bg-[radial-gradient(ellipse_at_0%_50%,#59338d_0%,#2d223c_35%,#1c1929_78%)] p-5 sm:grid-cols-[144px_1fr] sm:items-center sm:gap-6 sm:p-6">
    <div className="mx-auto grid h-36 w-36 place-items-center overflow-hidden rounded-2xl border border-violet-300/40 bg-[#2d223c]">{publicAvatar(featuredCreator.avatar_url)||featuredCreator.slug===COACH_T.slug?<img src={publicAvatar(featuredCreator.avatar_url)||COACH_T.avatar} alt={featuredCreator.public_name} referrerPolicy="no-referrer" className="h-full w-full object-contain"/>:<Mic className="h-12 w-12 text-violet-300"/>}</div>
    <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider !text-violet-300">Creator spotlight{featuredCreator.founding?" · Founding partner":""}</p><h2 className="mt-1 text-3xl font-black !text-white">{featuredCreator.public_name}</h2><p className="mt-1 text-xs font-bold !text-violet-200">{featuredCreator.organization}</p><p className="mt-2 line-clamp-3 text-sm leading-6 !text-slate-300">{featuredCreator.bio}</p><div className="mt-4 flex flex-wrap items-center gap-3"><StudioEngagement kind="subscribe" id={featuredCreator.slug} initial={subscription}/><Link href={"/reads/creators/"+encodeURIComponent(featuredCreator.slug)} className={outline}>View creator <ArrowRight className="h-4 w-4"/></Link></div></div>
   </section>}
   <section id="categories" className="space-y-3">
    <div className="border-l-4 border-[#ff747e] pl-3"><h2 className="text-xl font-extrabold !text-white sm:text-2xl">Explore Shows &amp; Categories</h2><p className="mt-1 text-xs !text-slate-300 sm:text-sm">Find your favorite topics and meet the creators behind them.</p></div>
    <div data-reads-scroll-rail className="flex min-w-0 snap-x gap-2 overflow-x-auto pb-2 lg:grid lg:grid-cols-7">
     {[{slug:"official",label:"SitGuru Originals",href:"/reads/podcasts?segment=original",Icon:Mic},...PODCAST_RECRUITMENT_TOPICS.map((t,index)=>({slug:t.slug,label:t.label,href:"/reads/podcasts/category/"+t.slug,Icon:categoryIcons[index]||Mic}))].map(({slug,label,href,Icon},index)=>{
      const art=episodes.find(e=>e.topicSlug===slug&&e.image)?.image;
      return <Link key={slug} href={href} className="relative isolate flex h-32 w-32 shrink-0 snap-start flex-col justify-end overflow-hidden rounded-xl border border-white/15 p-3 transition hover:border-violet-300 focus-visible:outline focus-visible:outline-violet-300 lg:w-auto" style={{backgroundColor:categoryColors[index%categoryColors.length]}}>{art&&<img src={art} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 -z-10 h-full w-full object-cover"/>}<span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/25 to-transparent"/><Icon aria-hidden="true" className="mb-2 h-6 w-6 text-white"/><span className="text-sm font-bold leading-tight !text-white">{label}</span><span className="mt-1 text-[10px] !text-slate-200">Explore →</span></Link>;
     })}
    </div>
   </section>
   <section aria-labelledby="all-podcasts-heading" className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 border-l-4 border-[#ff747e] pl-3"><h2 id="all-podcasts-heading" className="text-xl font-extrabold !text-white sm:text-2xl">{filtered?"Podcast results":"All Podcasts"}</h2><span className="text-xs !text-slate-300">{shows.size} {shows.size===1?"show":"shows"} · {episodes.length} {episodes.length===1?"episode":"episodes"}</span></div>
    {episodes.length?Array.from(shows,([key,group])=>{
     const first=group[0],slug=first.creatorSlug||(first.coachT?COACH_T.slug:undefined),creator=slug?creatorMap.get(slug):undefined;
     return <details key={key} name="podcast-shows" className="group min-w-0 rounded-xl border border-white/10 bg-[#242133]">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-3 focus-visible:outline focus-visible:outline-violet-300 [&::-webkit-details-marker]:hidden">
       <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-violet-900">{first.image?<img src={first.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover"/>:<Headphones className="h-6 w-6 text-violet-200"/>}</span>
       <span className="min-w-0 flex-1"><span className="block break-words text-base font-bold !text-white">{first.show}</span><span className="text-xs !text-violet-200">{group.length} {group.length===1?"episode":"episodes"}</span></span><ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-violet-300 group-open:rotate-180"/>
      </summary>
      <div className="space-y-3 border-t border-white/10 p-3">{creator&&<Link href={"/reads/creators/"+encodeURIComponent(creator.slug)} className="inline-flex items-center gap-2 text-sm font-bold !text-violet-300">Visit {creator.public_name} <ArrowRight className="h-4 w-4"/></Link>}<StudioEpisodeRail title="Episodes" entries={group.map(card)}/></div>
     </details>;
    }):<p className="rounded-xl border border-dashed border-white/20 bg-[#242133] p-5 text-sm !text-slate-300">{filtered?"No published episodes match these filters.":"New episodes will appear after our creator partners connect approved public content."}</p>}
   </section>
   {topics.length>0&&<section><h2 className="mb-3 text-xl font-bold !text-white">Listen by Topic</h2><div className="flex flex-wrap gap-2">{topics.map(t=><Link key={t.id} href={"/reads/podcasts?topic="+encodeURIComponent(t.slug)} className="rounded-full border border-white/20 bg-[#242133] px-3 py-2 text-xs font-bold !text-violet-200 hover:border-violet-300">{t.name}</Link>)}</div></section>}
   <details className="group rounded-2xl border border-white/10 bg-[#242133] p-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden"><span><span className="block text-lg font-extrabold !text-white">Find a home for your podcast</span><span className="mt-1 block text-sm !text-slate-300">Choose your category to submit a show for editorial review.</span></span><ChevronDown className="h-5 w-5 shrink-0 text-violet-300 group-open:rotate-180"/></summary><div className="mt-3 grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-3">{PODCAST_RECRUITMENT_TOPICS.map(topic=><Link key={topic.slug} href={podcastRecruitmentHref(topic)} aria-label={"Submit a podcast in "+topic.label} className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#30283e] p-3 hover:border-violet-300"><Headphones className="h-5 w-5 shrink-0 text-violet-300"/><span className="min-w-0 flex-1"><span className="block text-sm font-bold !text-white">{topic.label}</span><span className="mt-1 block text-xs leading-4 !text-slate-300">{topic.description}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-violet-300"/></Link>)}</div></details>
   <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-gradient-to-r from-[#5936a7] via-[#4c286e] to-[#ae395a] p-5 sm:p-6"><div className="min-w-0 flex-1"><h2 className="flex items-center gap-2 text-xl font-black !text-white"><PawPrint className="h-6 w-6"/>Share your voice with the pack</h2><p className="mt-1 text-sm !text-slate-100">Host a podcast? Submit your show or public RSS feed for editorial review.</p></div><AudioLines className="hidden h-10 w-10 text-violet-200 sm:block"/><Link href="/reads/partner?type=podcast" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-bold !text-[#522d81]">Share Your Podcast <ArrowRight className="h-4 w-4"/></Link><Link href="/reads/team-picks" className={outline}>Team Picks</Link></section>
  </main>
 </div>;
}
