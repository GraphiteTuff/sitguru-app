"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronUp, Share2, X } from "lucide-react";
import { isPetParentBottomNavPath } from "@/lib/customer/pet-parent-chrome";
import { isPublicGuruProfilePath } from "@/lib/companions/scout-routes";
import type { HomepageEpisode } from "@/lib/reads/homepage-podcast";

type PlayerContext = { episode: HomepageEpisode | null; open: (item: HomepageEpisode)=>void };
const Context = createContext<PlayerContext>({episode:null,open:()=>{}});
export const useHomepagePodcast = ()=>useContext(Context);
function allowsPlayer(path:string) {
  return path==="/" || ["/search","/find-care","/pet-gurus","/reads"].some(root=>path===root||path.startsWith(root+"/")) || isPublicGuruProfilePath(path) || /^\/(g|sitter|p)\/[^/]+\/?$/.test(path);
}
export default function HomepagePodcastPlayer({children}:{children:ReactNode}) {
  const path=usePathname() || "/";
  const [episode,setEpisode]=useState<HomepageEpisode|null>(null);
  const [expanded,setExpanded]=useState(true);
  const [shareMessage,setShareMessage]=useState("");
  const [manualUrl,setManualUrl]=useState("");
  const allowed=allowsPlayer(path);
  useEffect(()=>{if(!allowed)setEpisode(null);},[allowed]);
  function open(item:HomepageEpisode) {
    if(!item.player)return;
    setEpisode(item);setExpanded(true);setShareMessage("");setManualUrl("");
  }
  async function share(item:HomepageEpisode) {
    const url=new URL(item.href,"https://www.sitguru.com").href;
    setShareMessage("");setManualUrl("");
    if(typeof navigator.share==="function") {
      try {await navigator.share({title:item.title,text:"Listen on SitGuru",url});return;}
      catch(error){if(error instanceof Error&&error.name==="AbortError")return;}
    }
    try {await navigator.clipboard.writeText(url);setShareMessage("Link copied!");}
    catch {setManualUrl(url);setShareMessage("Copy the episode link below.");}
  }
  const dock=isPetParentBottomNavPath(path);
  const spotify=episode?.player?.startsWith("https://open.spotify.com/");
  const youtube=episode?.player?.includes("youtube");
  return <Context.Provider value={{episode:allowed?episode:null,open}}>
    {children}
    {allowed&&episode?.player&&<>
      <div aria-hidden="true" className={expanded?"h-80":"h-20"}/>
      <aside aria-label="SitGuru podcast player" className={"fixed left-2 right-2 z-[70] mx-auto max-w-xl rounded-2xl border border-violet-200 bg-white p-2 shadow-[0_6px_32px_rgba(76,29,149,.22)] sm:left-5 sm:right-auto sm:mx-0 sm:w-[min(520px,calc(100vw-40px))] sm:p-3 "+(dock?"bottom-[calc(6rem+env(safe-area-inset-bottom,0px)+var(--sg-chrome-bottom,0px))] md:bottom-4":"bottom-[calc(.5rem+env(safe-area-inset-bottom,0px)+var(--sg-chrome-bottom,0px))] md:bottom-4")}>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wide text-violet-700">On the Mic · Now selected</p><p className="truncate text-sm font-black !text-slate-950" title={episode.title}>{episode.title}</p></div>
          <button type="button" onClick={()=>share(episode)} aria-label="Share episode" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-violet-800 hover:bg-violet-50"><Share2 className="h-4 w-4"/></button>
          <button type="button" aria-label={expanded?"Minimize player":"Expand playback controls"} aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-violet-800 hover:bg-violet-50">{expanded?<ChevronDown className="h-5 w-5"/>:<ChevronUp className="h-5 w-5"/>}</button>
          <button type="button" aria-label="Close and stop podcast" onClick={()=>setEpisode(null)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-violet-800 hover:bg-violet-50"><X className="h-5 w-5"/></button>
        </div>
        {shareMessage&&<p role="status" className="px-2 text-xs text-violet-800">{shareMessage}</p>}
        {manualUrl&&<input readOnly aria-label="Copy episode link" value={manualUrl} onFocus={e=>e.currentTarget.select()} className="w-full rounded-lg border p-2 text-xs"/>}
        <div className={expanded?"mt-1 overflow-hidden rounded-xl":"h-0 overflow-hidden"} inert={!expanded}>
          <iframe key={episode.id} title={episode.title+" playback controls"} src={episode.player} className={"block w-full border-0 "+(spotify?"h-[152px]":youtube?"aspect-video":"h-[180px]")} allow="encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          <Link href={episode.href} className="inline-flex px-1 py-1 text-xs font-bold !text-violet-800">Episode details</Link>
        </div>
      </aside>
    </>}
  </Context.Provider>;
}
