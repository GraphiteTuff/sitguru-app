import { formatDisplayName } from "@/lib/gurus/display-name";
import { attachFollowUpContacts } from "@/lib/pack-followups/member-contacts";
import { attachFollowUpAvatars } from "@/lib/pack-followups/member-avatars";
import { dispatchPackNotification,packEscalationRecipients } from "@/lib/pack-followups/notifications";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGrowthActor } from "@/lib/admin/growth/workplace";
import { getAdminIdentity } from "@/lib/admin/access";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control":"private, no-store" };
const taskInput=z.object({
 member_type:z.enum(["guru","pet_parent","partner","other"]),
 member_user_id:z.string().uuid().nullish(),
 member_name:z.string().trim().min(1).max(180),
 member_email:z.union([z.string().email().max(254),z.literal("")]).optional(),
 task_type:z.enum(["welcome","profile","referral","support","other"]),
 title:z.string().trim().min(1).max(180),
 notes:z.string().max(3000).default(""),
 due_at:z.string().datetime({offset:true}),
 reminder_at:z.string().datetime({offset:true}).nullish(),
 assigned_user_id:z.string().uuid()
});
const actionInput=z.discriminatedUnion("action",[
 z.object({action:z.literal("status"),id:z.string().uuid(),status:z.enum(["open","in_progress","done","cancelled"]),outcome:z.string().max(3000).optional()}),
 z.object({action:z.literal("escalate"),id:z.string().uuid(),target:z.enum(["manager","admin","both"]),priority:z.enum(["normal","urgent"]),reason:z.string().trim().min(5).max(2000)}),
 z.object({action:z.literal("resolve"),id:z.string().uuid(),resolution:z.string().trim().min(5).max(2000)}),
 z.object({action:z.literal("reassign"),id:z.string().uuid(),assigned_user_id:z.string().uuid()}),
 z.object({action:z.literal("outreach"),id:z.string().uuid(),channel:z.enum(["email","sitguru","phone","other"]),result:z.enum(["sent","reply_received","no_response","attempted"]),summary:z.string().trim().min(1).max(1000)}),
 z.object({action:z.literal("reschedule"),id:z.string().uuid(),due_at:z.string().datetime({offset:true})})
]);
type Staff={id:string;role:"admin"|"manager"|"intern"};
async function staff():Promise<Staff|null>{
 const admin=await getAdminIdentity();
 if(admin?.canAccessAdmin && admin.isSuperUser)return {id:admin.id,role:"admin"};
 const growth=await requireGrowthActor();
 if(growth.ok)return {id:growth.actor.id,role:growth.actor.kind};
 if(admin?.canAccessAdmin)return {id:admin.id,role:"admin"};
 return null;
}
type StaffOption={id:string;name:string;role:"admin"|"manager"|"intern"};
async function staffOptions(me:Staff):Promise<StaffOption[]>{
 const db=createSupabaseAdminClient();
 const map=new Map<string,StaffOption>([[me.id,{id:me.id,name:"Me",role:me.role}]]);
 const {data:leaders}=await db.from("admin_user_access").select("user_id,email,role_key").eq("is_active",true).in("role_key",["social_community_manager","admin","founder"]).limit(100);
 for(const leader of leaders??[]){if(!leader.user_id)continue;map.set(leader.user_id,{id:leader.user_id,name:leader.email?.toLowerCase()==="ava@sitguru.com"?"Ava Venezia":leader.email||"Admin",role:leader.role_key==="social_community_manager"?"manager":"admin"});}
 const {data:interns}=await db.from("internship_interns").select("user_id,full_name,status,manager_user_id").not("user_id","is",null).in("status",["active","approved","onboarded"]).limit(150);
 for(const item of interns??[]){
   if(item.user_id)map.set(item.user_id,{id:item.user_id,name:formatDisplayName(item.full_name,"Team Intern"),role:"intern"});
   if(item.manager_user_id)map.set(item.manager_user_id,{id:item.manager_user_id,name:"Ava / Growth Manager",role:"manager"});
 }
 return [...map.values()].sort((a,b)=>a.role.localeCompare(b.role)||a.name.localeCompare(b.name));
}
function originOk(request:Request){return request.headers.get("origin")===new URL(request.url).origin;}
export async function GET(){
 const me=await staff();if(!me)return NextResponse.json({error:"Access denied"},{status:403,headers});
 let query=createSupabaseAdminClient().from("pack_followups").select("*").order("due_at",{ascending:true}).limit(300);
 if(me.role==="intern")query=query.or(`assigned_user_id.eq.${me.id},created_by.eq.${me.id}`);
 const {data,error}=await query;
 const team=await staffOptions(me);
 const taskRows=error?[]:(await attachFollowUpContacts(await attachFollowUpAvatars(data??[]))).map(task=>({...task,member_name:task.member_type==="guru"||task.member_type==="pet_parent"?formatDisplayName(task.member_name,"Member"):task.member_name}));
 const ids=(data??[]).map(row=>row.id);
 const {data:activity}=ids.length?await createSupabaseAdminClient().from("pack_followup_activity").select("followup_id,actor_user_id,action,summary,created_at").in("followup_id",ids).order("created_at",{ascending:false}).limit(500):{data:[]};
 return NextResponse.json(error?{error:"Follow-ups unavailable. Apply the database migration first."}:{tasks:taskRows,activity:activity??[],actor:me,team},{status:error?503:200,headers});
}
export async function POST(request:Request){
 if(!originOk(request))return NextResponse.json({error:"Invalid origin"},{status:403,headers});
 const me=await staff();if(!me)return NextResponse.json({error:"Access denied"},{status:403,headers});
 const parsed=taskInput.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Invalid follow-up fields"},{status:400,headers});
 const team=await staffOptions(me);
 if(!team.some(item=>item.id===parsed.data.assigned_user_id))return NextResponse.json({error:"Select a verified staff member."},{status:400,headers});
 if(me.role==="intern"&&parsed.data.assigned_user_id!==me.id)return NextResponse.json({error:"Interns can create their own follow-ups; ask Ava to reassign tasks."},{status:403,headers});
 const db=createSupabaseAdminClient();
 const {data,error}=await db.from("pack_followups").insert({...parsed.data,member_name:parsed.data.member_type==="guru"||parsed.data.member_type==="pet_parent"?formatDisplayName(parsed.data.member_name,"Member"):parsed.data.member_name,created_by:me.id}).select("*").single();
 if(data)await db.from("pack_followup_activity").insert({followup_id:data.id,actor_user_id:me.id,action:"created",summary:"Follow-up created"});
 return NextResponse.json(error?{error:"Could not save follow-up"}:{task:data},{status:error?500:201,headers});
}
export async function PATCH(request:Request){
 if(!originOk(request))return NextResponse.json({error:"Invalid origin"},{status:403,headers});
 const me=await staff();if(!me)return NextResponse.json({error:"Access denied"},{status:403,headers});
 const parsed=actionInput.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Invalid follow-up update"},{status:400,headers});
 const db=createSupabaseAdminClient();
 const {data:existing,error:readError}=await db.from("pack_followups").select("*").eq("id",parsed.data.id).maybeSingle();
 if(readError||!existing)return NextResponse.json({error:"Task not found"},{status:404,headers});
 if(me.role==="intern"&&existing.assigned_user_id!==me.id&&existing.created_by!==me.id)return NextResponse.json({error:"Only the owner or creator can update this task"},{status:403,headers});
 const action=parsed.data;
 if(["resolve","reassign"].includes(action.action)&&me.role==="intern")return NextResponse.json({error:"A manager or Admin must resolve escalations"},{status:403,headers});
 if(action.action==="outreach"){
   const {error}=await db.from("pack_followup_activity").insert({followup_id:action.id,actor_user_id:me.id,action:"note",summary:`Outreach | ${action.channel} | ${action.result} | ${action.summary}`});
   return NextResponse.json(error?{error:"Could not record outreach"}:{ok:true},{status:error?500:200,headers});
 }
 const changes:Record<string,unknown>={updated_at:new Date().toISOString()};
 if(action.action==="status"){
   if(existing.escalation_status==="open"&&action.status==="done")return NextResponse.json({error:"Resolve the escalation before completing this follow-up"},{status:409,headers});
   changes.status=action.status;changes.outcome=action.outcome??null;changes.completed_at=action.status==="done"?new Date().toISOString():null;
 }else if(action.action==="escalate"){
   changes.escalation_status="open";changes.escalation_target=action.target;changes.escalation_priority=action.priority;changes.escalation_reason=action.reason;
   changes.escalated_by=me.id;changes.escalated_at=new Date().toISOString();changes.resolution=null;
 }else if(action.action==="reschedule"){
   const due=new Date(action.due_at);
   if(due.getTime()<=Date.now())return NextResponse.json({error:"Choose a future follow-up date."},{status:400,headers});
   if(existing.status==="cancelled")return NextResponse.json({error:"Cancelled tasks cannot be rescheduled."},{status:409,headers});
   changes.due_at=due.toISOString();changes.reminder_at=new Date(due.getTime()-86400000).toISOString();changes.status="open";changes.completed_at=null;changes.outcome=null;
 }else if(action.action==="reassign"){
   const team=await staffOptions(me);
   if(!team.some(item=>item.id===action.assigned_user_id))return NextResponse.json({error:"Select a verified staff member."},{status:400,headers});
   changes.assigned_user_id=action.assigned_user_id;
 }else{
   if(existing.escalation_status!=="open")return NextResponse.json({error:"There is no open escalation"},{status:409,headers});
   changes.escalation_status="resolved";changes.resolution=action.resolution;changes.resolved_by=me.id;changes.resolved_at=new Date().toISOString();
 }
 const {data,error}=await db.from("pack_followups").update(changes).eq("id",action.id).select("*").single();
 if(!error&&data){
   await db.from("pack_followup_activity").insert({followup_id:action.id,actor_user_id:me.id,action:action.action==="escalate"?"escalated":action.action==="resolve"?"resolved":action.action==="reassign"?"reassigned":action.action==="reschedule"?"note":"status",summary:action.action==="status"?action.status:action.action==="escalate"?`${action.target}: ${action.reason}`:action.action==="resolve"?action.resolution:action.action==="reschedule"?`Next follow-up scheduled: ${action.due_at} (previous due ${existing.due_at}; previous status ${existing.status})`:"Task reassigned"});
 }
 if(!error&&data&&action.action==="escalate"){
   try{
    const recipients=await packEscalationRecipients(action.target);
    await dispatchPackNotification({event:"escalation",taskId:action.id,userIds:recipients,
      title:`Pack Follow-Up ${action.priority==="urgent"?"URGENT":""}: ${existing.member_name}`,
      message:action.reason,actorId:me.id,version:String(data.escalated_at)});
   }catch(err){console.error("[pack-followups] escalation alert failed",err);}
 }
 return NextResponse.json(error?{error:"Could not update task"}:{task:data},{status:error?500:200,headers});
}
