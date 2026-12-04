"use client";
import Link from "next/link";
import {Play,ArrowRight} from "lucide-react";
import {useHomepagePodcast} from "@/components/reads/HomepagePodcastPlayer";
import {canPlayEpisode,type HomepageEpisode} from "@/lib/reads/homepage-podcast";
export default function ReadsListenButton({episode,compact=false}:{episode:HomepageEpisode;compact?:boolean}){
 const {open,episode:active}=useHomepagePodcast();
 const cls="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#7C3AED] font-bold !text-white hover:bg-[#6D28D9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-800 "+(compact?"w-10":"px-4 text-xs");
 if(!canPlayEpisode(episode))return <Link href={episode.href} className={cls} aria-label={"Open episode: "+episode.title}><ArrowRight className="h-4 w-4"/>{!compact&&"Episode details"}</Link>;
 return <button type="button" onClick={()=>open(episode)} className={cls} aria-label={"Open player: "+episode.title}><Play className="h-4 w-4 fill-current"/>{!compact&&(active?.id===episode.id?"Open player":"Listen")}</button>;
}
