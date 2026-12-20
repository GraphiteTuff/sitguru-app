import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { CommunityActor } from "@/lib/community-studio/service";
import { registrationWindow } from "@/lib/growth-center-v2/registration-intelligence";
import { buildGuruDirectory, type GuruDirectoryEntry, type GuruCandidate, type ServiceRow } from "./matching";
import { findApprovedShare, guruMatchPublicUrl, guruMatchCardImage, prepareGuruMiniCard, makeGuruShare } from "./service";
import { captionFingerprint, defaultSocialCaption, completeSocialCaption, validateCaptionBody, facebookGroupPostUrl, DEFAULT_TEMPLATE, type SocialTemplate } from "./social-caption";

const clean=(v:unknown)=>typeof v==="string"?v.trim():"";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const selection="id,display_name,full_name,name,slug,city,state,service_city,service_state,services,profile_photo_url,avatar_url,photo_url,image_url,is_public,is_bookable,is_archived,status,service_radius_miles";
export type SocialVersion={id:string;label:string;caption:string;created_at:string};
export type SocialPost={shareId:string;shareUrl:string;cardUrl:string;defaultCaption:string;activeVersionId:string|null;versions:SocialVersion[];personal:boolean;fingerprint:string;template:SocialTemplate};
export type SocialReport={
  gurus:number;groups:number;states:number;cities:number;posts:number;clicks:number;inquiryClicks:number;registrations:number;bookings:number;
  staff:{userId:string;name:string;posts:number;gurus:number}[];
  recent:{id:string;url:string;group:string;city:string;state:string;at:string}[];
};
async function getGuru(id:unknown):Promise<GuruDirectoryEntry>{
  const guruId=clean(id);
  if(!uuid.test(guruId))throw Error("Select a valid Guru.");
  const [g,r]=await Promise.all([
    supabaseAdmin.from("gurus").select(selection).eq("id",guruId).maybeSingle(),
    supabaseAdmin.from("guru_service_rates").select("guru_id,service_key,is_enabled").eq("guru_id",guruId),
  ]);
  if(g.error||r.error||!g.data)throw Error("Guru profile unavailable.");
  const item=buildGuruDirectory([g.data as GuruCandidate],(r.data||[]) as ServiceRow[])[0];
  if(!item.canPromote)throw Error("This listing is not currently eligible for public promotion.");
  return item;
}
async function getTemplate():Promise<SocialTemplate>{
  const {data,error}=await supabaseAdmin.from("guru_social_settings").select("opening,discovery,hashtags").eq("id",true).maybeSingle();
  if(error)throw Error("Campaign template unavailable.");
  return data||DEFAULT_TEMPLATE;
}
async function selectShare(actor:CommunityActor,g:GuruDirectoryEntry) {
  const pin=await supabaseAdmin.from("guru_social_library").select("preferred_share_id,active_version_id").eq("guru_id",g.id).maybeSingle();
  if(pin.error)throw Error("Social campaign library is unavailable.");
  const candidates=await supabaseAdmin.from("guru_match_share_campaigns").select("id,code")
    .eq("guru_id",g.id).eq("status","approved").eq("channel","facebook")
    .eq("promotion_type",g.promotionKind).eq("city",g.city).eq("state",g.state)
    .order("created_at",{ascending:false}).limit(12);
  if(candidates.error)throw Error("Unable to load existing share links.");
  const list=candidates.data||[];
  if(pin.data?.preferred_share_id&&!list.some(c=>c.id===pin.data?.preferred_share_id)){
    const {data}=await supabaseAdmin.from("guru_match_share_campaigns").select("id,code").eq("id",pin.data.preferred_share_id).maybeSingle();
    if(data)list.unshift(data);
  }
  list.sort((a,b)=>Number(b.id===pin.data?.preferred_share_id)-Number(a.id===pin.data?.preferred_share_id));
  for(const item of list){
    const share=await findApprovedShare(item.code);
    if(share&&share.channel==="facebook"&&share.guru_id===g.id&&share.promotionType===g.promotionKind&&share.city===g.city&&share.state===g.state){
      if(pin.data?.preferred_share_id!==share.id){
        const {error}=await supabaseAdmin.from("guru_social_library").upsert({guru_id:g.id,preferred_share_id:share.id},{onConflict:"guru_id"});
        if(error)throw Error("Unable to save the verified share link.");
      }
      return {id:share.id,code:share.code,activeVersionId:pin.data?.active_version_id??null};
    }
  }
  // Reuse the existing eligibility-checked generator, rather than minting URLs from names.
  const generated=g.canFeatureGuru
    ?await makeGuruShare(actor,{guruId:g.id,city:g.city,state:g.state,service:"custom_care",pet:"any",radius:Math.max(1,Math.min(50,Math.floor(g.serviceRadiusMiles||10))),channel:"facebook"},true)
    :await prepareGuruMiniCard(actor,{guruId:g.id,channel:"facebook",service:"custom_care"});
  const {error}=await supabaseAdmin.from("guru_social_library").upsert({guru_id:g.id,preferred_share_id:generated.id},{onConflict:"guru_id"});
  if(error)throw Error("Unable to save the generated share link.");
  return {id:generated.id,code:generated.code,activeVersionId:pin.data?.active_version_id??null};
}
export async function prepareSocialPost(actor:CommunityActor,id:unknown):Promise<SocialPost>{
  const g=await getGuru(id);
  const [share,template,versions]=await Promise.all([
    selectShare(actor,g),getTemplate(),
    supabaseAdmin.from("guru_social_caption_versions").select("id,label,caption,created_at")
      .eq("guru_id",g.id).eq("fingerprint",captionFingerprint(g)).order("created_at",{ascending:false}).limit(50),
  ]);
  if(versions.error)throw Error("Saved caption versions unavailable.");
  return {shareId:share.id,shareUrl:guruMatchPublicUrl(share.code,"facebook"),cardUrl:guruMatchCardImage(share.code),personal:g.canFeatureGuru,fingerprint:captionFingerprint(g),
    defaultCaption:defaultSocialCaption(g,template), activeVersionId:versions.data?.some(v=>v.id===share.activeVersionId)?share.activeVersionId:null, versions:versions.data||[],template};
}
async function validatedPostShare(input:Record<string,unknown>){
  const g=await getGuru(input.guruId);
  if(input.fingerprint!==captionFingerprint(g))throw Error("This Guru profile was updated. Refresh the caption before continuing.");
  const id=clean(input.shareId);
  if(!uuid.test(id))throw Error("Select a prepared share link.");
  const {data,error}=await supabaseAdmin.from("guru_match_share_campaigns").select("code").eq("id",id).maybeSingle();
  if(error||!data)throw Error("Share link unavailable.");
  const share=await findApprovedShare(data.code);
  if(!share||share.channel!=="facebook"||share.guru_id!==g.id||share.promotionType!==g.promotionKind||share.city!==g.city||share.state!==g.state)
    throw Error("The Guru’s promotion eligibility has changed. Refresh the post before continuing.");
  return {g,share};
}
export async function socialCampaignAction(actor:CommunityActor,input:Record<string,unknown>){
  if(input.action==="prepare")return {post:await prepareSocialPost(actor,input.guruId)};
  if(input.action==="template"){
    if(!actor.canModerate)throw Error("Manager or Admin access required.");
    const opening=clean(input.opening),discovery=clean(input.discovery);
    if(opening.length<20||opening.length>500||discovery.length<20||discovery.length>500)throw Error("Template text must be 20–500 characters.");
    validateCaptionBody(opening);validateCaptionBody(discovery);
    if(/\{name\}/.test(discovery))throw Error("Discovery templates cannot name an individual Guru.");
    const {data:existing,error:readError}=await supabaseAdmin.from("guru_social_settings").select("hashtags").eq("id",true).maybeSingle();
    if(readError)throw Error("Template unavailable.");
    const hashtags=actor.isSuperUser&&typeof input.hashtags==="boolean"?input.hashtags:existing?.hashtags??true;
    const {error}=await supabaseAdmin.from("guru_social_settings").upsert({id:true,opening,discovery,hashtags});
    if(error)throw Error("Unable to save the shared template.");
    return {ok:true};
  }
  if(!["save","reset","copy","publish"].includes(clean(input.action)))throw Error("Unsupported social campaign action.");
  const {g,share}=await validatedPostShare(input);
  if(input.action==="reset"){
    const {error}=await supabaseAdmin.from("guru_social_library").update({active_version_id:null}).eq("guru_id",g.id);
    if(error)throw Error("Unable to reset the shared caption.");
    return {ok:true};
  }
  const body=validateCaptionBody(input.caption);
  // Discovery cards do not identify or offer bookings with the listed Guru.
  if(!g.canFeatureGuru && /\{name\}/.test(body))throw Error("Discovery captions cannot feature a specific Guru.");
  if(input.action==="save"){
    const label=clean(input.label)||"Custom version";
    if(label.length>100)throw Error("Version names must be 100 characters or less.");
    const {data,error}=await supabaseAdmin.from("guru_social_caption_versions").insert({guru_id:g.id,author_user_id:actor.user.id,fingerprint:captionFingerprint(g),caption:body,label})
      .select("id,label,caption,created_at").single();
    if(error||!data)throw Error("Unable to save the caption version.");
    const {error:activeError}=await supabaseAdmin.from("guru_social_library").update({active_version_id:data.id}).eq("guru_id",g.id);
    if(activeError)throw Error("Version saved, but could not set it as the active team caption.");
    return {version:data};
  }
  if(input.action==="copy"){
    const {error}=await supabaseAdmin.from("guru_match_share_events").insert({share_id:share.id,event_type:"copy_intent",source:"facebook"});
    if(error)throw Error("Unable to record the copy.");
    return {caption:completeSocialCaption(body,guruMatchPublicUrl(share.code,"facebook"))};
  }
  const groupId=clean(input.groupId);
  if(!uuid.test(groupId))throw Error("Select the Facebook group where you published.");
  const url=facebookGroupPostUrl(input.postUrl);
  const {data:group,error:groupError}=await supabaseAdmin.from("guru_match_social_groups").select("id,group_url,channel").eq("id",groupId).maybeSingle();
  if(groupError||group?.channel!=="facebook")throw Error("Select a saved Facebook group.");
  const groupSlug=new URL(group.group_url).pathname.split("/")[2];
  if(new URL(url).pathname.split("/")[2]!==groupSlug)throw Error("The post permalink must belong to your selected group.");
  const published=clean(input.publishedAt);
  const date=published?new Date(published):new Date();
  if(!Number.isFinite(date.getTime())||date.getTime()>Date.now()+60_000)throw Error("Choose a valid past publication date.");
  const {error}=await supabaseAdmin.from("guru_social_publications").insert({
    share_id:share.id,group_id:groupId,publisher_user_id:actor.user.id,caption:completeSocialCaption(body,guruMatchPublicUrl(share.code,"facebook")),post_url:url,published_at:date.toISOString(),
  });
  if(error)throw Error(error.code==="23505"?"This Facebook post has already been recorded.":"Could not record the published post.");
  return {ok:true};
}
export async function loadSocialReport(actor:{id:string;isSuperUser:boolean},period:string):Promise<SocialReport|null>{
  const w=registrationWindow(period);
  let ids:string[]|null=null;
  if(!actor.isSuperUser){
    const {data,error}=await supabaseAdmin.from("internship_interns").select("user_id").eq("manager_user_id",actor.id);
    if(error)return null;
    ids=[actor.id,...(data||[]).map(v=>clean(v.user_id)).filter(v=>uuid.test(v))];
  }
  const {data,error}=await supabaseAdmin.rpc("guru_social_rollup",{p_start:w.start,p_end:w.end,p_staff:ids});
  if(error||!data)return null;
  const report=data as SocialReport;
  // Resolve team names from existing staff/intern records, not visitor identities.
  const staffIds=report.staff.map(s=>s.userId);
  const [interns,profiles]=await Promise.all([
    staffIds.length?supabaseAdmin.from("internship_interns").select("user_id,full_name,preferred_name").in("user_id",staffIds):Promise.resolve({data:[]}),
    staffIds.length?supabaseAdmin.from("profiles").select("id,full_name").in("id",staffIds):Promise.resolve({data:[]}),
  ]);
  return {...report,staff:report.staff.map(s=>({...s,name:clean(interns.data?.find(i=>i.user_id===s.userId)?.preferred_name)||clean(interns.data?.find(i=>i.user_id===s.userId)?.full_name)||clean(profiles.data?.find(p=>p.id===s.userId)?.full_name)||(s.userId===actor.id?"You":"Staff member")}))};
}
