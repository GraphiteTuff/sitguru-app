"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bone, Cat, ChevronLeft, ChevronRight, Headphones, HeartHandshake, HeartPulse, Mic, PawPrint, Play, Rss, Stethoscope, Users } from "lucide-react";
import { canPlayEpisode, type HomepageEpisode } from "@/lib/reads/homepage-podcast";
import { useHomepagePodcast } from "@/components/reads/HomepagePodcastPlayer";
import { COACH_T } from "@/lib/reads/featured-creator";
import { buildHomepagePodcastRail } from "@/lib/reads/podcast-recruitment-topics";

function Artwork({src,coachT=false}:{src:string|null;coachT?:boolean}) {
  const [failed,setFailed]=useState(false);
  return <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-violet-100 text-violet-800 sm:h-10 sm:w-10">
    {src&&!failed?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={()=>setFailed(true)}/>:
      coachT?<span className="text-xs font-black">CT</span>:<Headphones aria-hidden="true" className="h-5 w-5"/>}
  </span>;
}
const capsule="flex min-h-[49px] w-[224px] shrink-0 snap-start items-center gap-2 rounded-full border border-violet-200 bg-white px-2 py-1 text-left shadow-sm transition hover:border-violet-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 sm:w-[263px] lg:w-[calc((100%_-_1.5rem)/4)] lg:min-w-[245px]";
export default function HomepageOnTheMic({onTrack}:{onTrack?:(label:string,href:string)=>void}) {
  type Feature={category:string;slug:string;name:string;avatar:string|null;episode:HomepageEpisode|null};
  const [features,setFeatures]=useState<Feature[]>([]);
  const railRef=useRef<HTMLDivElement>(null);
  const [episodes,setEpisodes]=useState<HomepageEpisode[]>([]);
  const scrollRail=(direction:number)=>{
    const rail=railRef.current;
    if(!rail)return;
    const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({left:direction*Math.max(200,rail.clientWidth*.8),behavior:reducedMotion?"auto":"smooth"});
  };
  const [loaded,setLoaded]=useState(false);
  const {episode:active,open}=useHomepagePodcast();
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/reads/homepage-listens",{signal:controller.signal})
      .then(async response=>{if(!response.ok)throw Error("Unavailable");return await response.json() as {episodes:HomepageEpisode[];features?:Feature[]};})
      .then(value=>{if(!controller.signal.aborted){setEpisodes(Array.isArray(value.episodes)?value.episodes:[]);setFeatures(value.features||[]);setLoaded(true);}})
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
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Previous podcast cards" onClick={()=>scrollRail(-1)} className="hidden h-8 w-8 shrink-0 place-items-center rounded-full border border-violet-200 bg-white text-violet-700 hover:border-violet-500 focus-visible:outline focus-visible:outline-violet-700 lg:grid"><ChevronLeft className="h-4 w-4" aria-hidden="true"/></button>
        <div ref={railRef} role="region" aria-label="Featured podcasts and creator opportunities" tabIndex={0} className="flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto px-1 pb-1 pt-1.5 focus-visible:outline focus-visible:outline-violet-700 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {!loaded?<p className="flex min-h-[49px] items-center text-xs text-violet-800" role="status">Discover our podcast community…</p>:buildHomepagePodcastRail(episodes.map(e=>({...e,topicSlug:null}))).map(entry=>{
          if(entry.kind==="founding")return <Link key="founding-creator" href={COACH_T.href} onClick={()=>onTrack?.("On the Mic: Coach T spotlight",COACH_T.href)} className={capsule}>
            <Artwork src={COACH_T.avatar} coachT/><span className="min-w-0 flex-1"><span className="block text-[12px] font-black leading-[14px] !text-slate-950">{COACH_T.featureLabel}</span><span className="block text-[10px] font-semibold leading-3 text-violet-700">Coach T · Coming soon</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-violet-700"/>
          </Link>;
          if(entry.kind==="topic"){
            const topic=entry.topic;
            const href="/reads/podcasts/category/"+topic.slug;
            const feature=features.find(f=>f.category===topic.slug);
            const pick=feature?.episode;
            const styles={
              "pet-wellness":{Icon:HeartPulse,tone:"bg-[#DCFCE7] text-[#166534]"},
              "training-behavior":{Icon:PawPrint,tone:"bg-[#DBEAFE] text-[#2563EB]"},
              "inside-the-pack":{Icon:Users,tone:"bg-[#F3E8FF] text-[#7C3AED]"},
              "vet-pet-health":{Icon:Stethoscope,tone:"bg-[#CCFBF1] text-[#0F766E]"},
              "cat-life-care":{Icon:Cat,tone:"bg-[#FFEDD5] text-[#C2410C]"},
              "pet-nutrition":{Icon:Bone,tone:"bg-[#FEF3C7] text-[#A16207]"},
              "rescue-adoption":{Icon:HeartHandshake,tone:"bg-[#FFE4E6] text-[#BE123C]"},
            };
            const style=styles[topic.slug as keyof typeof styles]||{Icon:Mic,tone:"bg-violet-100 text-violet-700"};
            const Icon=style.Icon;
            return <div key={topic.slug} className={capsule}><Link href={href} aria-label={"Explore "+topic.label+" creators"} onClick={()=>onTrack?.("On the Mic: category "+topic.slug,href)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full">
              {feature?.avatar?<Artwork src={feature.avatar}/>:
              <span className={"grid h-9 w-9 shrink-0 place-items-center rounded-full sm:h-10 sm:w-10 "+style.tone}><Icon aria-hidden="true" className="h-5 w-5"/></span>}
              <span className="min-w-0 flex-1"><span className="block truncate text-[12px] font-black leading-[14px] !text-slate-950" title={topic.label}>{topic.label}</span><span className="block text-[10px] font-semibold leading-3 text-violet-700">{feature?.name||"Explore creators"}</span></span>
              </Link>{pick&&canPlayEpisode(pick)?<button type="button" onClick={()=>{open(pick,true);onTrack?.("On the Mic: open player",pick.href);}} aria-label={"Play "+pick.title} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-700 text-white"><Play className="h-4 w-4 fill-current"/></button>:<Link href={href} aria-label={"Browse "+topic.label} className="grid h-11 w-11 place-items-center"><ArrowRight className="h-4 w-4 text-violet-700"/></Link>}</div>;
          }
          const item=entry.episode;
          const creator = item.creatorSlug || (item.coachT ? COACH_T.slug : null);
          const href = creator ? "/reads/creators/" + encodeURIComponent(creator) : item.href;
          return <div key={creator || item.id} className={capsule}>
            <Link href={href} onClick={()=>onTrack?.("On the Mic: open show",href)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full focus-visible:outline-violet-700">
              <Artwork key={item.image||item.id} src={item.coachT?COACH_T.avatar:item.image} coachT={item.coachT}/>
              <span className="min-w-0"><span className="line-clamp-2 text-xs font-black leading-tight !text-slate-950">{item.show}</span>
              <span className="block truncate text-[10px] font-semibold text-violet-700">{item.sponsored?"Sponsored · ":""}{item.title}</span></span>
            </Link>
            {canPlayEpisode(item)&&<button type="button" aria-label={"Play "+item.title} title={"Play "+item.title} onClick={()=>{open(item,true);onTrack?.("On the Mic: open player",item.href);}} className="grid h-11 w-11 shrink-0 place-items-center rounded-full focus-visible:outline-violet-700">
              <span className={"grid h-8 w-8 place-items-center rounded-full bg-violet-600 text-white "+(active?.id!==item.id?"sitguru-mic-ready":"")}><Play className="h-4 w-4 fill-current" aria-hidden="true"/></span>
            </button>}
          </div>;
        })}
        </div>
        <button type="button" aria-label="Next podcast cards" onClick={()=>scrollRail(1)} className="hidden h-8 w-8 shrink-0 place-items-center rounded-full border border-violet-200 bg-white text-violet-700 hover:border-violet-500 focus-visible:outline focus-visible:outline-violet-700 lg:grid"><ChevronRight className="h-4 w-4" aria-hidden="true"/></button>
      </div>
    </div>
  </section>;
}
