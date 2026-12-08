import "server-only";
import { formatDisplayName } from "@/lib/gurus/display-name";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {getAdminIdentity} from "@/lib/admin/access";
import {requireGrowthActor} from "@/lib/admin/growth/workplace";
import {validContactEmail} from "@/lib/pack-followups/member-contacts";
import {outreachSummary} from "@/lib/pack-followups/outreach";
import {canSeeRelationship,followupKey,sourceKey,contactOutcomeIsContact,type MemberType,type Stage,type Staff,type StaffOption,type Relationship,type ContactEvent,type FollowUp} from "./types";

const CAP=1000;
type Row=Record<string,unknown>;
const str=(value:unknown)=>typeof value==="string"?value.trim():"";
const first=(...values:unknown[])=>values.map(str).find(Boolean)||"";
const nullable=(value:unknown)=>str(value)||null;
const location=(city:unknown,state:unknown)=>[str(city),str(state)].filter(Boolean).join(", ");
const avatar=(...values:unknown[])=>values.map(str).find(v=>/^https:\/\//i.test(v))||null;
const nonDemo=(r:Row)=>!r.is_demo&&!r.is_test_account&&!r.is_archived;
type Base=Omit<Relationship,"stage"|"ownerId"|"taskCount"|"nextDue"|"lastContact"> & {defaultStage:Stage};
type TaskRow={id:string;crm_relationship_key:string|null;source_type:string|null;source_record_id:string|null;title:string;status:string;due_at:string;assigned_user_id:string};
type Overlay={relationship_key:string;member_type:MemberType;owner_user_id:string|null;stage:Stage;lead_name:string|null;lead_email:string|null;lead_city:string|null;lead_state:string|null;source_label:string;contact_permission:boolean;created_at:string};
export async function crmActor():Promise<Staff|null>{
 const admin=await getAdminIdentity();
 if(admin?.canAccessAdmin&&admin.isSuperUser)return {id:admin.id,role:"admin"};
 const growth=await requireGrowthActor();
 if(!growth.ok)return null;
 return {id:growth.actor.id,role:growth.actor.kind==="intern"?"intern":"manager"};
}
export async function crmStaff(me:Staff):Promise<StaffOption[]>{
 const db=createSupabaseAdminClient();
 const [admins,interns]=await Promise.all([
 db.from("admin_user_access").select("user_id,email").eq("is_active",true).in("role_key",["social_community_manager","admin","founder"]).limit(100),
 db.from("internship_interns").select("user_id,full_name").not("user_id","is",null).in("status",["active","approved","onboarded"]).limit(200)]);
 const map=new Map<string,string>([[me.id,"Me"]]);
 for(const a of admins.data??[])if(a.user_id)map.set(a.user_id,a.email?.toLowerCase()==="ava@sitguru.com"?"Ava Venezia":a.email||"Admin");
 for(const i of interns.data??[])if(i.user_id)map.set(i.user_id,formatDisplayName(i.full_name,"Team Intern"));
 return [...map].map(([id,name])=>({id,name})).sort((a,b)=>a.name.localeCompare(b.name));
}
export async function loadCrm(me:Staff){
 const db=createSupabaseAdminClient();
 const results=await Promise.all([
 db.from("gurus").select("id,user_id,slug,full_name,display_name,name,email,city,state,profile_photo_url,avatar_url,photo_url,image_url,is_public,is_bookable,profile_completion,created_at,is_demo,is_test_account,is_archived").order("created_at",{ascending:false}).limit(CAP),
 db.from("profiles").select("id,user_id,full_name,first_name,last_name,email,city,state,avatar_url,profile_photo_url,image_url,account_type,role,signup_source,created_at,deleted_at,is_demo,is_test_account,is_archived,account_status").order("created_at",{ascending:false}).limit(CAP),
 db.from("partners").select("id,owner_user_id,business_name,contact_name,email,city,state,status,created_at").order("created_at",{ascending:false}).limit(CAP),
 db.from("ambassadors").select("id,user_id,full_name,display_name,email,city,state,ambassador_photo_url,status,source,created_at,is_test_account,is_archived,archived_at").order("created_at",{ascending:false}).limit(CAP),
 db.from("creator_network_profiles").select("slug,owner_user_id,owner_email,public_name,organization,show_name,avatar_url,created_at,active").eq("active",true).order("created_at",{ascending:false}).limit(CAP),
 db.from("pack_crm_relationships").select("*").order("updated_at",{ascending:false}).limit(CAP),
 db.from("pack_followups").select("id,crm_relationship_key,source_type,source_record_id,title,status,due_at,assigned_user_id").order("due_at",{ascending:true}).limit(CAP),
 db.from("pack_crm_activity").select("relationship_key,outcome,created_at").in("outcome",["sent","reply_received"]).order("created_at",{ascending:false}).limit(CAP),
 db.from("pack_followup_activity").select("followup_id,summary,created_at").eq("action","note").order("created_at",{ascending:false}).limit(CAP)
 ]);
 if(results.slice(5).some(r=>r.error))throw Error("CRM records are temporarily unavailable. Verify the CRM migration.");
 const warnings:string[]=[];
 const labels=["Gurus","Pet Parents","Partners","Ambassadors","Creators"];
 const base:Base[]=[];
 const add=(r:Row,kind:MemberType,table:string,id:string,name:string,mail:unknown,user:unknown,source:string,defaultStage:Stage,photo:string|null,profileUrl:string|null=null,completion:number|null=null)=>{
 if(!id||!name)return;
 base.push({key:sourceKey(table,id),memberType:kind,name:kind==="partner"||kind==="creator"?name:formatDisplayName(name),email:validContactEmail(mail),location:location(r.city,r.state),avatar:photo,source,userId:nullable(user),defaultStage,isLead:false,contactAllowed:true,registeredAt:nullable(r.created_at),profileUrl,completion});
 };
 for(let i=0;i<5;i++){if(results[i].error)warnings.push(labels[i]+" source unavailable");else if((results[i].data??[]).length>=CAP)warnings.push(labels[i]+" limited to the latest "+CAP+" records");}
 for(const r of (results[0].data??[]) as Row[])if(nonDemo(r)){
 const slug=str(r.slug);
 add(r,"guru","gurus",str(r.id),first(r.display_name,r.full_name,r.name,"Unnamed Guru"),r.email,r.user_id,"SitGuru registration",r.is_bookable?"active":"onboarding",avatar(r.profile_photo_url,r.avatar_url,r.photo_url,r.image_url),r.is_public&&/^[a-zA-Z0-9_-]+$/.test(slug)?"/guru/"+encodeURIComponent(slug):null,typeof r.profile_completion==="number"?Math.min(100,Math.max(0,r.profile_completion)):null);
 }
 for(const r of (results[1].data??[]) as Row[]){
 const role=str(r.role).toLowerCase(),type=str(r.account_type).toLowerCase();
 if(!nonDemo(r)||r.deleted_at||["admin","guru","ambassador","manager","intern"].includes(role)||!(["customer","pet_parent"].includes(role)||["customer","pet_parent"].includes(type)))continue;
 add(r,"pet_parent","profiles",str(r.id),first(r.full_name,[str(r.first_name),str(r.last_name)].filter(Boolean).join(" "),"Unnamed Pet Parent"),r.email,r.user_id||r.id,first(r.signup_source,"SitGuru registration"),"registered",avatar(r.profile_photo_url,r.avatar_url,r.image_url));
 }
 for(const r of (results[2].data??[]) as Row[])add(r,"partner","partners",str(r.id),first(r.business_name,r.contact_name,"Unnamed partner"),r.email,r.owner_user_id,"Partner network",["active","approved"].includes(str(r.status))?"active":"registered",null);
 for(const r of (results[3].data??[]) as Row[])if(nonDemo(r)&&!r.archived_at)add(r,"ambassador","ambassadors",str(r.id),first(r.full_name,r.display_name,"Unnamed ambassador"),r.email,r.user_id,first(r.source,"Ambassador program"),["active","approved"].includes(str(r.status))?"active":"onboarding",avatar(r.ambassador_photo_url));
 for(const r of (results[4].data??[]) as Row[])add(r,"creator","creator_network_profiles",str(r.slug),first(r.public_name,r.show_name,r.organization,"Unnamed creator"),r.owner_email,r.owner_user_id,"Creator network","active",avatar(r.avatar_url));
 const overlays=(results[5].data??[]) as Overlay[],overlayMap=new Map(overlays.map(r=>[r.relationship_key,r]));
 const tasks=(results[6].data??[]) as TaskRow[];
 const taskMap=new Map<string,TaskRow[]>();
 for(const t of tasks){const key=followupKey(t);if(key)taskMap.set(key,[...(taskMap.get(key)??[]),t]);}
 const contactMap=new Map<string,string>();
 function contact(key:string,at:string){if(!contactMap.has(key)||at>(contactMap.get(key)||""))contactMap.set(key,at);}
 for(const r of results[7].data??[])contact(r.relationship_key,r.created_at);
 const taskKeys=new Map(tasks.map(t=>[t.id,followupKey(t)]));
 for(const r of results[8].data??[]){const key=taskKeys.get(r.followup_id),outcome=outreachSummary(r.summary)?.result;if(key&&outcome&&contactOutcomeIsContact(outcome))contact(key,r.created_at);}
 for(const r of overlays.filter(o=>o.relationship_key.startsWith("lead:")))base.push({key:r.relationship_key,memberType:r.member_type,name:r.member_type==="partner"||r.member_type==="creator"?r.lead_name||"Prospect":formatDisplayName(r.lead_name,"Prospect"),email:r.contact_permission?validContactEmail(r.lead_email):null,location:location(r.lead_city,r.lead_state),avatar:null,source:r.source_label||"Staff outreach",userId:null,defaultStage:"prospect",isLead:true,contactAllowed:r.contact_permission,registeredAt:null,profileUrl:null,completion:null});
 const records:Relationship[]=base.map(({defaultStage,...r})=>{
 const o=overlayMap.get(r.key);const linked=taskMap.get(r.key)??[];const open=linked.filter(t=>!["done","cancelled"].includes(t.status));
 const ownerId=o?o.owner_user_id:open[0]?.assigned_user_id??linked[0]?.assigned_user_id??null;
 return {...r,source:o?.source_label||r.source,stage:o?.stage??defaultStage,ownerId,taskCount:linked.length,nextDue:open[0]?.due_at??null,lastContact:contactMap.get(r.key)??null};
 }).filter(r=>canSeeRelationship(me,r));
 if(results.slice(5).some(r=>(r.data??[]).length>=CAP))warnings.push("Relationship and activity summaries are limited to the latest "+CAP+" records per source.");
 return {records,taskMap,warnings,team:await crmStaff(me),overlayMap};
}
export async function crmDetail(me:Staff,key:string){
 const data=await loadCrm(me);
 const record=data.records.find(r=>r.key===key);
 if(!record)return null;
 const db=createSupabaseAdminClient();
 const linked=(data.taskMap.get(key)??[]).filter(t=>me.role!=="intern"||t.assigned_user_id===me.id);
 const [events,pack]=await Promise.all([
 db.from("pack_crm_activity").select("id,actor_user_id,action,outcome,summary,created_at").eq("relationship_key",key).order("created_at",{ascending:false}).limit(200),
 linked.length?db.from("pack_followup_activity").select("id,actor_user_id,action,summary,created_at").in("followup_id",linked.map(t=>t.id)).order("created_at",{ascending:false}).limit(200):Promise.resolve({data:[],error:null})
 ]);
 if(events.error||pack.error)throw Error("Relationship history is unavailable.");
 const timeline:ContactEvent[]=[...(events.data??[]).map(r=>({id:r.id,actorId:r.actor_user_id,action:r.action,outcome:r.outcome,summary:r.summary,at:r.created_at})),...(pack.data??[]).map(r=>{const o=outreachSummary(r.summary);return {id:r.id,actorId:r.actor_user_id,action:o?.channel||r.action,outcome:o?.result||"updated",summary:o?.note||r.summary,at:r.created_at};})].sort((a,b)=>b.at.localeCompare(a.at));
 const followups:FollowUp[]=linked.map(t=>({id:t.id,title:t.title,status:t.status,dueAt:t.due_at,ownerId:t.assigned_user_id}));
 return {record,timeline,followups,team:data.team,overlay:data.overlayMap.get(key)};
}
