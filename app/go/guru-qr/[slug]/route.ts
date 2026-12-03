import {NextRequest,NextResponse} from "next/server";
import {getGuruPublicQrIdentity} from "@/app/guru/[slug]/_profile-page";
import {resolveRequestUser} from "@/lib/supabase/request-auth";
import {publisherClaimCookie} from "@/lib/affiliates/signup-attribution";
import {ensureGuruQrReferral,recordGuruQrScan} from "@/lib/referrals/guru-qr";
import {guruQrCookieValues,GURU_QR_SITE,REFERRAL_COOKIE_MAX_AGE,skipGuruQrTraffic} from "@/lib/referrals/guru-qr-contract";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const identity=await getGuruPublicQrIdentity(slug).catch(()=>null);
 const destination=new URL(identity?"/guru/"+encodeURIComponent(identity.slug):"/find-care",GURU_QR_SITE);
 const response=NextResponse.redirect(destination,307);
 response.headers.set("Cache-Control","private, no-store");
 if(!identity?.ownerUserId||skipGuruQrTraffic(request.headers))return response;
 try{
  const viewer=await resolveRequestUser(request);
  if(viewer?.user.id===identity.ownerUserId)return response;
  const referral=await ensureGuruQrReferral({...identity,ownerUserId:identity.ownerUserId});
  if(!referral)return response;
  const scan=await recordGuruQrScan(referral,identity.slug);
  if(!scan.recorded&&scan.reason!=="deduped")return response;
  // Respect a prior referral/publisher claim, and never retroactively assign an existing member.
  if(!viewer&&!request.cookies.get("sitguru_referral_code")?.value&&!request.cookies.get("sitguru_ambassador_code")?.value&&!request.cookies.get(publisherClaimCookie)?.value){
   for(const [key,value] of Object.entries(guruQrCookieValues(referral.code))){
    response.cookies.set(key,value,{path:"/",sameSite:"lax",secure:true,httpOnly:false,maxAge:REFERRAL_COOKIE_MAX_AGE});
   }
  }
  return response;
 }catch(error){
  console.warn("[guru QR] referral attribution unavailable",error instanceof Error?error.name:"unknown");
  return response;
 }
}
