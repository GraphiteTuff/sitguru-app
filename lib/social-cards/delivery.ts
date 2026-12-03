import { SOCIAL_SITE } from "./metadata";

export const DELIVERY_CHANNELS = ["facebook","instagram","tiktok","linkedin","x","youtube","whatsapp","email","sms"] as const;
export type DeliveryChannel = typeof DELIVERY_CHANNELS[number];
export const DELIVERY_LABELS:Record<DeliveryChannel,string> = {facebook:"Facebook",instagram:"Instagram",tiktok:"TikTok",linkedin:"LinkedIn",x:"X",youtube:"YouTube",whatsapp:"WhatsApp",email:"Email",sms:"Text / SMS"};
export function isDeliveryChannel(raw:string):raw is DeliveryChannel {
  return (DELIVERY_CHANNELS as readonly string[]).includes(raw);
}
export function deliveryProfileUrl(raw:string,channel:DeliveryChannel):string {
  try {
    const url=new URL(raw,SOCIAL_SITE);
    if(url.protocol!=="https:" || !["www.sitguru.com","sitguru.com"].includes(url.hostname) || url.port || url.username || url.password) return "";
    if(!/^\/(?:guru\/|s\/g\/|p\/|r\/|partners\/spotlight\/)[A-Za-z0-9_-]+\/?$/.test(url.pathname))return "";
    url.hash="";
    if(url.pathname.startsWith("/s/g/")) url.searchParams.set("via",channel);
    else {
      url.searchParams.set("utm_source",channel);
      url.searchParams.set("utm_medium",channel==="email"?"email":channel==="sms"?"sms":"social");
    }
    return url.href;
  }catch{return "";}
}
/** Keep the existing database channel constraints. New channels are reported under Other. */
export function deliveryEventSource(raw:string):"facebook"|"instagram"|"tiktok"|"x"|"other"|"qr" {
  switch(raw){case "facebook":case "instagram":case "tiktok":case "x":case "qr":return raw;default:return "other";}
}
export type DeliveryContent={title:string;url:string;location?:string;services?:string[];experienceYears?:number|null};
const clean=(s:string)=>s.replace(/[\u0000-\u001f\u007f]/g," ").trim();
export function deliverySubject(data:DeliveryContent){return clean(data.title).slice(0,160)||"Meet your local SitGuru";}
export function deliveryMessage(data:DeliveryContent){
  return [deliverySubject(data),data.location?clean(data.location):"",data.services?.length?"Services: "+[...new Set(data.services.map(clean).filter(Boolean))].join(", "):"",data.experienceYears&&data.experienceYears>0?data.experienceYears+" "+(data.experienceYears===1?"year":"years")+" of experience":"", "View profile, services and details on SitGuru:",data.url].filter(Boolean).join("\n");
}
export function smsComposerUrl(body:string,apple=false){return "sms:"+(apple?"&":"?")+"body="+encodeURIComponent(body);}
export function emailComposerUrl(data:DeliveryContent){return "mailto:?subject="+encodeURIComponent(deliverySubject(data))+"&body="+encodeURIComponent(deliveryMessage(data)+"\n\nSitGuru — Trusted Pet Care. Simplified.");}
export function socialComposerUrl(channel:DeliveryChannel,data:DeliveryContent){
  const url=encodeURIComponent(data.url),message=encodeURIComponent(deliveryMessage(data));
  switch(channel){
    case "facebook":return "https://www.facebook.com/sharer/sharer.php?u="+url;
    case "linkedin":return "https://www.linkedin.com/sharing/share-offsite/?url="+url;
    case "x":return "https://twitter.com/intent/tweet?text="+encodeURIComponent(deliverySubject(data))+"&url="+url;
    case "whatsapp":return "https://wa.me/?text="+message;
    case "instagram":return "https://www.instagram.com/";
    case "tiktok":return "https://www.tiktok.com/upload";
    case "youtube":return "https://studio.youtube.com/";
    case "email":return emailComposerUrl(data);
    case "sms":return smsComposerUrl(deliveryMessage(data));
  }
}
const escapeHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
export function brandedEmailHtml(data:DeliveryContent){
  const title=escapeHtml(deliverySubject(data)),url=escapeHtml(data.url);
  const services=[...new Set((data.services||[]).map(clean).filter(Boolean))];
  const details=[data.location?escapeHtml(clean(data.location)):"",data.experienceYears&&data.experienceYears>0?escapeHtml(String(data.experienceYears)+" "+(data.experienceYears===1?"year":"years")+" of experience"):""].filter(Boolean).join(" &middot; ");
  return '<!doctype html><html><body style="margin:0;background:#eff8f2;font-family:Arial,sans-serif;color:#103743"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px 10px"><table role="presentation" width="600" style="max-width:100%;background:white;border:1px solid #cde8d9" cellpadding="0" cellspacing="0"><tr><td style="background:#0d5c3a;color:white;padding:20px;font-size:22px;font-weight:bold">SitGuru | Meet your local pet care community</td></tr><tr><td style="padding:20px"><h1 style="font-size:24px;margin:0 0 10px">'+title+'</h1>'+(details?'<p style="margin:0 0 14px">'+details+'</p>':'')+'<p>Discover local pet care and explore this SitGuru profile.</p><a href="'+url+'"><img src="cid:sitguru-card@promotion" alt="'+title+' — promotional card with services and QR code" width="520" style="display:block;width:100%;max-width:520px;height:auto;border:0;margin:12px auto"></a>'+(services.length?'<p style="font-weight:bold">Services</p><ul>'+services.map(s=>'<li>'+escapeHtml(s)+'</li>').join("")+'</ul>':'')+'<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#0d5c3a" style="border-radius:8px"><a href="'+url+'" style="display:inline-block;padding:14px 24px;color:white;font-weight:bold;text-decoration:none">View profile on SitGuru</a></td></tr></table><p style="font-size:13px">If the button does not work, <a href="'+url+'">open the profile here</a>.</p><p>Local pet care. Big heart.<br>Trusted Pet Care. Simplified.</p></td></tr></table></td></tr></table></body></html>';
}
const fold=(s:string)=>s.match(/.{1,76}/g)?.join("\r\n")||"";
export function bytesBase64(bytes:Uint8Array){
  let binary="";
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}
const utf8Base64=(s:string)=>bytesBase64(new TextEncoder().encode(s));
/** A local, unsent message file with both HTML and text, plus an inline CID PNG. */
export function brandedEmailDraft(data:DeliveryContent,pngBase64:string){
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(pngBase64))throw new Error("Invalid card attachment");
  const outer="sitguru-related-v1",alt="sitguru-alternative-v1";
  return [
    "X-Unsent: 1","Subject: =?UTF-8?B?"+utf8Base64(deliverySubject(data))+"?=","MIME-Version: 1.0",
    'Content-Type: multipart/related; boundary="'+outer+'"',"",
    "--"+outer,'Content-Type: multipart/alternative; boundary="'+alt+'"',"",
    "--"+alt,'Content-Type: text/plain; charset="UTF-8"',"Content-Transfer-Encoding: base64","",fold(utf8Base64(deliveryMessage(data))),
    "--"+alt,'Content-Type: text/html; charset="UTF-8"',"Content-Transfer-Encoding: base64","",fold(utf8Base64(brandedEmailHtml(data))),"--"+alt+"--","",
    "--"+outer,'Content-Type: image/png; name="sitguru-promotional-card.png"',"Content-Transfer-Encoding: base64","Content-ID: <sitguru-card@promotion>",'Content-Disposition: inline; filename="sitguru-promotional-card.png"',"",fold(pngBase64),"--"+outer+"--",""
  ].join("\r\n");
}
