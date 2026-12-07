"use client";
import {useEffect,useState} from "react";
import {Mail,MessageSquare,Share2,Download,Copy,ExternalLink} from "lucide-react";
import {DELIVERY_CHANNELS,DELIVERY_LABELS,deliveryProfileUrl,deliveryMessage,deliverySubject,emailComposerUrl,smsComposerUrl,socialComposerUrl,brandedEmailDraft,bytesBase64,type DeliveryChannel,type DeliveryContent} from "@/lib/social-cards/delivery";

type Props=DeliveryContent&{imageHref:string;showSocial?:boolean};
const button="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-50 disabled:opacity-50";
const tones:Record<DeliveryChannel,string>={facebook:"#1877F2",instagram:"#C13584",tiktok:"#111827",linkedin:"#0A66C2",x:"#111827",youtube:"#DC2626",whatsapp:"#15803D",email:"#0D5C3A",sms:"#2563EB"};
function localImage(href:string){try{const u=new URL(href,"https://www.sitguru.com");return u.origin==="https://www.sitguru.com"&&/^\/api\/(?:social-card\/|guru-match\/card\/)/.test(u.pathname)?u.pathname+u.search:"";}catch{return "";}}
function downloadFile(blob:Blob,name:string){
  const objectUrl=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=objectUrl;a.download=name;document.body.appendChild(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
}
export default function CardDeliveryActions({imageHref,showSocial=false,...content}:Props){
  const [channel,setChannel]=useState<DeliveryChannel|null>(null);
  const [result,setResult]=useState<{key:string;file:File|null;error:string}|null>(null);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [attempt,setAttempt]=useState(0);
  const href=localImage(imageHref);
  const enabled=Boolean(channel);
  const requestKey=href+":"+attempt;
  const loading=enabled&&Boolean(href)&&result?.key!==requestKey;
  const ready=result?.key===requestKey?result.file:null;
  const loadError=result?.key===requestKey?result.error:"";
  const activeChannel=channel||"sms";
  const data={...content,url:deliveryProfileUrl(content.url,activeChannel)};
  useEffect(()=>{
    if(!enabled||!href)return;
    const controller=new AbortController();
    void (async()=>{try{
      const response=await fetch(href,{signal:controller.signal,credentials:"same-origin"});
      if(!response.ok||!response.headers.get("content-type")?.includes("image/png"))throw new Error("The full card is unavailable.");
      const blob=await response.blob();
      if(blob.size<1000)throw new Error("The card image is incomplete.");
      if(!controller.signal.aborted)setResult({key:requestKey,file:new File([blob],"sitguru-promotional-card.png",{type:"image/png"}),error:""});
    }catch(e){if(!controller.signal.aborted)setResult({key:requestKey,file:null,error:e instanceof Error?e.message:"Unable to load the card."});}})();
    return ()=>controller.abort();
  },[href,enabled,requestKey]);
  function choose(next:DeliveryChannel){if(!channel)setAttempt(v=>v+1);setChannel(next);setNotice("");setError("");}
  async function copy(){
    try{await navigator.clipboard.writeText(deliveryMessage(data));setNotice("Message copied. Paste it into your selected app.");}catch{setNotice("Select and copy the message below.");}
  }
  async function sharePicture(){
    if(!ready)return;
    const payload={files:[ready],title:deliverySubject(data),text:deliveryMessage(data)};
    if(!navigator.share||!navigator.canShare?.({files:[ready]})){setNotice("This device cannot share image files directly. Download the card and attach it in your messaging app.");return;}
    try{await navigator.share(payload);setNotice("Card handed to your chosen app. Confirm the recipient and send there.");}catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setNotice("Download the full card and attach it manually.");}
  }
  async function emailDraft(){
    if(!ready)return;
    try{const base64=bytesBase64(new Uint8Array(await ready.arrayBuffer()));downloadFile(new Blob([brandedEmailDraft(data,base64)],{type:"message/rfc822"}),"sitguru-guru-introduction.eml");setNotice("Open the downloaded email draft in your mail app. Add the recipient and send. If your app opens it read-only, use the text email and attach the PNG.");}
    catch{setError("Unable to create the email draft. Download the image and use Open text email.");}
  }
  if(!href||!deliveryProfileUrl(content.url,"sms"))return null;
  const options=showSocial?DELIVERY_CHANNELS:(["email","sms","whatsapp"] as const);
  const manual=channel==="instagram"||channel==="tiktok"||channel==="youtube";
  return <section className="mt-3 space-y-3" aria-label="Share promotional card by channel">
    <div className="flex flex-wrap gap-2">
      {options.map(c=><button key={c} type="button" aria-expanded={channel===c} onClick={()=>choose(c)} className={button+(channel===c?" ring-2 ring-emerald-400":"")}><span style={{color:tones[c]}}>{c==="email"?<Mail size={17}/>:c==="sms"||c==="whatsapp"?<MessageSquare size={17}/>:<Share2 size={16}/>}</span>{DELIVERY_LABELS[c]}</button>)}
    </div>
    {channel&&<div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-black text-emerald-950">{DELIVERY_LABELS[channel]} · full promotional card</h4><button type="button" onClick={()=>setChannel(null)} className="text-sm font-bold text-emerald-900 underline">Close</button></div>
      {channel==="sms"?<p className="text-sm text-slate-700">Share the full image through Messages using MMS, RCS or iMessage where available. Standard SMS supports text only; use the included profile link or attach the downloaded card manually.</p>:channel==="email"?<p className="text-sm text-slate-700">Download a branded email draft with the full card embedded, subject and profile link. Open it in your mail app, add recipients and send. Draft support varies by email client.</p>:manual?<p className="text-sm text-slate-700">{channel==="youtube"?"Use the card in an eligible Community image post or in a video you upload.":"Share the image from your device or download it and create a post in the app."} Copy the caption below. SitGuru does not publish automatically.</p>:<p className="text-sm text-slate-700">Open the platform&apos;s link composer or share the full card as an image. Confirm the post before publishing.</p>}
      <div className="flex flex-wrap gap-2">
        {channel==="email"?<button type="button" disabled={!ready||loading} onClick={()=>void emailDraft()} className={button}><Mail size={16}/> Download branded email (.eml)</button>:null}
        <button type="button" disabled={!ready||loading} onClick={()=>void sharePicture()} className={button}><Share2 size={16}/>{channel==="sms"?"Share card to Messages":"Share full image"}</button>
        <button type="button" disabled={!ready||loading} onClick={()=>ready&&downloadFile(ready,ready.name)} className={button}><Download size={16}/> Download card</button>
        {channel==="sms"?<button type="button" className={button} onClick={()=>{const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);window.location.href=smsComposerUrl(deliveryMessage(data),apple);}}><MessageSquare size={16}/> Open text message</button>:channel==="email"?<a className={button} href={emailComposerUrl(data)}><Mail size={16}/> Open text email</a>:<a className={button} href={socialComposerUrl(channel,data)} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/> Open {DELIVERY_LABELS[channel]}</a>}
        <button type="button" onClick={()=>void copy()} className={button}><Copy size={16}/> Copy message</button>
      </div>
      {loading&&<p role="status" className="text-xs text-slate-600">Preparing full card…</p>}
      {(error||loadError)&&<div role="alert" className="text-sm text-red-700">{error||loadError} <button type="button" className="underline" onClick={()=>{setError("");setAttempt(v=>v+1);}}>Retry</button></div>}
      <div className="whitespace-pre-wrap break-words rounded-xl bg-white p-3 text-sm text-slate-800">{deliveryMessage(data)}</div>
      {notice&&<p role="status" className="text-sm font-semibold text-emerald-900">{notice}</p>}
    </div>}
  </section>;
}
