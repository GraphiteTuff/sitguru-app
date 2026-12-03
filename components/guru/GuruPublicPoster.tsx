"use client";

import {useState} from "react";
import {guruMeetCta} from "@/lib/social-cards/metadata";

/** Display-only customer card. All promotion and distribution tools live in authenticated workspaces. */
export default function GuruPublicPoster({
  name, location, services = [], photo, cardHref, qrHref, community = false,
}:{
  name:string; location:string; services?:string[]; photo?:string|null;
  cardHref:string; qrHref?:string; community?:boolean;
}){
  const [failedCard,setFailedCard]=useState("");
  const title=community?"Explore local pet care":("Meet "+name+" on SitGuru");
  const cta=community?"Scan to Explore Local Pet Care!":guruMeetCta(name);
  if(!cardHref&&!qrHref)return null;
  return (
    <figure data-public-guru-poster="true" aria-label={title+" — promotional card and QR code"} className="mt-4 overflow-hidden rounded-[1.75rem] border border-emerald-100 bg-[#f3f8ea] p-3 shadow-sm sm:p-5">
      {cardHref&&failedCard!==cardHref?(
        <img src={cardHref} width={1080} height={1350} loading="lazy" decoding="async"
          onError={()=>setFailedCard(cardHref)}
          alt={[title,location,services.join(", "),cta,"Scan the QR code to view the profile."].filter(Boolean).join(". ")}
          className="mx-auto block h-auto w-full max-w-[560px] rounded-2xl" />
      ):(
        <div className="mx-auto max-w-[560px] overflow-hidden rounded-2xl bg-white p-5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {photo?<img src={photo} alt="" loading="lazy" className="max-h-48 w-auto rounded-xl object-contain"/>:null}
            <div><h2 className="text-xl font-black text-[#103f30]">{title}</h2><p className="mt-1 text-sm font-semibold text-slate-700">{location}</p></div>
          </div>
          {services.length>0&&<ul className="mt-3 flex flex-wrap justify-center gap-2">{services.map(service=><li key={service} className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-950">{service}</li>)}</ul>}
          {qrHref?<div className="mt-4 border-t border-emerald-100 pt-4"><p className="font-black text-[#0d5c3a]">{cta}</p><img src={qrHref} alt={cta} width={320} height={320} loading="lazy" className="mx-auto mt-3 h-auto w-full max-w-[260px] rounded-xl border-2 border-lime-500 bg-white"/></div>:null}
        </div>
      )}
    </figure>
  );
}
