"use client";
import {useRef,type ReactNode} from "react";
import Link from "next/link";
import {ArrowRight,ChevronLeft,ChevronRight,Play} from "lucide-react";
import {useHomepagePodcast} from "./HomepagePodcastPlayer";
import {canPlayEpisode,type HomepageEpisode} from "@/lib/reads/homepage-podcast";

export function StudioPlayButton({episode,label,compact=false}:{episode:HomepageEpisode;label?:string;compact?:boolean}){
 const {open}=useHomepagePodcast();
 const cls="inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-bold !text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 "+(compact?"h-11 w-11 bg-violet-600 hover:bg-violet-500":"min-h-11 bg-[#c83d50] px-5 py-2.5 text-sm hover:bg-[#aa3044]");
 const name=label||(canPlayEpisode(episode)?"Start listening":"Episode details");
 return canPlayEpisode(episode)?<button type="button" className={cls} aria-label={name+": "+episode.title} onClick={()=>open(episode,true)}><Play aria-hidden="true" className="h-4 w-4 fill-current"/>{!compact&&name}</button>:<Link href={episode.href} className={cls} aria-label={"Open episode: "+episode.title}><ArrowRight aria-hidden="true" className="h-4 w-4"/>{!compact&&"Episode details"}</Link>;
}

export default function StudioEpisodeRail({entries,title="Featured episodes",description,empty="New approved episodes will appear here.",href}:{entries:ReactNode[];title?:string;description?:string;empty?:string;href?:string}){
 const rail=useRef<HTMLDivElement>(null);
 function move(direction:number){const el=rail.current;if(!el)return;el.scrollBy({left:direction*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
 const control="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-[#252535] !text-white hover:bg-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-300";
 return <section className="min-w-0 space-y-3">
  <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0 flex-1 border-l-4 border-[#ff747e] pl-3"><h2 className="text-xl font-extrabold !text-white sm:text-2xl">{title}</h2>{description&&<p className="mt-1 text-xs !text-slate-300 sm:text-sm">{description}</p>}</div><div className="flex shrink-0 items-center gap-2">{href&&<Link href={href} className="mr-1 hidden text-xs font-bold !text-violet-300 sm:inline">View all</Link>}{entries.length>1&&<><button type="button" aria-label="Previous episodes" onClick={()=>move(-1)} className={control}><ChevronLeft className="h-5 w-5" aria-hidden="true"/></button><button type="button" aria-label="Next episodes" onClick={()=>move(1)} className={control}><ChevronRight className="h-5 w-5" aria-hidden="true"/></button></>}</div></div>
  {entries.length?<div ref={rail} data-reads-scroll-rail role="region" aria-label={title} tabIndex={0} className="flex min-w-0 max-w-full snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 pt-1 focus-visible:outline focus-visible:outline-violet-400 [scrollbar-width:thin]">{entries.map((entry,index)=><div key={index} className="w-[85%] max-w-[340px] shrink-0 snap-start sm:w-[calc((100%_-_0.75rem)/2)] sm:max-w-none lg:w-[calc((100%_-_2.25rem)/4)]">{entry}</div>)}</div>:<p className="rounded-xl border border-white/10 bg-[#20202e] p-4 text-sm !text-slate-300">{empty}</p>}
  {entries.length>0&&<div className="flex items-center justify-between text-xs !text-slate-400"><span>{entries.length} {entries.length===1?"episode":"episodes"} · Swipe or use the arrows</span>{href&&<Link href={href} className="font-bold !text-violet-300 sm:hidden">View all →</Link>}</div>}
 </section>;
}
