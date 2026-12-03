import {NextRequest,NextResponse} from "next/server";
import {resolveRequestUser,mobileCorsHeaders,optionsWithMobileCors} from "@/lib/supabase/request-auth";
import {supabaseAdmin} from "@/lib/supabase/admin";
import {loadGuruProfileForUser} from "@/lib/gurus/load-guru-profile-for-user";
import {getGuruPublicQrIdentity} from "@/app/guru/[slug]/_profile-page";
import {getReferralReportingEpoch,isReferralActivitySince} from "@/lib/referrals/reporting-epoch";
import {guruQrReferralCode,GURU_QR_SOURCE} from "@/lib/referrals/guru-qr-contract";
import {loadGuruQrBookingOutcomes} from "@/lib/referrals/guru-qr-outcomes";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export function OPTIONS(request:NextRequest){return optionsWithMobileCors(request);}
export async function GET(request:NextRequest){
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{...mobileCorsHeaders(request),"Cache-Control":"private, no-store"}});
 const actor=await resolveRequestUser(request);
 if(!actor)return json({error:"Sign in required"},401);
 try{
  const profile=await loadGuruProfileForUser(actor.user.id,actor.user.email);
  const slug=String(profile?.slug||profile?.id||"").trim();
  const identity=slug?await getGuruPublicQrIdentity(slug):null;
  if(!identity||identity.ownerUserId!==actor.user.id)return json({available:false,reason:"Your public Guru profile is not ready."});
  const code=guruQrReferralCode(actor.user.id);
  const presentation={available:true,slug:identity.slug,name:identity.name,code};
  try{
  const epoch=await getReferralReportingEpoch();
  const row=await supabaseAdmin.from("referral_codes").select("id,status,owner_user_id").eq("code",code).eq("owner_user_id",actor.user.id).maybeSingle();
  if(row.error)throw row.error;
  const start=epoch?.startedAt||null;
  let scans=0;
  if(row.data){
   let query=supabaseAdmin.from("referral_clicks").select("id",{count:"exact",head:true}).eq("referral_code_id",row.data.id).eq("utm_source",GURU_QR_SOURCE).eq("utm_medium","qr");
   if(start)query=query.gte("created_at",start);
   const count=await query;if(count.error)throw count.error;scans=count.count||0;
  }
  const relationships=await supabaseAdmin.from("pawperks_referral_relationships")
   .select("referral_code,referred_user_id,referred_profile_id,referred_role,signup_at,first_booking_at")
   .eq("referrer_user_id",actor.user.id).eq("referral_code",code).limit(1000);
  if(relationships.error||relationships.data?.length===1000)throw new Error("QR referral reporting unavailable");
  const cohort=relationships.data||[];
  const result=await loadGuruQrBookingOutcomes(cohort);
  if(result.warning)throw new Error(result.warning);
  return json({...presentation,startedAt:start,
   scans,signups:cohort.filter(r=>isReferralActivitySince(r.signup_at,start)).length,
   firstBookings:result.outcomes.filter(r=>isReferralActivitySince(r.date,start)).length,
   trackingEnabled:!row.data||row.data.status==="active"});
  }catch{
   // A temporary reporting outage must not prevent a Guru displaying their public QR.
   return json({...presentation,error:"QR referral metrics temporarily unavailable"});
  }
 }catch{
  return json({error:"QR referral metrics temporarily unavailable"},503);
 }
}
