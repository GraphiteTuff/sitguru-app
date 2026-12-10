"use client";
import {useState} from "react";
import {Share2,Copy,Mail} from "lucide-react";
import {trackEvent} from "@/lib/analytics/track";
export default function ReadingShare({title,path,format,dark=false}:{title:string;path:string;format:string;dark?:boolean}){
 const [open,setOpen]=useState(false),[message,setMessage]=useState("");
 const url="https://www.sitguru.com"+path;
 const caption=title+" — discovered on SitGuru Reads & Listens";
 const sharedUrl=(medium:string)=>{const target=new URL(url);target.searchParams.set("utm_source","community_share");target.searchParams.set("utm_medium",medium);target.searchParams.set("utm_campaign","reads");return target.href;};
 const u=encodeURIComponent(sharedUrl("social")),t=encodeURIComponent(caption);
 const hrefs=[["Facebook","https://www.facebook.com/sharer/sharer.php?u="+u],["LinkedIn","https://www.linkedin.com/sharing/share-offsite/?url="+u],["X","https://twitter.com/intent/tweet?text="+t+"&url="+u],["WhatsApp","https://wa.me/?text="+t+"%20"+u],["Email","mailto:?subject="+t+"&body="+t+"%0A"+u]];
 const track=(channel:string)=>{void trackEvent({eventName:"reads_share_intent",eventType:"reads",source:"reads_listen",metadata:{format,path,channel}});void fetch("/api/reads/analytics",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({eventName:"reading_share_intent",contentType:format,pagePath:path,metadata:{channel}}),keepalive:true}).catch(()=>{});};
 const cls="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold "+(dark?"border-white/25 !text-white hover:bg-white/10":"border-violet-200 !text-violet-800 bg-white hover:bg-violet-50");
 async function share(){
  if(navigator.share){try{await navigator.share({title:caption,text:caption,url:sharedUrl("native")});track("native");return;}catch(e){if(e instanceof Error&&e.name==="AbortError")return;}}
  setOpen(v=>!v);
 }
 async function copy(){try{await navigator.clipboard.writeText(caption+"\n"+sharedUrl("link"));track("copy");setMessage("Link copied!");}catch{setMessage("Copy this link: "+url);}}
 return <div className="min-w-0 space-y-2"><button type="button" onClick={share} className={cls}><Share2 className="h-4 w-4 shrink-0"/> Share</button><button type="button" onClick={()=>setOpen(v=>!v)} aria-expanded={open} className={"ml-2 text-xs font-semibold underline "+(dark?"!text-violet-200":"!text-violet-700")}>Socials</button>
 {open&&<div className="flex flex-wrap gap-2">{hrefs.map(([label,href])=><a key={label} href={href} onClick={()=>track(label.toLowerCase())} target={label==="Email"?undefined:"_blank"} rel="noopener noreferrer" className={cls}>{label==="Email"&&<Mail className="h-3.5 w-3.5"/>}{label}</a>)}<button type="button" onClick={copy} className={cls}><Copy className="h-3.5 w-3.5"/>Copy link</button></div>}
 {message&&<p role="status" className={"break-all text-xs "+(dark?"!text-white":"!text-slate-700")}>{message}</p>}</div>;
}
