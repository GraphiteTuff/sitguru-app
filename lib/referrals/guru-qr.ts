import "server-only";
import {supabaseAdmin} from "@/lib/supabase/admin";
import {guruQrReferralCode,GURU_QR_SOURCE,GURU_QR_CAMPAIGN} from "./guru-qr-contract";
import {trackReferralClick} from "./trackReferralClick";

type Identity={slug:string;name:string;ownerUserId:string};
type Registry={id:string;code:string;owner_user_id:string|null;owner_type:string;status:string;source:string|null};
type Canonical={id:string;user_id:string|null;owner_type:string;status:string;legacy_referral_code_id:string|null;profile_id:string|null;owner_display_name:string|null};
const registryCols="id,code,owner_user_id,owner_type,status,source";
const canonicalCols="id,user_id,owner_type,status,legacy_referral_code_id,profile_id,owner_display_name";
const owned=(row:Registry|null,userId:string)=>row?.owner_user_id===userId&&row.owner_type==="guru"&&row.status==="active"&&row.source===GURU_QR_SOURCE;

/** Existing referral_codes trigger synchronizes the canonical account-code table.
 * Provision only on a human scan, never on image rendering; never reactivate a disabled code.
 */
export async function ensureGuruQrReferral(identity:Identity){
 const userId=identity.ownerUserId.toLowerCase();
 const code=guruQrReferralCode(userId);
 const readRegistry=()=>supabaseAdmin.from("referral_codes").select(registryCols).eq("code",code).maybeSingle();
 const readCanonical=()=>supabaseAdmin.from("pawperks_account_referral_codes").select(canonicalCols).eq("normalized_code",code).maybeSingle();
 const [registryResult,canonicalResult]=await Promise.all([readRegistry(),readCanonical()]);
 if(registryResult.error||canonicalResult.error)throw new Error("QR referral registry unavailable");
 let registry=registryResult.data as Registry|null;
 const prior=canonicalResult.data as Canonical|null;
 if(prior&&(prior.user_id!==userId||prior.owner_type!=="guru"||prior.status!=="active"))return null;
 if(registry&&!owned(registry,userId))return null;
 if(!registry){
  // The owner UUID comes from the verified public profile, not a client parameter.
  // Existing foreign keys validate auth ownership; the deterministic code prevents duplicate rows.
  const result=await supabaseAdmin.from("referral_codes").insert({
   code,normalized_code:code,owner_user_id:userId,owner_type:"guru",
   owner_name:identity.name,issued_to_user_id:userId,issued_to_type:"guru",
   issued_to_name:identity.name,program_type:"profile_referral",campaign_type:"customer_referral",
   status:"active",source:GURU_QR_SOURCE,campaign:GURU_QR_CAMPAIGN,
   landing_path:"/guru/"+encodeURIComponent(identity.slug),payout_eligible:false,payout_status:"not_eligible",
  }).select(registryCols).single();
  if(result.error&&result.error.code!=="23505")throw new Error("QR referral creation failed");
  registry=result.data as Registry|null;
  if(!registry){const retry=await readRegistry();if(retry.error)throw new Error("QR referral lookup failed");registry=retry.data as Registry|null;}
 }
 if(!registry||!owned(registry,userId))return null;
 let synced=await readCanonical();
 if(synced.error)throw new Error("Canonical QR referral lookup failed");
 // Production has a synchronization trigger. Older isolated environments
 // do not necessarily have it; insert only if missing, never alter ownership.
 if(!synced.data){
  const created=await supabaseAdmin.from("pawperks_account_referral_codes").upsert({
   code,normalized_code:code,user_id:userId,owner_type:"guru",primary_role:"guru",
   owner_display_name:identity.name,legacy_referral_code_id:registry.id,
   legacy_source_table:"referral_codes",legacy_source_id:registry.id,
   program_type:"profile_referral",campaign_type:"customer_referral",status:"active",is_default:false,
  },{onConflict:"normalized_code",ignoreDuplicates:true});
  if(created.error)throw new Error("Canonical QR referral provisioning failed");
  synced=await readCanonical();
  if(synced.error)throw new Error("Canonical QR referral lookup failed");
 }
 const canonical=synced.data as Canonical|null;
 if(!canonical||canonical.user_id!==userId||canonical.owner_type!=="guru"||canonical.status!=="active"||canonical.legacy_referral_code_id!==registry.id)return null;
 // Complete the canonical profile mapping only for the exact verified owner.
 if(!canonical.profile_id||!canonical.owner_display_name){
  const {data:profile,error}=await supabaseAdmin.from("profiles").select("id,user_id").or("id.eq."+userId+",user_id.eq."+userId).limit(2);
  if(error)throw new Error("QR owner profile lookup failed");
  const match=(profile||[]).find(p=>p.user_id===userId)||((profile||[]).find(p=>p.id===userId));
  const patch={...(!canonical.profile_id&&match?.id?{profile_id:match.id}:{}),...(!canonical.owner_display_name?{owner_display_name:identity.name}:{})};
  if(Object.keys(patch).length){
   const updated=await supabaseAdmin.from("pawperks_account_referral_codes").update(patch).eq("id",canonical.id).eq("user_id",userId).eq("legacy_referral_code_id",registry.id);
   if(updated.error)throw new Error("QR owner mapping failed");
  }
 }
 return {code,registryId:registry.id,canonicalId:canonical.id,userId};
}

/** Canonical scan mirror feeds the existing Referral HQ/accounting desks.
 * The growth report counts referral_clicks, not the mirror, so totals are not doubled.
 */
export async function recordGuruQrScan(referral:NonNullable<Awaited<ReturnType<typeof ensureGuruQrReferral>>>,slug:string){
 const landing="/go/guru-qr/"+encodeURIComponent(slug);
 const result=await trackReferralClick({referralCodeId:referral.registryId,landingPage:landing,utmSource:GURU_QR_SOURCE,utmMedium:"qr",utmCampaign:GURU_QR_CAMPAIGN});
 if(result.recorded&&result.clickId){
  const {error}=await supabaseAdmin.from("pawperks_referral_events").insert({
   canonical_code_id:referral.canonicalId,submitted_code:referral.code,referrer_user_id:referral.userId,referrer_role:"guru",
   event_type:"qr_scan",program_context:GURU_QR_CAMPAIGN,capture_point:"guru_profile_qr",
   source:GURU_QR_SOURCE,medium:"qr",campaign:GURU_QR_CAMPAIGN,
   utm_source:GURU_QR_SOURCE,utm_medium:"qr",utm_campaign:GURU_QR_CAMPAIGN,
   landing_page:landing,source_table:"referral_clicks",source_event_id:result.clickId,dedupe_key:"guru-qr:"+result.clickId,
   metadata:{referral_code_id:referral.registryId},
  });
  if(error)console.warn("[guru QR] canonical scan mirror unavailable",error.code);
 }
 return result;
}
