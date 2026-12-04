"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Headphones, HeartPulse, Mic, PawPrint, Play, Rss, Users } from "lucide-react";
import { canPlayEpisode, type HomepageEpisode } from "@/lib/reads/homepage-podcast";
import { useHomepagePodcast } from "@/components/reads/HomepagePodcastPlayer";
import { COACH_T } from "@/lib/reads/featured-creator";
import { homepageRecruitmentTopics, podcastRecruitmentHref } from "@/lib/reads/podcast-recruitment-topics";

function Artwork({src,coachT=false}:{src:string|null;coachT?:boolean}) {
  const [failed,setFailed]=useState(false);
  return <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-violet-100 text-violet-800 sm:h-10 sm:w-10">
    {src&&!failed?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={()=>setFailed(true)}/>:
      coachT?<span className="text-xs font-black">CT</span>:<Headphones aria-hidden="true" className="h-5 w-5"/>}
  </span>;
}
const capsule="flex min-h-[49px] w-[210px] shrink-0 snap-start items-center gap-2 rounded-full border border-violet-200 bg-white px-2 py-1 text-left shadow-sm transition hover:border-violet-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 sm:w-[263px] lg:w-[calc((100%-1.5rem)/4)] lg:min-w-[245px]";
export default function HomepageOnTheMic({onTrack}:{onTrack?:(label:string,href:string)=>void}) {
  const [episodes,setEpisodes]=useState<HomepageEpisode[]>([]);
  const [loaded,setLoaded]=useState(false);
  const {episode:active,open}=useHomepagePodcast();
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/reads/homepage-listens",{signal:controller.signal})
      .then(async response=>{if(!response.ok)throw Error("Unavailable");return await response.json() as {episodes:HomepageEpisode[]};})
      .then(value=>{if(!controller.signal.aborted){setEpisodes(value.episodes);setLoaded(true);}})
      .catch(()=>{if(!controller.signal.aborted)setLoaded(true);});
    return ()=>controller.abort();
  },[]);
  return <section aria-labelledby="on-the-mic-heading" className="border-y border-violet-100 bg-gradient-to-r from-[#F5F0FF] via-[#FAF8FF] to-[#F5F0FF] py-2">
    <style>{`@keyframes sitguru-mic-breathe{
      0%,100%{opacity:.72;box-shadow:0 0 0 2px rgba(124,58,237,.10);}
      50%{opacity:1;box-shadow:0 0 0 4px rgba(124,58,237,.18),0 0 12px rgba(124,58,237,.30);}
    }.sitguru-mic-ready{animation:sitguru-mic-breathe 3.8s ease-in-out infinite;}
    @media(prefers-reduced-motion:reduce){.sitguru-mic-ready{animation:none;opacity:1;}}`}</style>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <header className="flex min-h-8 items-center gap-2 sm:gap-4">
        <Mic className="h-5 w-5 shrink-0 text-violet-700" aria-hidden="true"/>
        <h2 id="on-the-mic-heading" className="shrink-0 text-sm font-black !text-slate-950 sm:text-base">On the Mic</h2>
        <p className="hidden min-w-0 flex-1 border-l border-violet-200 pl-3 text-[10px] leading-tight font-medium text-slate-600 min-[520px]:block sm:text-xs">Podcasts from our community — tips, stories, and real talk.</p>
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          <Link href="/reads/partner?type=podcast" onClick={()=>onTrack?.("On the Mic: share your podcast","/reads/partner?type=podcast")} className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-full border border-violet-400 bg-white/70 px-2 text-[10px] font-bold !text-violet-800 sm:px-3 sm:text-xs"><Rss className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>Share Your Podcast</Link>
          <Link href="/reads/podcasts" onClick={()=>onTrack?.("On the Mic: browse podcasts","/reads/podcasts")} className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap text-[11px] font-bold !text-violet-800 sm:text-xs"><span className="hidden sm:inline">Explore</span><ArrowRight aria-label="Explore podcasts" className="h-4 w-4"/></Link>
        </div>
      </header>
      <div aria-label="Featured podcasts and creator opportunities" className="flex snap-x gap-2 overflow-x-auto px-1 pb-1 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {loaded&&!episodes.some(item=>item.coachT)&&<Link href={COACH_T.href} onClick={()=>onTrack?.("On the Mic: Coach T spotlight",COACH_T.href)} className={capsule}>
          <Artwork src={COACH_T.avatar} coachT/><span className="min-w-0 flex-1"><span className="block text-[12px] font-black leading-[14px] !text-slate-950">Women Achieving Victory</span><span className="block text-[10px] font-semibold leading-3 text-violet-700">Coach T · Coming soon</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-violet-700"/>
        </Link>}
        {!loaded&&<p className="flex min-h-[49px] items-center text-xs text-violet-800" role="status">Discover our podcast community…</p>}
        {episodes.map(item=>{
          const inner=<><Artwork key={item.image||item.id} src={item.coachT?COACH_T.avatar:item.image} coachT={item.coachT}/><span className="min-w-0 flex-1">
            <span className="line-clamp-2 break-words text-[12px] font-black leading-[13px] !text-slate-950" title={item.show}>{item.show}</span>
            <span className="block truncate text-[10px] font-semibold leading-3 text-violet-700">{[item.coachT?"Coach T":"",item.sponsored?"Sponsored":item.newEpisode?"NEW":item.featured?"Featured":"",item.duration?Math.max(1,Math.round(item.duration/60))+" min":""].filter(Boolean).join(" · ")||item.title}</span>
          </span><span className={"grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-600 text-white "+(canPlayEpisode(item)&&active?.id!==item.id?"sitguru-mic-ready":"")} >{canPlayEpisode(item)?<Play className="h-3.5 w-3.5 fill-current" aria-hidden="true"/>:<ArrowRight className="h-4 w-4" aria-hidden="true"/>}</span></>;
          return canPlayEpisode(item)?<button key={item.id} type="button" className={capsule} aria-label={"Open player for "+item.show+": "+item.title} onClick={()=>{open(item);onTrack?.("On the Mic: open player",item.href);}}>{inner}</button>:<Link key={item.id} className={capsule} href={item.href} onClick={()=>onTrack?.("On the Mic: episode",item.href)} aria-label={"View "+item.title}>{inner}</Link>;
        })}
        {loaded&&homepageRecruitmentTopics(episodes).map(topic=>{
          const href=podcastRecruitmentHref(topic);
          const Icon=topic.slug==="pet-wellness"?HeartPulse:topic.slug==="training-behavior"?PawPrint:topic.slug==="inside-the-pack"?Users:Mic;
          return <Link key={topic.slug} href={href} aria-label={"Share your podcast in "+topic.label} onClick={()=>onTrack?.("On the Mic: recruit "+topic.slug,href)} className={capsule+" border-dashed"}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700 sm:h-10 sm:w-10"><Icon aria-hidden="true" className="h-5 w-5"/></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[12px] font-black leading-[14px] !text-slate-950" title={topic.label}>{topic.label}</span><span className="block text-[10px] font-semibold leading-3 text-violet-700">Future creator</span></span>
            <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-violet-700"/>
          </Link>;
        })}
      </div>
    </div>
  </section>;
}
