import {createHash} from "node:crypto";

export const GURU_QR_SOURCE="guru_profile_qr";
export const GURU_QR_CAMPAIGN="guru_in_person";
export const GURU_QR_CODE_PATTERN=/^SGQR-[A-F0-9]{32}$/;
export const GURU_QR_SITE="https://www.sitguru.com";
export const REFERRAL_COOKIE_MAX_AGE=30*24*60*60;
export function isGuruQrOwnerId(value:unknown):value is string{
 return typeof value==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
}
export function guruQrReferralCode(userId:string){
 if(!isGuruQrOwnerId(userId))throw new Error("Invalid Guru owner");
 return "SGQR-"+createHash("sha256").update("sitguru:profile-qr:v1:"+userId.toLowerCase()).digest("hex").slice(0,32).toUpperCase();
}
export function guruQrScanUrl(slug:string,tracked:boolean){
 if(!/^[A-Za-z0-9_-]{2,120}$/.test(slug))return "";
 return GURU_QR_SITE+(tracked?"/go/guru-qr/":"/guru/")+encodeURIComponent(slug);
}
export function skipGuruQrTraffic(headers:Headers){
 const agent=headers.get("user-agent")||"";
 return !agent||/bot|crawler|spider|facebookexternalhit|facebot|whatsapp|discord|pinterest|linkedin|slack|telegram|preview|embed|curl|wget/i.test(agent)
 ||Boolean(headers.get("next-router-prefetch")||headers.get("purpose")?.includes("prefetch")||headers.get("sec-purpose")?.includes("prefetch"));
}
export function guruQrCookieValues(code:string){
 if(!GURU_QR_CODE_PATTERN.test(code))throw new Error("Invalid Guru QR referral");
 return {
  sitguru_referral_code:code,sitguru_referral_source:GURU_QR_SOURCE,
  sitguru_referral_medium:"qr",sitguru_referral_campaign:GURU_QR_CAMPAIGN,
  sitguru_referral_program:"referral",sitguru_utm_source:GURU_QR_SOURCE,
  sitguru_utm_medium:"qr",sitguru_utm_campaign:GURU_QR_CAMPAIGN,
 };
}
