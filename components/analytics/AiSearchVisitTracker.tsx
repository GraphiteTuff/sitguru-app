"use client";
import { useEffect } from "react";
import { publicLanding, referralHost, sourceFor } from "@/lib/ai-search/model";
let started=false;
export default function AiSearchVisitTracker(){
 useEffect(()=>{
  if(started)return;
  started=true;
  const path=publicLanding(window.location.pathname);
  const q=new URLSearchParams(window.location.search),host=referralHost(document.referrer),tag=q.get("utm_source")||"",medium=q.get("utm_medium")||"";
  if(!path||!sourceFor(host,tag,medium))return;
  // Only the allowlisted source signal and public path are sent; no URL queries, search prompts or raw referrer.
  void fetch("/api/ai-search/visit",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({path:path==="/guru/[profile]"?"/guru/public-profile":path,host,tag,medium}),keepalive:true}).catch(()=>{});
 },[]);
 return null;
}
