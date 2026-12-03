"use client";
import { useRef,useState } from "react";
import CardDeliveryActions from "./CardDeliveryActions";
export default function SocialCardActions({imageHref,url,title,includeLink=false,location,services,experienceYears,showPreview=true}:{imageHref:string;url:string;title:string;includeLink?:boolean;location?:string;services?:string[];experienceYears?:number|null;showPreview?:boolean}){
  const [note,setNote]=useState("");
  const [failedPreview,setFailedPreview]=useState("");
  const [retry,setRetry]=useState(0);
  const fileRef=useRef<{href:string;file:File}|null>(null);
  const pending=useRef<Promise<File|null>|null>(null);
  const button="inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-200 px-4 text-center text-sm font-bold text-[#0D5C3A] hover:bg-emerald-50";
  function prepare(){
    if(!imageHref||typeof navigator.canShare!=="function")return Promise.resolve(null);
    if(fileRef.current?.href===imageHref)return Promise.resolve(fileRef.current.file);
    if(pending.current)return pending.current;
    pending.current=(async()=>{try{
      const response=await fetch(imageHref);
      if(!response.ok||!response.headers.get("content-type")?.includes("image/png"))return null;
      const file=new File([await response.blob()],"sitguru-social-card.png",{type:"image/png"});
      fileRef.current={href:imageHref,file};return file;
    }catch{return null;}finally{pending.current=null;}})();
    return pending.current;
  }
  async function shareImage(){
    if(!navigator.share||!navigator.canShare){setNote("Download the full card and attach it to your post.");return;}
    const file=fileRef.current?.href===imageHref?fileRef.current.file:null;
    if(!file){setNote("Preparing the full card…");const loaded=await prepare();setNote(loaded?"Card ready. Tap Share full card again.":"Could not prepare the card. Try Download full card.");return;}
    if(!navigator.canShare({files:[file]})){setNote("Download the full card to share on this device.");return;}
    try{await navigator.share({files:[file],title,text:title+"\n"+url});setNote("Card handed to the selected sharing app.");}
    catch(error){if(!(error instanceof DOMException&&error.name==="AbortError"))setNote("Download the full card and attach it to your post.");}
  }
  async function shareLink(){
    try{if(navigator.share)await navigator.share({title,url});else{await navigator.clipboard.writeText(url);setNote("Link copied.");}}
    catch(error){if(!(error instanceof DOMException&&error.name==="AbortError"))setNote("Copy the public link from your address bar.");}
  }
  if(!imageHref)return null;
  return <div className="mt-3 flex flex-col gap-2">
    {showPreview?<div className="rounded-2xl border border-emerald-100 bg-[#f3f8ea] p-3">
      {failedPreview===imageHref?<p role="status" className="text-sm text-slate-700">The promotional poster could not load. <button type="button" onClick={()=>{setFailedPreview("");setRetry(n=>n+1);}} className="font-bold underline">Retry poster</button></p>:<img src={imageHref+(imageHref.includes("?")?"&":"?")+"preview="+retry} width={1080} height={1350} loading="lazy" decoding="async" alt={title+" — full branded promotional poster and scannable QR code"} onError={()=>setFailedPreview(imageHref)} className="mx-auto block h-auto w-full max-w-[480px] rounded-xl shadow-sm"/>}
    </div>:null}
    <div className="flex flex-wrap gap-2">
    <button type="button" onPointerEnter={()=>void prepare()} onFocus={()=>void prepare()} onTouchStart={()=>void prepare()} onClick={()=>void shareImage()} className="min-h-12 rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white">Share full card</button>
    <a href={imageHref} download="sitguru-social-card.png" className={button}>Download full card</a>
    {includeLink?<button type="button" onClick={()=>void shareLink()} className={button}>Share link</button>:null}
    </div><p className="text-xs font-medium text-slate-600">Share the full branded image with its QR code, or attach the downloaded card to a social post.</p>
    {note?<p role="status" className="text-sm font-semibold text-emerald-800">{note}</p>:null}<CardDeliveryActions imageHref={imageHref} url={url} title={title} location={location} services={services} experienceYears={experienceYears} showSocial /></div>;
}
