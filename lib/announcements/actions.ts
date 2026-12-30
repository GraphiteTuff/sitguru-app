"use server";
import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentAssignedIntern } from "@/lib/admin/growth/workplace";
import { isPortalUserId } from "@/lib/internship/manager-access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { announcementPublisher, publisherOptions, resolveTargets } from "./server";
import { CATEGORIES, parseDate, safeResource, visibleAt } from "./policy";
const field = (f:FormData,k:string)=>String(f.get(k)||"").trim();
const paths = {admin:"/admin/announcements",manager:"/manager/announcements"};
export async function publishAnnouncement(f:FormData) {
  const mode=field(f,"mode")==="admin"?"admin":"manager";
  const path=paths[mode];
  const fail=(message:string):never=>redirect(`${path}?${new URLSearchParams({error:message})}`);
  const actor=await announcementPublisher();
  if(!actor||(mode==="admin"&&(!actor.canAccessAdmin||actor.kind!=="supervisor")))return fail("Publishing access required.");
  const id=field(f,"requestId"),title=field(f,"title"),body=field(f,"body"),category=field(f,"category"),audience=field(f,"audience");
  if(!isPortalUserId(id)||!title||title.length>140||!body||body.length>4000||!(CATEGORIES as readonly string[]).includes(category))return fail("Enter a title, message and valid category.");
  let message:string|null=null;
  try{
    const target=(await publisherOptions(actor)).find(o=>o.value===audience);
    if(!target)throw new Error("Choose an audience you are authorized to contact.");
    const recipients=await resolveTargets(actor,audience);
    if(!recipients.length)throw new Error("No eligible recipients in that audience.");
    const now=new Date().toISOString();const publishAt=parseDate(field(f,"publishAt"))||now,dueAt=parseDate(field(f,"dueAt")),expiresAt=parseDate(field(f,"expiresAt"));
    if(expiresAt&&expiresAt<=publishAt||dueAt&&dueAt<publishAt||expiresAt&&dueAt&&expiresAt<dueAt)throw new Error("Deadline and expiration must follow the publication time.");
    const resource=safeResource(field(f,"resourceHref"));
    const {data:profile}=await supabaseAdmin.from("profiles").select("full_name,first_name").eq("id",actor.id).maybeSingle();
    const name=String(profile?.first_name||profile?.full_name||"").trim().split(/\s+/)[0]||(actor.kind==="manager"?"Internship Instructor":"SitGuru Leadership");
    const {error}=await supabaseAdmin.rpc("publish_site_announcement",{p_message:{id,published_by:actor.id,publisher_role:actor.kind,sender_name:name,title,body,category,audience_label:target.label,pinned:f.has("pinned"),requires_ack:f.has("requiresAck")||category==="Action required",publish_at:publishAt,due_at:dueAt,expires_at:expiresAt,resource_href:resource,created_at:now,archived_at:null},p_recipients:recipients});
    if(error){console.error("[announcements] publish",error.code);throw new Error("Announcement could not be saved.");}
    const {error:dispatchError}=await supabaseAdmin.rpc("dispatch_site_announcements",{p_limit:250});
    if(dispatchError)console.warn("[announcements] dispatch queued for retry",dispatchError.code);
  }catch(e){message=e instanceof Error?e.message:"Announcement could not be saved.";}
  if(message)return fail(message);
  for(const p of [paths.admin,paths.manager,"/intern/announcements","/announcements","/intern"])revalidatePath(p);
  redirect(`${path}?ok=Announcement+saved`);
}
export async function acknowledgeAnnouncement(f:FormData) {
  const id=field(f,"id"),kind=field(f,"kind");
  if(!isPortalUserId(id)||!['intern','member'].includes(kind))throw new Error("Invalid announcement.");
  const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error("Sign in first.");
  const ownIntern=kind==="intern"?await currentAssignedIntern():null;
  const targetId=kind==="intern"?(ownIntern?.userId===user.id?ownIntern.id:null):user.id;
  if(!targetId)throw new Error("Announcement access required.");
  const {data,error}=await supabaseAdmin.from("site_announcement_recipients").select("announcement:site_announcements!inner(publish_at,expires_at,archived_at,requires_ack)").eq("announcement_id",id).eq("target_kind",kind).eq("target_id",targetId).maybeSingle();
  const a=data?.announcement as unknown as {publish_at:string;expires_at:string|null;archived_at:string|null;requires_ack:boolean}|null;
  const now=new Date().toISOString();if(error||!a||!visibleAt(a,now))throw new Error("Announcement is unavailable.");
  const ack=f.has("acknowledge")&&a.requires_ack;
  const read=await supabaseAdmin.from("site_announcement_recipients").update({read_at:now}).eq("announcement_id",id).eq("target_kind",kind).eq("target_id",targetId).is("read_at",null);
  if(read.error)throw new Error("Unable to save read receipt.");
  if(ack){const result=await supabaseAdmin.from("site_announcement_recipients").update({acknowledged_at:now}).eq("announcement_id",id).eq("target_kind",kind).eq("target_id",targetId).is("acknowledged_at",null);if(result.error)throw new Error("Unable to save acknowledgment.");}
  refresh();
}
export async function archiveAnnouncement(f:FormData) {
  const actor=await announcementPublisher();const id=field(f,"id");if(!actor||!isPortalUserId(id))throw new Error("Publishing access required.");
  let query=supabaseAdmin.from("site_announcements").update({archived_at:new Date().toISOString()}).eq("id",id).is("archived_at",null);
  if(actor.kind==="manager")query=query.eq("published_by",actor.id);
  const {error}=await query;if(error)throw new Error("Unable to archive announcement.");refresh();
}
export async function remindAnnouncement(f:FormData){
  const actor=await announcementPublisher(),id=field(f,"id");if(!actor||!isPortalUserId(id))throw new Error("Publishing access required.");
  const {data,error}=await supabaseAdmin.rpc("remind_site_announcement",{p_id:id,p_actor:actor.id,p_supervisor:actor.kind==="supervisor"});
  const path=field(f,"mode")==="admin"&&actor.canAccessAdmin?paths.admin:paths.manager;
  if(error)redirect(`${path}?error=Reminder+could+not+be+sent`);
  redirect(`${path}?${new URLSearchParams({ok:`Reminder processed for ${Number(data)||0} pending recipient(s).`})}`);
}
