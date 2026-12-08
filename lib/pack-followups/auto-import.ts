import { formatDisplayName } from "@/lib/gurus/display-name";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const IMPORT_DAYS=30;
const DAY_MS=86_400_000;
type Candidate={
  source:"gurus"|"profiles"|"partners";
  sourceId:string;
  userId:string|null;
  category:"guru"|"pet_parent"|"partner";
  name:string;
  email:string|null;
  registeredAt:string;
  priority:number;
};
const clean=(value:unknown)=>typeof value==="string"?value.trim():"";
const mail=(value:unknown)=>clean(value).toLowerCase();
function dedupeKey(row:Candidate){
  return row.email?`${row.category}:email:${mail(row.email)}`:`${row.category}:user:${row.userId||row.sourceId}`;
}
function normalizeRows(rows:Candidate[]){
  const chosen=new Map<string,Candidate>();
  for(const row of rows){
    if(!row.name.trim())continue;
    const key=dedupeKey(row);
    const previous=chosen.get(key);
    if(!previous||row.priority>previous.priority||
      (row.priority===previous.priority&&row.registeredAt>previous.registeredAt))chosen.set(key,row);
  }
  return [...chosen.values()].sort((a,b)=>a.registeredAt.localeCompare(b.registeredAt));
}
async function readCandidates(cutoff:string){
  const db=createSupabaseAdminClient();
  const [gurus,profiles,partners,roles]=await Promise.all([
    db.from("gurus").select("id,user_id,created_at,full_name,display_name,name,email,admin_status,application_status,is_archived,is_demo,is_test_account").gte("created_at",cutoff).order("created_at",{ascending:false}).limit(600),
    db.from("profiles").select("id,user_id,created_at,full_name,first_name,last_name,email,account_type").gte("created_at",cutoff).order("created_at",{ascending:false}).limit(600),
    db.from("partners").select("id,owner_user_id,created_at,business_name,contact_name,email,status").gte("created_at",cutoff).order("created_at",{ascending:false}).limit(600),
    db.from("user_roles").select("user_id,role").in("role",["customer","pet_parent"]).limit(5000)
  ]);
  if(gurus.error||profiles.error||partners.error||roles.error)
    throw new Error("Member registration lookup failed.");
  const parentIds=new Set((roles.data||[]).map(item=>item.user_id));
  const candidates:Candidate[]=[];
  for(const row of gurus.data||[]){
    const name=clean(row.full_name)||clean(row.display_name)||clean(row.name);
    if(!name||!row.id)continue;
    const bookable=["bookable","approved"].includes(clean(row.application_status).toLowerCase());
    const suspended=["suspended","rejected","blocked"].includes(clean(row.application_status).toLowerCase());
    if(suspended||row.is_archived||row.is_demo||row.is_test_account||clean(row.application_status).toLowerCase()==="archived")continue;
    candidates.push({source:"gurus",sourceId:row.id,userId:row.user_id||null,category:"guru",name:formatDisplayName(name),email:clean(row.email)||null,registeredAt:row.created_at,priority:bookable?3:1});
  }
  for(const row of profiles.data||[]){
    const type=clean(row.account_type).toLowerCase();
    if(type==="guru"||type==="admin"||type==="ambassador"||type==="manager"||type==="intern")continue;
    if(type!=="customer"&&type!=="pet_parent"&&!(row.user_id&&parentIds.has(row.user_id)))continue;
    const name=clean(row.full_name)||[clean(row.first_name),clean(row.last_name)].filter(Boolean).join(" ");
    if(!name||!row.id)continue;
    candidates.push({source:"profiles",sourceId:row.id,userId:row.user_id||null,category:"pet_parent",name:formatDisplayName(name),email:clean(row.email)||null,registeredAt:row.created_at,priority:2});
  }
  for(const row of partners.data||[]){
    if(["rejected","archived","inactive"].includes(clean(row.status).toLowerCase()))continue;
    const name=clean(row.business_name)||clean(row.contact_name);
    if(!name||!row.id)continue;
    candidates.push({source:"partners",sourceId:row.id,userId:row.owner_user_id||null,category:"partner",name,email:clean(row.email)||null,registeredAt:row.created_at,priority:2});
  }
  return normalizeRows(candidates);
}
/** Imports tasks only. This function never sends welcome emails or contacts members. */
export async function importRecentPackMembers(options:{days?:number;dryRun?:boolean}={}){
  const days=options.days??IMPORT_DAYS;
  if(days!==30)throw Error("Only the approved 30-day member window can be imported.");
  const db=createSupabaseAdminClient();
  const {data:manager,error:managerError}=await db.from("admin_user_access")
    .select("user_id").eq("is_active",true).eq("role_key","social_community_manager")
    .ilike("email","ava@sitguru.com").maybeSingle();
  if(managerError||!manager?.user_id)throw Error("Ava's active staff account could not be verified. No tasks were imported.");
  const cutoff=new Date(Date.now()-days*DAY_MS).toISOString();
  const candidates=await readCandidates(cutoff);
  const {data:current,error:existingError}=await db.from("pack_followups")
    .select("member_type,member_user_id,member_email,source_type,source_record_id").limit(3000);
  if(existingError)throw Error("Could not verify existing follow-ups.");
  const existingSource=new Set((current||[]).filter(x=>x.source_type&&x.source_record_id).map(x=>`${x.source_type}:${x.source_record_id}`));
  const existingPerson=new Set((current||[]).map(x=>
    x.member_email?`${x.member_type}:email:${mail(x.member_email)}`:x.member_user_id?`${x.member_type}:user:${x.member_user_id}`:""
  ).filter(Boolean));
  const eligible=candidates.filter(row=>!existingSource.has(`${row.source}:${row.sourceId}`)&&!existingPerson.has(dedupeKey(row)));
  const totals={gurus:0,petParents:0,partners:0};
  for(const c of candidates){if(c.category==="guru")totals.gurus++;if(c.category==="pet_parent")totals.petParents++;if(c.category==="partner")totals.partners++;}
  if(options.dryRun)return {windowDays:days,candidates:totals,eligible:eligible.length,created:0,skipped:candidates.length-eligible.length,dryRun:true};
  let created=0,failed=0;
  for(const [idx,row] of eligible.entries()){
    // Spread initial outreach over the next week rather than creating 30 days of overdue items.
    const due=new Date(Date.now()+(1+idx%7)*DAY_MS);
    due.setUTCHours(15,0,0,0);
    const reminder=new Date(due.getTime()-DAY_MS);
    const taskType=row.category==="partner"?"referral":"welcome";
    const title=row.category==="guru"?"Personal Guru welcome and profile check":row.category==="pet_parent"?"Pet Parent welcome and care-matching check":"Partner relationship welcome and next steps";
    const {data,error}=await db.from("pack_followups").insert({
      member_type:row.category,member_user_id:row.userId,member_name:row.name,member_email:row.email,
      task_type:taskType,title,due_at:due.toISOString(),reminder_at:reminder.toISOString(),
      assigned_user_id:manager.user_id,created_by:manager.user_id,
      notes:`Auto-queued from ${row.category.replace("_"," ")} registration (past 30 days). Review prior outreach before contacting. Registration: ${row.registeredAt.slice(0,10)}.`,
      source_type:row.source,source_record_id:row.sourceId
    }).select("id").single();
    if(error){if(error.code!=="23505"){failed++;console.error("[pack-import] Could not queue",row.category,error.code);}continue;}
    created++;
    if(data?.id)await db.from("pack_followup_activity").insert({
      followup_id:data.id,actor_user_id:manager.user_id,action:"created",
      summary:"Automatically queued from a recent registration; outreach not yet sent"
    });
  }
  return {windowDays:days,candidates:totals,eligible:eligible.length,created,skipped:candidates.length-eligible.length,failed,dryRun:false};
}
