import Link from "next/link";
import {BookOpen,Headphones,Heart,Search,ArrowRight,Users,PawPrint,Mic,HeartPulse,Stethoscope,Cat,Bone,HandHeart,AudioLines} from "lucide-react";
import StudioEpisodeRail,{StudioPlayButton} from "@/components/reads/StudioEpisodeRail";
import StudioEpisodeCard from "@/components/reads/StudioEpisodeCard";
import StudioEngagement from "@/components/reads/StudioEngagement";
import {COACH_T} from "@/lib/reads/featured-creator";
import {HOMEPAGE_RECRUITMENT_TOPICS} from "@/lib/reads/podcast-recruitment-topics";
import {READS_PODCAST_HERO_IMAGE} from "@/lib/reads/constants";
import {verifiedUser,publicCreator} from "@/lib/creators/server";
import {episodeLikeStates,creatorSubscriberState} from "@/lib/reads/studio-engagement";
import FormatNavCards from "@/components/reads/FormatNavCards";
import ReadsArtwork from "@/components/reads/ReadsArtwork";
import ContentCard from "@/components/reads/ContentCard";
import ServiceCtas from "@/components/reads/ServiceCtas";
import TeamPickCard from "@/components/reads/TeamPickCard";
import TrackPageView from "@/components/reads/TrackPageView";
import {fetchLandingBundle,fetchPublishedContent} from "@/lib/reads/queries";
import {buildTeamPickRoster} from "@/lib/reads/team-roster";
import {orderHomepageEpisodes,toHomepageEpisodes,canPlayEpisode} from "@/lib/reads/homepage-podcast";
import {READS_DEMO_BANNER} from "@/lib/reads/demo-data";
export const dynamic="force-dynamic";
export default async function ReadsLandingPage(){
 const [data,books,podcasts,user,coach]=await Promise.all([fetchLandingBundle(),fetchPublishedContent({format:"book",limit:8}),fetchPublishedContent({format:"podcast",limit:100}),verifiedUser().catch(()=>null),publicCreator(COACH_T.slug).catch(()=>null)]);
 const episodes=orderHomepageEpisodes(toHomepageEpisodes(podcasts));
 const spotlight=episodes.find(x=>x.coachT&&canPlayEpisode(x))||episodes.find(canPlayEpisode)||episodes[0];
 const [likes,subscription]:[Record<string,{count:number|null;active:boolean}>,{count:number|null;active:boolean}]=await Promise.all([episodeLikeStates(episodes.map(e=>e.id),user?.id).catch(()=>({})),coach?creatorSubscriberState(coach.slug,user?.id).catch(()=>({count:null,active:false})):Promise.resolve({count:null,active:false})]);
 const book=data.bookOfTheMonth||books[0]||null;
 const roster=buildTeamPickRoster(data.team,data.teamPicks).slice(0,5);
 return <>
  <TrackPageView eventName="page_view" metadata={{surface:"landing"}}/>
  {data.isDemo&&<p className="bg-amber-50 p-2 text-center text-xs text-amber-900">{READS_DEMO_BANNER}</p>}
  <div className="bg-[#10101b] !text-white">
   <div className="mx-auto w-full min-w-0 max-w-7xl space-y-7 px-4 py-5 sm:px-6 lg:px-8">
    <section className="relative isolate overflow-hidden rounded-[26px] border border-violet-400/20 bg-[#1b152e]">
     <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_35%,#783bb1_0%,#342148_44%,#141320_80%)]"/>
     <div className="grid min-w-0 items-center lg:grid-cols-[1.04fr_1fr]">
      <div className="relative z-10 px-5 py-7 sm:p-9">
       <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.15em] !text-violet-300"><PawPrint className="h-5 w-5"/>SitGuru Reads &amp; Listens — for pet lovers</p>
       <h1 className="mt-4 text-4xl font-black leading-[1.08] tracking-tight !text-white sm:text-5xl lg:text-[3.15rem]">Discover <span className="!text-[#ff747e]">Pet Podcasts,</span> Pet Parent Stories &amp; Expert Pet Care</h1>
       <p className="mt-4 max-w-lg text-sm leading-6 !text-slate-200">Listen, learn and connect through pet-focused podcasts, trusted books, creator stories and the people who love pets as much as you do.</p>
       <div className="mt-5 flex flex-wrap gap-3">{spotlight?<StudioPlayButton episode={spotlight}/>:<Link href="/reads/podcasts" className="inline-flex items-center gap-2 rounded-full bg-[#c83d50] px-5 py-3 text-sm font-bold !text-white"><Headphones className="h-4 w-4"/>Start listening</Link>}<Link href="/reads/creators" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-bold !text-white hover:bg-white/10"><Users className="h-4 w-4"/>Explore creators</Link></div>
      </div>
      <div className="relative isolate flex min-h-[245px] items-end justify-center overflow-hidden p-4 sm:min-h-[310px] lg:self-stretch lg:p-6">
       <img src={READS_PODCAST_HERO_IMAGE} alt="Pet-friendly podcast studio" className="absolute inset-0 -z-20 h-full w-full object-cover object-center"/>
       <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#171321] via-transparent to-[#241735]/20 lg:bg-gradient-to-r lg:from-[#21172e] lg:via-transparent lg:to-[#21172e]/15"/>
       <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full border border-violet-300/40 bg-[#242033]/90 px-3 py-2 text-xs font-bold !text-violet-100"><PawPrint className="h-4 w-4"/>Pet Reads &amp; Listens</div>
       {spotlight&&<div className="relative flex w-full max-w-md items-center gap-3 rounded-2xl border border-violet-300/40 bg-[#242033]/95 p-3 shadow-xl"><div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-violet-900">{spotlight.image?<img src={spotlight.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover"/>:<Headphones className="h-6 w-6 text-white"/>}</div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider !text-violet-300">Featured listen{spotlight.sponsored?" · Sponsored":""}</p><Link href={spotlight.href} className="line-clamp-2 text-sm font-bold !text-white">{spotlight.title}</Link><p className="truncate text-xs !text-slate-300">{spotlight.show}</p></div><StudioPlayButton episode={spotlight} compact/></div>}
      </div>
     </div>
    </section>
    <form action="/reads/search" className="flex min-w-0 items-center gap-2 rounded-full border border-white/15 bg-[#242334] p-1.5 pl-4"><Search className="h-5 w-5 shrink-0 text-violet-300"/><label htmlFor="reads-hub-search" className="sr-only">Search Reads &amp; Listens</label><input id="reads-hub-search" name="q" className="min-w-0 flex-1 bg-transparent text-sm !text-white outline-none placeholder:!text-slate-400" placeholder="Search books, podcasts, videos and more…"/><button type="submit" className="rounded-full bg-violet-700 px-4 py-2 text-sm font-bold !text-white">Search</button></form>
    <StudioEpisodeRail title="Featured Episodes" description="Fresh conversations, pet care insights and inspiring stories." entries={episodes.map(episode=><StudioEpisodeCard key={episode.id} episode={episode} likes={likes[episode.id]}/>)} href="/reads/podcasts"/>
    {coach&&<section className="relative grid min-w-0 gap-4 overflow-hidden rounded-2xl border border-violet-300/20 bg-[radial-gradient(ellipse_at_0%_50%,#59338d_0%,#2d223c_35%,#1c1929_78%)] p-5 sm:grid-cols-[144px_1fr] sm:items-center lg:grid-cols-[190px_1fr_auto] sm:gap-6 sm:p-6">
     <img src={COACH_T.avatar} alt="Coach T / WAVE official creator artwork" className="mx-auto h-36 w-36 rounded-2xl border border-violet-300/40 bg-[#2d223c] object-contain sm:h-40 sm:w-40"/>
     <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[.16em] !text-violet-300">Creator spotlight · Founding partner</p><h2 className="mt-1 text-3xl font-black !text-white">{coach.public_name}</h2><p className="mt-1 text-xs font-bold !text-violet-200">{coach.organization}</p><p className="mt-2 line-clamp-3 text-sm leading-6 !text-slate-300">{coach.bio||COACH_T.mission}</p><div className="mt-4 flex flex-wrap items-center gap-3"><StudioEngagement kind="subscribe" id={coach.slug} initial={subscription}/><Link href={COACH_T.href+"#episode"} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-bold !text-white hover:bg-white/10">View episodes <ArrowRight className="h-4 w-4"/></Link></div></div>
     <div className="flex items-center justify-center gap-3 border-t border-white/15 pt-3 lg:flex-col lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0"><Headphones className="h-7 w-7 text-violet-300"/><span className="text-2xl font-black !text-white">{episodes.filter(e=>e.coachT).length}</span><span className="text-xs !text-slate-300">Featured episodes</span></div>
    </section>}
    <section>
     <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="border-l-4 border-[#ff747e] pl-3"><h2 className="text-xl font-extrabold !text-white sm:text-2xl">Explore Shows &amp; Categories</h2><p className="mt-1 text-xs !text-slate-300 sm:text-sm">Discover SitGuru’s podcast categories.</p></div><Link href="/reads/podcasts" className="text-xs font-bold !text-violet-300">View all podcasts →</Link></div>
     <div data-reads-scroll-rail className="flex min-w-0 snap-x gap-2 overflow-x-auto pb-2 lg:grid lg:grid-cols-8">
      {[{slug:"official",label:"SitGuru Originals",href:"/reads/podcasts?segment=original",Icon:Mic},...HOMEPAGE_RECRUITMENT_TOPICS.map((t,index)=>({slug:t.slug,label:t.label,href:"/reads/podcasts/category/"+t.slug,Icon:[HeartPulse,PawPrint,Users,Stethoscope,Cat,Bone,HandHeart][index]||Mic}))].map(({slug,label,href,Icon},index)=>{
       const art=episodes.find(e=>e.topicSlug===slug&&e.image)?.image;
       const colors=["#634192","#23665f","#285685","#563f87","#256a72","#88513b","#76612d","#843b66"];
       return <Link key={slug} href={href} className="relative isolate flex h-36 w-32 shrink-0 snap-start flex-col justify-end overflow-hidden rounded-xl border border-white/15 p-3 transition hover:border-violet-300 lg:w-auto" style={{backgroundColor:colors[index%colors.length]}}>{art&&<img src={art} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 -z-10 h-full w-full object-cover"/>}<span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/25 to-transparent"/><Icon aria-hidden="true" className="mb-2 h-6 w-6 text-white"/><span className="text-sm font-bold leading-tight !text-white">{label}</span><span className="mt-1 text-[10px] !text-slate-200">Explore →</span></Link>;
      })}
     </div>
    </section>
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-gradient-to-r from-[#5936a7] via-[#4c286e] to-[#ae395a] p-5 sm:p-6"><div className="min-w-0 flex-1"><h2 className="flex items-center gap-2 text-xl font-black !text-white"><PawPrint className="h-6 w-6"/>Join the SitGuru community</h2><p className="mt-1 text-sm !text-slate-100">Discover pet care, share your passion and connect with our pack.</p></div><AudioLines className="hidden h-10 w-10 text-violet-200 sm:block"/><Link href="/reads/partner" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-bold !text-[#522d81]">Become a creator partner <ArrowRight className="h-4 w-4"/></Link></section>
   </div>
  </div>
  <div className="bg-[#F8FAF9] text-[#0F2744]"><div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
   <section><h2 className="mb-2 text-lg font-extrabold !text-[#0F2744]">More from Reads &amp; Listens</h2><FormatNavCards/></section>
   <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
    <section className="min-w-0"><h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold !text-[#0F2744]"><BookOpen className="h-5 w-5 text-[#166534]"/>Featured Reading</h2>
     {book?<article className="flex min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4"><ReadsArtwork item={book} className="h-32 w-20 sm:h-36 sm:w-24"/><div className="min-w-0 flex-1"><h3 className="font-extrabold !text-[#0F2744]">{book.title}</h3><p className="mt-1 text-xs font-semibold text-slate-600">{book.book?.author_name}</p><p className="mt-2 line-clamp-3 text-sm leading-5 text-slate-600">{book.editorial_summary||book.description}</p><Link href={"/reads/books/"+encodeURIComponent(book.slug)} className="mt-3 inline-flex text-xs font-bold !text-[#166534]">View recommendation →</Link></div></article>:<p className="rounded-xl border bg-white p-4 text-sm text-slate-600">New books appear after editorial review.</p>}
    </section>
    <section className="min-w-0"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="flex min-w-0 items-center gap-2 text-lg font-extrabold !text-[#0F2744]"><Heart className="h-5 w-5 text-[#166534]"/>Our Team Picks</h2><Link href="/reads/team-picks" className="text-xs font-bold !text-[#166534]">View all →</Link></div><div data-reads-team-grid className="grid min-w-0 w-full grid-cols-5 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-sm sm:gap-3 sm:p-4">{roster.map(x=><div key={x.member.id} data-reads-team-card className="min-w-0"><TeamPickCard member={x.member} pick={x.pick} compact facing/></div>)}</div></section>
   </div>
   {([["More Reading",books.filter(x=>x.id!==book?.id),"/reads/books"],["Magazines",data.magazines,"/reads/magazines"],["Watch & Learn",data.videos,"/reads/videos"]] as const).filter(([,rows])=>rows.length>0).map(([heading,rows,href])=><section key={href}><div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-extrabold !text-[#0F2744]">{heading}</h2><Link href={href} className="text-xs font-bold !text-[#166534]">View all →</Link></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{rows.slice(0,4).map(item=><ContentCard key={item.id} item={item} compact variant={item.content_type==="video"?"episode":"cover"}/>)}</div></section>)}
   <section><h2 className="mb-2 text-lg font-extrabold !text-[#0F2744]">Explore by Topic</h2><div className="flex flex-wrap gap-2">{data.topics.map(topic=><Link key={topic.id} href={"/reads/topics/"+encodeURIComponent(topic.slug)} className="rounded-full border border-[#CFE6D5] bg-white px-3 py-2 text-xs font-bold !text-[#166534]">{topic.name}</Link>)}</div></section>
   <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#166534] p-4 text-white"><div><h2 className="text-lg font-extrabold !text-white">Share your passion with our pack.</h2><p className="mt-1 text-sm !text-[#E6F3EA]">Authors, publishers, podcasters and pet experts — grow with our community.</p></div><Link href="/reads/partner" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold !text-[#166534]">Become a Featured Partner <ArrowRight className="h-4 w-4"/></Link></section>
   <ServiceCtas source="reads_landing"/>
  </div></div>
 </>;
}
