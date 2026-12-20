"use client";

import { useEffect, useState } from "react";
import { isVideo } from "@/lib/media/parent-gallery";

type Shared = {id:string; name:string; url:string; caption:string};
export default function SharedPetMoments() {
  const [items,setItems] = useState<Shared[]>([]);
  const [open,setOpen] = useState(false);
  useEffect(()=>{
    let active = true;
    async function refresh() {
      try {
        const response = await fetch("/api/parent-gallery?received",{cache:"no-store"});
        const data = response.ok ? await response.json() : [];
        if (active) setItems(data);
      } catch {
        if (active) setItems([]);
      }
    }
    void refresh();
    const timer = setInterval(refresh,240000);
    return ()=>{active=false;clearInterval(timer);};
  },[]);
  if (!items.length) return null;
  return <details className="rounded-3xl border border-emerald-100 bg-white p-5 text-slate-900"
    onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer font-bold">Pet gallery shared with you ({items.length})</summary>
    {open && <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(item=><figure key={item.id}>
        {isVideo(item.url) ? <video className="w-full rounded-xl" src={item.url} controls playsInline preload="metadata" aria-label={item.name} /> :
          <img className="w-full rounded-xl" loading="lazy" src={item.url} alt={item.name} />}
        <figcaption className="break-words"><strong>{item.name}</strong> {item.caption}</figcaption>
      </figure>)}
    </div>}
  </details>;
}
