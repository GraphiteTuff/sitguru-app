import Link from "next/link";
import {Headphones} from "lucide-react";
import {READS_DISCLOSURE_COPY} from "@/lib/reads/constants";
import type {ReadsDisclosureLabel} from "@/lib/reads/types";
import StudioEngagement from "./StudioEngagement";
import type {EngagementState} from "@/lib/reads/studio-engagement";
import {StudioPlayButton} from "./StudioEpisodeRail";
import type {HomepageEpisode} from "@/lib/reads/homepage-podcast";

function duration(seconds:number|null){if(!seconds)return null;const s=Math.floor(seconds);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
export default function StudioEpisodeCard({episode,likes,disclosureLabel}:{episode:HomepageEpisode;likes?:EngagementState;disclosureLabel?:ReadsDisclosureLabel}){
 return <article className="flex min-h-[116px] min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-[#232333] p-2 shadow-sm transition hover:border-violet-500">
  <div className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-[#4d286e] to-[#211d35]">
   {episode.image?<img src={episode.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover"/>:<Headphones className="h-8 w-8 text-violet-300"/>}
   <div className="absolute bottom-1 left-1"><StudioPlayButton episode={episode} compact/></div>
  </div>
  <div className="min-w-0 flex-1 space-y-1"><Link href={episode.href} className="line-clamp-3 break-words text-sm font-bold leading-snug !text-white" title={episode.title}>{episode.title}</Link><p className="line-clamp-1 text-xs !text-slate-300">{episode.show}</p><p className="flex flex-wrap gap-1 text-[11px] !text-violet-300">{duration(episode.duration)}{disclosureLabel&&disclosureLabel!=="none"?<span>{READS_DISCLOSURE_COPY[disclosureLabel]}</span>:episode.sponsored&&<span>Sponsored</span>}{episode.newEpisode&&<span>New</span>}</p><StudioEngagement kind="like" id={episode.id} initial={likes||{count:null,active:false}}/></div>
 </article>;
}
