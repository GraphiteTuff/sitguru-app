"use client";

import { useEffect,useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CalendarDays,MapPin,ArrowRight,PawPrint } from "lucide-react";
import { getEventBannerHref } from "@/lib/community/event-preview";
import { formatEventDateRange,getEventCardImage } from "@/lib/community/format";
import { getEventPromotionInfo } from "@/lib/community/event-taxonomy";
import { normalizeEventState } from "@/lib/community/nationwide-search-shared";
import type { CommunityEventWithPartner } from "@/lib/community/types";
import EventAttendingButtons from "./EventAttendingButtons";

type Feed = {
  events:CommunityEventWithPartner[];scope:"local"|"state"|"missing";label:string;
  city:string;state:string;county:string;lastSyncedAt:string|null;
};
type Props = {zip?:string|null;city?:string|null;state?:string|null;role:"pet_parent"|"guru"|"ambassador";profileHref?:string};
const roleCopy={
  pet_parent:"Meet fellow pet lovers, find adoption days and enjoy time with your pets.",
  guru:"Meet Pet Parents and connect with your local pet care community.",
  ambassador:"Discover community events to share with your local SitGuru Pack.",
};
export default function MemberLocalEventsFeed({zip,city,state,role,profileHref}:Props){
  const params=new URLSearchParams({local:"true"});
  const cleanZip=String(zip||"").replace(/\D/g,"").slice(0,5);
  if(cleanZip.length===5)params.set("zip",cleanZip);
  if(city)params.set("city",city);
  if(state)params.set("state",state);
  const request=params.toString();
  const hasLocation=cleanZip.length===5||Boolean(normalizeEventState(state));
  const [result,setResult]=useState<{request:string;feed:Feed|null;error:boolean}|null>(null);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    if(!hasLocation)return;
    const controller=new AbortController();
    let current:AbortController|null=null;
    const refresh=()=>{
      current?.abort();
      current=new AbortController();
      const signal=current.signal;
      fetch(`/api/community/events/search?${request}`,{signal,cache:"no-store"})
        .then(async response=>{
          if(!response.ok)throw Error("Event feed unavailable");
          const feed=await response.json() as Feed;
          if(!signal.aborted&&!controller.signal.aborted)setResult({request,feed,error:false});
        })
        .catch(()=>{if(!signal.aborted&&!controller.signal.aborted)setResult({request,feed:null,error:true});});
    };
    refresh();
    const timer=setInterval(()=>{if(!document.hidden)refresh();},60*60*1000);
    const onVisible=()=>{if(!document.hidden)refresh();};
    document.addEventListener("visibilitychange",onVisible);
    return ()=>{controller.abort();current?.abort();clearInterval(timer);document.removeEventListener("visibilitychange",onVisible);};
  },[request,hasLocation,revision]);
  const loaded=result?.request===request?result:null;
  const feed=loaded?.feed;
  const search=new URLSearchParams();
  if(feed?.state||normalizeEventState(state))search.set("state",feed?.state||normalizeEventState(state));
  if(feed?.scope==="local"){
    if(feed.county)search.set("county",feed.county);
    else if(feed.city)search.set("city",feed.city);
  }
  const href=`/events${search.size?"?"+search:""}`;
  return (
    <section aria-label="Local Pet Events" className="overflow-hidden rounded-[1.7rem] border border-emerald-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 bg-gradient-to-r from-emerald-50 via-white to-sky-50 p-4 sm:p-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800"><CalendarDays size={17}/> Your community</div>
          <h2 className="mt-1 text-xl font-black tracking-tight text-slate-950 sm:text-2xl">Pet events near you</h2>
          <p className="mt-1 text-sm font-semibold text-slate-600">{roleCopy[role]}</p>
          {feed?.label&&<p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-800"><MapPin size={14}/>{feed.scope==="local"?`Near ${feed.label}`:`Across ${feed.label}`}</p>}
        </div>
        <Link href={href} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 text-xs font-black text-emerald-900">Explore events <ArrowRight size={15}/></Link>
      </div>
      <div className="p-4 sm:p-5" aria-live="polite">
        {!hasLocation||feed?.scope==="missing"?(
          <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
            Add a ZIP code or state to your profile to see community events near you.
            {profileHref&&<Link className="ml-2 font-black text-emerald-800 underline" href={profileHref}>Update profile</Link>}
          </div>
        ):!loaded?(
          <p role="status" className="text-sm font-semibold text-slate-600">Finding upcoming events in your area…</p>
        ):loaded.error?(
          <div className="text-sm text-slate-600">Local events could not load right now. <button type="button" onClick={()=>setRevision(v=>v+1)} className="font-black text-emerald-800 underline">Try again</button></div>
        ):!feed?.events.length?(
          <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">No upcoming events are listed in your area yet. Check back as new listings are added or explore the nationwide directory.</div>
        ):(
          <>
          {feed.scope==="state"&&<p className="mb-3 text-xs font-semibold text-slate-600">No closer listings yet — these upcoming events are elsewhere in your state.</p>}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {feed.events.map(event=>{
              const image=getEventCardImage(event);
              const date=formatEventDateRange(event.start_at,event.end_at,event.timezone);
              return <article key={event.id} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Link href={getEventBannerHref(event)} className="block">
                  <div className="relative h-28 overflow-hidden bg-gradient-to-br from-emerald-100 to-sky-100">
                    {image?<Image unoptimized src={image} fill sizes="(max-width: 640px) 100vw, 300px" className="object-cover" alt=""/>:<div className="flex h-full items-center justify-center text-emerald-700"><PawPrint size={36}/></div>}
                    <span className="absolute left-3 top-3 rounded-xl bg-white px-3 py-2 text-sm font-black text-emerald-900 shadow-sm">{date.compactDate}</span>
                  </div>
                  <div className="space-y-1.5 p-3">
                    <p className="text-[11px] font-bold text-emerald-800">{getEventPromotionInfo(event).label}</p>
                    <h3 className="line-clamp-2 text-sm font-black text-slate-950">{event.title}</h3>
                    <p className="text-xs font-semibold text-slate-600">{[event.city,event.state].filter(Boolean).join(", ")||"See organizer for location"}</p>
                    <p className="text-xs text-slate-600">{date.timeLabel}</p>
                  </div>
                </Link>
                <div className="border-t border-slate-100 p-3"><EventAttendingButtons eventId={event.id} eventSlug={event.slug} compact/></div>
              </article>;
            })}
          </div>
          </>
        )}
      </div>
    </section>
  );
}
