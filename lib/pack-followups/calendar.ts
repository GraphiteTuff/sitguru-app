import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ManagerScheduleItem } from "@/lib/internship/manager-dashboard";

/** Use the existing SitGuru calendar as the single source of display, never mirror tasks to separate event rows. */
export async function packFollowUpCalendarEvents(input:{actorId:string;audience:"manager"|"intern"}):Promise<ManagerScheduleItem[]> {
 const db=createSupabaseAdminClient();
 let query=db.from("pack_followups").select("id,member_name,title,due_at,assigned_user_id,status").in("status",["open","in_progress"]).order("due_at").limit(300);
 if(input.audience==="intern") query=query.eq("assigned_user_id",input.actorId);
 const {data,error}=await query;
 if(error){console.error("[pack-followups] calendar unavailable",error.message);return [];}
 return (data??[]).map(task=>({
  id:`pack-followup-${task.id}`,
  date:String(task.due_at).slice(0,10),
  title:`Pack follow-up: ${task.member_name} — ${task.title}`,
  kind:"deadline" as const,
  time:new Date(task.due_at).toLocaleTimeString("en-US",{timeZone:"America/New_York",hour:"numeric",minute:"2-digit"}),
  href:input.audience==="manager"?"/manager/pack-followups":"/intern/pack-followups"
 }));
}
