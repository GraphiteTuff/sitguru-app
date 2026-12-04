"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Headphones, Mic, Play, UserRound, X } from "lucide-react";

type Episode = {id:string;title:string;show:string;image:string|null;duration:number|null;player:string|null;href:string;sponsored:boolean};
type Creator = {id:string;name:string;role:string;image:string|null;href:string};
type Feed = {episodes:Episode[];creators:Creator[]};

function Artwork({src,person=false}:{src:string|null;person?:boolean}) {
  const [failed,setFailed] = useState(false);
  return (
    <span className="relative grid h-full w-full shrink-0 place-items-center overflow-hidden rounded-full bg-violet-100 text-violet-800">
      {src && !failed ?
        // Native img permits editorial artwork without widening Next image proxy domains.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={()=>setFailed(true)}/> :
        person ? <UserRound aria-hidden="true" className="h-6 w-6"/> : <Headphones aria-hidden="true" className="h-6 w-6"/>}
    </span>
  );
}
function durationLabel(seconds:number|null) {
  return seconds && Number.isFinite(seconds) ? Math.max(1,Math.round(seconds/60))+" min" : "";
}

export default function HomepageOnTheMic({onTrack}:{onTrack?:(label:string,href:string)=>void}) {
  const [feed,setFeed] = useState<Feed|null>(null);
  const [active,setActive] = useState<Episode|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/reads/homepage-listens",{signal:controller.signal})
      .then(async response=>{if(!response.ok)throw new Error("Feed unavailable");return await response.json() as Feed;})
      .then(value=>{if(!controller.signal.aborted)setFeed(value);})
      .catch(()=>{if(!controller.signal.aborted)setFeed({episodes:[],creators:[]});});
    return ()=>controller.abort();
  },[]);
  if (!feed) return null;
  return (
    <section aria-labelledby="on-the-mic-heading" className="bg-[#FAF8FF] py-5 sm:py-7">
      <style>{`@keyframes sitguru-mic-breathe {
        0%,100% {opacity:.72;box-shadow:0 0 0 2px rgba(124,58,237,.12);}
        50% {opacity:1;box-shadow:0 0 0 5px rgba(124,58,237,.19),0 0 13px rgba(124,58,237,.27);}
      }
      .sitguru-mic-ready {animation:sitguru-mic-breathe 3.8s ease-in-out infinite;}
      @media (prefers-reduced-motion:reduce) {.sitguru-mic-ready {animation:none;opacity:1;}}`}</style>
      <div className="mx-auto max-w-7xl space-y-3 px-4 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-violet-700 text-white"><Mic className="h-5 w-5" aria-hidden="true"/></span>
            <div>
              <h2 id="on-the-mic-heading" className="text-lg font-black !text-violet-950 sm:text-xl">On the Mic with SitGuru</h2>
              <p className="text-xs font-medium text-slate-600">Real voices. Meaningful conversations.</p>
            </div>
          </div>
          <Link href="/reads/podcasts" onClick={()=>onTrack?.("On the Mic: browse podcasts","/reads/podcasts")} className="inline-flex items-center gap-1 text-sm font-bold !text-violet-800">Explore all <ArrowRight className="h-4 w-4" aria-hidden="true"/></Link>
        </header>
        {feed.episodes.length ? (
          <div aria-label="Featured podcast episodes" className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 py-3">
            {feed.episodes.map(episode=>{
              const selected=active?.id===episode.id;
              const inner=<>
                <span className="h-11 w-11 shrink-0"><Artwork key={episode.image || episode.id} src={episode.image}/></span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-black !text-violet-950" title={episode.title}>{episode.title}</span>
                  <span className="block truncate text-xs font-semibold !text-slate-600">{[episode.show,durationLabel(episode.duration),episode.sponsored?"Sponsored":""].filter(Boolean).join(" · ")}</span>
                </span>
                <span className={"grid h-9 w-9 shrink-0 place-items-center rounded-full bg-violet-700 text-white "+(episode.player && !selected?"sitguru-mic-ready":"")}>
                  {selected?<X className="h-4 w-4" aria-hidden="true"/>:<Play className="h-4 w-4 fill-current" aria-hidden="true"/>}
                </span>
              </>;
              const cls="flex w-[min(82vw,330px)] shrink-0 snap-start items-center gap-3 rounded-full border-2 border-violet-400 bg-white p-2 pr-3 shadow-sm transition hover:border-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700";
              return episode.player ?
                <button key={episode.id} type="button" className={cls} aria-expanded={selected} aria-controls="sitguru-homepage-player" aria-label={(selected?"Close player: ":"Open player: ")+episode.title} onClick={()=>{setActive(selected?null:episode);if(!selected)onTrack?.("On the Mic: open player",episode.href);}}>{inner}</button> :
                <Link key={episode.id} href={episode.href} className={cls} aria-label={"View episode: "+episode.title} onClick={()=>onTrack?.("On the Mic: episode",episode.href)}>{inner}</Link>;
            })}
          </div>
        ) : <p className="rounded-2xl border border-violet-200 bg-white p-3 text-sm text-slate-700">Discover conversations and curated resources in <Link href="/reads" className="font-bold !text-violet-800">Reads &amp; Listens</Link>. Host a show? <Link href="/reads/partner" className="font-bold !text-violet-800">Partner with SitGuru.</Link></p>}
        <div id="sitguru-homepage-player" hidden={!active}>
          {active?.player && <div className="space-y-2 rounded-2xl border border-violet-200 bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate font-bold !text-violet-950">{active.title}</p>
              <button type="button" onClick={()=>setActive(null)} aria-label="Close podcast player" className="rounded-full p-2 text-violet-800 hover:bg-violet-100"><X className="h-5 w-5"/></button>
            </div>
            <iframe key={active.id} title={active.title+" podcast player"} src={active.player} className="h-[232px] w-full rounded-xl border-0" allow="encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" loading="lazy" allowFullScreen />
            <Link href={active.href} className="text-sm font-bold !text-violet-800">Episode details <ArrowRight className="inline h-4 w-4"/></Link>
          </div>}
        </div>
        {feed.creators.length>0 && <div className="border-t border-violet-200 pt-3">
          <h3 className="text-sm font-black !text-violet-950">Meet our creators &amp; experts</h3>
          <div className="flex snap-x gap-4 overflow-x-auto px-1 py-3" aria-label="Approved creator and expert profiles">
            {feed.creators.map(creator=><Link key={creator.id} href={creator.href} className="flex w-24 shrink-0 snap-start flex-col items-center gap-1 text-center" onClick={()=>onTrack?.("On the Mic: creator profile",creator.href)}>
              <span className="h-16 w-16 rounded-full border-2 border-emerald-700 p-1"><Artwork key={creator.image || creator.id} src={creator.image} person/></span>
              <span className="line-clamp-2 text-xs font-bold !text-slate-900">{creator.name}</span>
              <span className="line-clamp-1 text-[11px] capitalize text-slate-600">{creator.role}</span>
            </Link>)}
          </div>
        </div>}
      </div>
    </section>
  );
}
