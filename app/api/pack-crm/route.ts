import { formatDisplayName } from "@/lib/gurus/display-name";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { crmActor,crmDetail,loadCrm } from "@/lib/pack-crm/server";
import { MEMBER_TYPES,STAGES,canSetStage } from "@/lib/pack-crm/types";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const key=z.string().min(3).max(240);
const create=z.object({action:z.literal("lead"),memberType:z.enum(MEMBER_TYPES),name:z.string().trim().min(1).max(180),email:z.union([z.string().trim().email().max(254),z.literal("")]),city:z.string().trim().max(100),state:z.string().trim().max(100),source:z.string().trim().max(200),contactPermission:z.boolean()});
const action=z.discriminatedUnion("action",[
 create,
 z.object({action:z.literal("stage"),key,stage:z.enum(STAGES)}),
 z.object({action:z.literal("assign"),key,ownerId:z.string().uuid().nullable()}),
 z.object({action:z.literal("activity"),key,channel:z.enum(["note","email","sitguru","phone","other"]),outcome:z.enum(["note","attempted","sent","reply_received","no_response"]),summary:z.string().trim().min(1).max(1500)}),
 z.object({action:z.literal("followup"),key,title:z.string().trim().min(1).max(180),dueAt:z.string().datetime({offset:true})})
]);
export async function GET(request:Request){
 const me=await crmActor();if(!me)return reply({error:"Access denied"},403);
 try{
 const selected=new URL(request.url).searchParams.get("key");
 if(selected){if(!key.safeParse(selected).success)return reply({error:"Invalid relationship"},400);const detail=await crmDetail(me,selected);if(!detail)return reply({error:"Relationship not found"},404);return reply({record:detail.record,timeline:detail.timeline,followups:detail.followups,team:detail.team});}
 const data=await loadCrm(me);return reply({records:data.records,team:data.team,warnings:data.warnings,actor:me});
 }catch(e){console.error("[pack-crm] Could not load",e instanceof Error?e.message:"unknown");return reply({error:"CRM is temporarily unavailable."},503);}
}
export async function POST(request:Request){
 if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid origin"},403);
 const me=await crmActor();if(!me)return reply({error:"Access denied"},403);
 const parsed=action.safeParse(await request.json().catch(()=>null));if(!parsed.success)return reply({error:"Invalid CRM fields"},400);
 const a=parsed.data,db=createSupabaseAdminClient();
 try{
 if(a.action==="lead"){
 const existing=await loadCrm(me);
 if(me.role!=="intern"&&a.email&&existing.records.some(r=>r.memberType===a.memberType&&r.email?.toLowerCase()===a.email.toLowerCase()))return reply({error:"A relationship with this email and category already exists."},409);
 const leadKey="lead:"+crypto.randomUUID();
 const {error}=await db.from("pack_crm_relationships").insert({relationship_key:leadKey,member_type:a.memberType,owner_user_id:me.id,stage:"prospect",lead_name:a.memberType==="partner"||a.memberType==="creator"?a.name:formatDisplayName(a.name,"Prospect"),lead_email:a.email||null,lead_city:a.city||null,lead_state:a.state||null,source_label:a.source,contact_permission:a.contactPermission,created_by:me.id});
 if(error)return reply({error:error.code==="23505"?"A prospect already exists for this email and category.":"Could not create prospect."},error.code==="23505"?409:500);
 return reply({key:leadKey},201);
 }
 const detail=await crmDetail(me,a.key);
 if(!detail)return reply({error:"Relationship not found"},404);
 const {record:r,overlay,team}=detail;
 if(a.action==="assign"&&(me.role==="intern"||(a.ownerId!==null&&!team.some(p=>p.id===a.ownerId))))return reply({error:"Only a manager may assign a relationship to a verified staff member."},403);
 if(a.action==="stage"&&!canSetStage(r.isLead,a.stage))return reply({error:"This stage is not available for this relationship."},400);
 if(a.action==="activity"&&a.channel!=="note"&&!r.contactAllowed)return reply({error:"Contact permission has not been recorded for this prospect."},403);
 if(a.action==="followup"&&new Date(a.dueAt).getTime()<=Date.now())return reply({error:"Choose a future follow-up date."},400);
 if(!overlay){
 const {error}=await db.from("pack_crm_relationships").insert({relationship_key:r.key,member_type:r.memberType,owner_user_id:r.ownerId,stage:r.stage,created_by:me.id});
 if(error)return reply({error:"Could not initialize relationship; refresh and retry."},409);
 }
 if(a.action==="followup"){
 const owner=r.ownerId||me.id;
 if(me.role==="intern"&&owner!==me.id)return reply({error:"Only assigned staff may schedule this task."},403);
 const memberType=["guru","pet_parent","partner"].includes(r.memberType)?r.memberType:"other";
 // Auto-import source pairs are unique; repeat tasks use only the CRM relationship key.
 const {data,error}=await db.from("pack_followups").insert({crm_relationship_key:r.key,member_type:memberType,member_user_id:r.userId,member_name:r.name,member_email:r.contactAllowed?r.email:null,task_type:"other",title:a.title,due_at:a.dueAt,reminder_at:new Date(new Date(a.dueAt).getTime()-86400000).toISOString(),assigned_user_id:owner,created_by:me.id}).select("id").single();
 if(error)return reply({error:"Could not schedule follow-up."},500);
 const logged=await db.from("pack_followup_activity").insert({followup_id:data.id,actor_user_id:me.id,action:"created",summary:"Scheduled from Pack Relationship Center"});
 return reply({ok:true,warning:logged.error?"Follow-up saved; activity log unavailable.":null});
 }
 if(a.action==="activity"){
 const {error}=await db.from("pack_crm_activity").insert({relationship_key:r.key,actor_user_id:me.id,action:a.channel,outcome:a.channel==="note"?"note":a.outcome,summary:a.summary});
 return error?reply({error:"Could not save activity."},500):reply({ok:true});
 }
 const changes=a.action==="assign"?{owner_user_id:a.ownerId}:{stage:a.stage};
 let update=db.from("pack_crm_relationships").update({...changes,updated_at:new Date().toISOString()}).eq("relationship_key",r.key);
 if(me.role==="intern")update=update.eq("owner_user_id",me.id);
 const {data:updated,error}=await update.select("relationship_key").maybeSingle();
 if(error||!updated)return reply({error:"Relationship changed or could not be updated. Refresh and retry."},409);
 const summary=a.action==="assign"?"Relationship owner changed to "+(team.find(p=>p.id===a.ownerId)?.name||"Unassigned"):"Stage changed from "+r.stage+" to "+a.stage;
 const logged=await db.from("pack_crm_activity").insert({relationship_key:r.key,actor_user_id:me.id,action:a.action==="assign"?"assignment":"stage",outcome:"updated",summary});
 return reply({ok:true,warning:logged.error?"Relationship updated; activity log unavailable.":null});
 }catch(e){console.error("[pack-crm] Could not save",e instanceof Error?e.message:"unknown");return reply({error:"Could not save CRM update."},500);}
}
