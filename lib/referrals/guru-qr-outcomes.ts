import "server-only";
import {supabaseAdmin} from "@/lib/supabase/admin";
import {GURU_QR_CODE_PATTERN,isGuruQrOwnerId} from "./guru-qr-contract";

type Relationship={referral_code?:unknown;referred_user_id?:unknown;referred_profile_id?:unknown;referred_role?:unknown;signup_at?:unknown;first_booking_at?:unknown};
type Outcome={code:string;userId:string;date:string};
const str=(x:unknown)=>typeof x==="string"?x:"";
/** Reporting-only reconciliation against completed bookings, never grants rewards.
 * Use the existing canonical completion date when available. Older booking records
 * lack a completed_at field; fallback conversion date is the booking's creation date.
 */
export async function loadGuruQrBookingOutcomes(relationships:Relationship[]):Promise<{outcomes:Outcome[];warning:string}>{
 const cohort=relationships.filter(r=>GURU_QR_CODE_PATTERN.test(str(r.referral_code).toUpperCase())&&isGuruQrOwnerId(r.referred_user_id)&&Number.isFinite(Date.parse(str(r.signup_at))));
 const candidates=cohort.filter(r=>!str(r.first_booking_at));
 const outcomes:Outcome[]=cohort.filter(r=>str(r.first_booking_at)).map(r=>({code:str(r.referral_code),userId:str(r.referred_user_id),date:str(r.first_booking_at)}));
 if(!candidates.length)return {outcomes,warning:""};
 const byId=new Map<string,Relationship[]>();
 for(const r of candidates){
  for(const id of new Set([r.referred_user_id,r.referred_profile_id].filter(isGuruQrOwnerId)))byId.set(id,[...(byId.get(id)||[]),r]);
 }
 const found=new Map<string,Outcome>();
 const ids=[...byId.keys()];
 const fields=["customer_id","pet_parent_id","pet_owner_id","provider_profile_id","sitter_id"] as const;
 let warning="";
 for(let i=0;i<ids.length;i+=75){
  const batch=ids.slice(i,i+75);
  for(const field of fields){
   for(let offset=0;offset<5000;offset+=500){
    const {data,error}=await supabaseAdmin.from("bookings").select("id,customer_id,pet_parent_id,pet_owner_id,provider_profile_id,sitter_id,created_at")
     .eq("status","completed").in(field,batch).order("created_at",{ascending:true}).order("id",{ascending:true}).range(offset,offset+499);
    if(error){warning="QR completed-booking reconciliation unavailable";break;}
    for(const booking of data||[]){
     const date=str(booking.created_at);
     if(!Number.isFinite(Date.parse(date)))continue;
     for(const r of byId.get(str(booking[field]))||[]){
      const role=str(r.referred_role).toLowerCase();
      const providerField=field==="provider_profile_id"||field==="sitter_id";
      if(providerField?!["guru","provider","sitter","both"].includes(role):!["pet_parent","customer","parent","both"].includes(role))continue;
      if(Date.parse(date)<Date.parse(str(r.signup_at)))continue;
      const key=str(r.referred_user_id);
      const old=found.get(key);
      if(!old||date<old.date)found.set(key,{code:str(r.referral_code),userId:key,date});
     }
    }
    if((data||[]).length<500)break;
    if(offset===4500)warning="QR completed-booking reconciliation reached reporting limit";
   }
  }
 }
 return {outcomes:[...outcomes,...found.values()],warning};
}
