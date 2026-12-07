import { NextResponse } from "next/server";
import { z } from "zod";
import { anthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";
import { getAdminIdentity } from "@/lib/admin/access";
import { requireGrowthActor } from "@/lib/admin/growth/workplace";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSitGuruAiModel,isSitGuruAiConfigured } from "@/lib/messaging/ai-model";
import { outreachDraft,outreachSummary } from "@/lib/pack-followups/outreach";

export const dynamic="force-dynamic";
export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store"};
const input=z.object({id:z.string().uuid()});
export async function POST(request:Request){
 if(request.headers.get("origin")!==new URL(request.url).origin)return NextResponse.json({error:"Invalid origin"},{status:403,headers});
 const admin=await getAdminIdentity();
 const growth=admin?.canAccessAdmin&&admin.isSuperUser?null:await requireGrowthActor();
 const me=admin?.canAccessAdmin&&admin.isSuperUser?{id:admin.id,role:"admin"}:growth?.ok?{id:growth.actor.id,role:growth.actor.kind}:admin?.canAccessAdmin?{id:admin.id,role:"admin"}:null;
 if(!me)return NextResponse.json({error:"Access denied"},{status:403,headers});
 const parsed=input.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Invalid task"},{status:400,headers});
 const db=createSupabaseAdminClient();
 const {data:task,error}=await db.from("pack_followups").select("id,member_name,member_type,task_type,assigned_user_id,created_by").eq("id",parsed.data.id).maybeSingle();
 if(error||!task||(me.role==="intern"&&task.assigned_user_id!==me.id&&task.created_by!==me.id))return NextResponse.json({error:"Task not found"},{status:404,headers});
 const {data:logs}=await db.from("pack_followup_activity").select("summary").eq("followup_id",task.id).eq("action","note").order("created_at",{ascending:false}).limit(100);
 const outcomes=(logs??[]).map(a=>outreachSummary(a.summary)).filter(a=>a!==null);
 const contacted=outcomes.some(a=>a?.result==="sent"||a?.result==="reply_received");
 const fallback=outreachDraft({name:task.member_name,memberType:task.member_type,taskType:task.task_type,hasContact:contacted});
 if(isSitGuruAiConfigured()){
  try{
   const result=await generateText({
    model:anthropic(getSitGuruAiModel()),
    system:"You are Scout, SitGuru's outreach writing assistant. Write only the body paragraphs of a short, friendly personal check-in email from the SitGuru community team. No greeting, name, subject, signature, links, promises, invented facts or private information. Ask an appropriate question based on the member category and purpose. Do not claim there was a previous successful contact unless contacted is true. Do not send anything. Output plain text only.",
    prompt:JSON.stringify({memberCategory:task.member_type,purpose:task.task_type,contacted,lastOutcome:outcomes[0]?.result??null}),
    temperature:0.4,maxTokens:250
   });
   if(result.text.trim()){
    const name=String(task.member_name).trim().split(/\s+/)[0]||"there";
    return NextResponse.json({subject:fallback.subject,body:"Hi "+name+",\n\n"+result.text.trim()+"\n\nWarmly,\nThe SitGuru Community Growth Team",mode:"ai"},{headers});
   }
  }catch{console.warn("[pack-outreach] Scout draft unavailable; using template.");}
 }
 return NextResponse.json({...fallback,mode:"template"},{headers});
}
