import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { stableEventId,uniqueUserIds } from "@/lib/realtime/pure";

type Notice={event:string;taskId:string;userIds:string[];title:string;message:string;actorId?:string|null;version:string};
export async function dispatchPackNotification(input:Notice){
 const ids=uniqueUserIds(input.userIds);
 if(!ids.length)return {delivered:0};
 const db=createSupabaseAdminClient();
 const eventId=stableEventId(["pack.followups",input.event,input.taskId,input.version]);
 const {data:inserted,error:signalError}=await db.from("sitguru_live_signals").upsert(ids.map(recipient_user_id=>({
  event_id:eventId,recipient_user_id,event_type:`pack.followup.${input.event}`,
  resource_type:"pack_followups",resource_id:input.taskId,scope:"growth",
  paths:["/admin/pack-followups","/manager/pack-followups","/intern/pack-followups"],
  actor_user_id:input.actorId??null,actor_label:"SitGuru Pack Follow-Ups",resource_version:input.version
 })),{onConflict:"event_id,recipient_user_id",ignoreDuplicates:true}).select("recipient_user_id");
 if(signalError)throw new Error("Unable to reserve Pack Follow-Up alerts.");
 const newRecipients=uniqueUserIds((inserted??[]).map(row=>row.recipient_user_id));
 if(!newRecipients.length)return {delivered:0};
 const {error}=await db.from("notifications").insert(newRecipients.map(user_id=>({
  user_id,title:input.title,body:input.message,type:`workspace:pack.followup.${input.event}`,
  href:"/manager/pack-followups",link:"/manager/pack-followups",
  is_read:false,created_at:new Date().toISOString()
 })));
 if(error)throw new Error("Unable to deliver Pack Follow-Up alerts.");
 return {delivered:newRecipients.length};
}
export async function packEscalationRecipients(target:"manager"|"admin"|"both"){
 const db=createSupabaseAdminClient();
 const emails=target==="both"?["ava@sitguru.com","jason@sitguru.com"]:target==="manager"?["ava@sitguru.com"]:["jason@sitguru.com"];
 const {data}=await db.from("profiles").select("user_id,email").in("email",emails);
 return uniqueUserIds((data??[]).map(x=>x.user_id));
}
export async function dispatchPackReminderBatch(){
 const db=createSupabaseAdminClient();
 const now=new Date();
 const {data,error}=await db.from("pack_followups")
 .select("id,title,member_name,due_at,reminder_at,assigned_user_id,status")
 .in("status",["open","in_progress"]).gte("due_at",now.toISOString()).lte("reminder_at",now.toISOString())
 .order("reminder_at",{ascending:true}).limit(150);
 if(error)throw new Error("Unable to read Pack reminder queue.");
 let delivered=0,failed=0;
 for(const task of data??[]){
  if(!task.assigned_user_id||!task.reminder_at)continue;
  try{
   const result=await dispatchPackNotification({event:"reminder",taskId:task.id,userIds:[task.assigned_user_id],
    title:`Pack Follow-Up: ${task.member_name}`,message:`${task.title} is due ${new Date(task.due_at).toLocaleDateString("en-US")}. Open your team workspace to follow up.`,
    version:String(task.reminder_at)});
   delivered+=result.delivered;
  }catch(e){failed++;console.error("[pack-followups] Reminder failed",task.id,e instanceof Error?e.message:"unknown");}
 }
 return {scanned:(data??[]).length,delivered,failed};
}
