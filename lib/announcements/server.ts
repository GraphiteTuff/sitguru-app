import "server-only";
import { getAdminIdentity } from "@/lib/admin/access";
import { internshipActorKind } from "@/lib/internship/manager-access";
import { listInterns, listUniversities } from "@/lib/internship/queries";
import { listSelectableInternshipStaff } from "@/lib/internship/staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { internRecipients, MEMBER_AUDIENCES, type Target } from "./policy";

export async function announcementPublisher() {
  const actor = await getAdminIdentity();
  const kind = internshipActorKind({role:actor?.role,isSuperUser:actor?.isSuperUser});
  if (!actor || (kind !== "manager" && kind !== "supervisor")) return null;
  return {id:actor.id,kind,canAccessAdmin:actor.canAccessAdmin,loadedAt:Date.now()} as const;
}
type Publisher = NonNullable<Awaited<ReturnType<typeof announcementPublisher>>>;
export async function eligibleTargets(actor: Publisher) {
  const interns = await listInterns();
  const eligible = new Set(internRecipients(interns, actor, "interns").map(e=>e.id));
  return interns.filter(i => eligible.has(i.id));
}
export async function resolveTargets(actor: Publisher, audience: string): Promise<Target[]> {
  if ((MEMBER_AUDIENCES as readonly string[]).includes(audience)) {
    if (actor.kind !== "supervisor") return [];
    if (audience === "managers") return (await listSelectableInternshipStaff("manager")).map(i=>({kind:"member",id:i.id,userId:i.id,name:i.name.split(/\s+/)[0] || "Manager"}));
    const roles=audience === "company" ? ["guru","customer","pet_parent","ambassador"] : audience === "pet_parent" ? ["customer","pet_parent"] : [audience];
    const {data,error}=await supabaseAdmin.from("profiles").select("id,full_name,role,is_test_account,is_demo,is_archived,deleted_at").in("role",roles).limit(1000);
    if(error)throw new Error("Unable to resolve member audience.");
    if((data||[]).length>=1000)throw new Error("Audience exceeds the safe publish limit; narrow the audience.");
    const members:Target[]=(data||[]).filter(r=>!r.is_test_account&&!r.is_demo&&!r.is_archived&&!r.deleted_at).map(r=>({kind:"member",id:r.id,userId:r.id,name:String(r.full_name||"Member").split(/\s+/)[0]}));
    if(audience==="company")return [...members,...internRecipients(await eligibleTargets(actor),actor,"interns"),...(await resolveTargets(actor,"managers"))].filter((r,i,a)=>a.findIndex(x=>x.kind===r.kind&&x.id===r.id)===i);
    return members;
  }
  return internRecipients(await eligibleTargets(actor),actor,audience);
}
export async function publisherOptions(actor: Publisher) {
  const interns=await eligibleTargets(actor);
  const cohortIds=[...new Set(interns.map(i=>i.cohortId).filter(Boolean))];
  const [universities,cohorts]=await Promise.all([listUniversities(),cohortIds.length?supabaseAdmin.from("internship_cohorts").select("id,name").in("id",cohortIds):Promise.resolve({data:[]})]);
  return [{value:"interns",label:actor.kind === "manager" ? "All my assigned interns" : "All eligible interns"},...(cohorts.data||[]).map(c=>({value:`cohort:${c.id}`,label:`Cohort: ${c.name}`})),...universities.filter(u=>interns.some(i=>i.universityId===u.id)).map(u=>({value:`school:${u.id}`,label:`University: ${u.displayName||u.name}`})),...Array.from(new Map(interns.filter(i=>i.departmentId).map(i=>[i.departmentId,i.departmentName||"Project team"]))).map(([id,name])=>({value:`team:${id}`,label:`Team: ${name}`})),...interns.map(i=>({value:`intern:${i.id}`,label:`Individual: ${(i.preferredName||i.fullName).split(/\s+/)[0]}`})),...(actor.kind === "supervisor" ? [{value:"managers",label:"Internship managers"},{value:"guru",label:"Gurus"},{value:"pet_parent",label:"Pet Parents"},{value:"ambassador",label:"Ambassadors"},{value:"company",label:"Company-wide: external members, interns and managers"}] : [])];
}
export type Announcement = {id:string;title:string;body:string;sender_name:string;publisher_role:string;category:string;pinned:boolean;requires_ack:boolean;publish_at:string;due_at:string|null;expires_at:string|null;resource_href:string|null;archived_at:string|null;audience_label:string};
export type InboxItem = {announcement:Announcement;read_at:string|null;acknowledged_at:string|null;legacy?:boolean};
export async function loadInbox(kind:"intern"|"member",id:string): Promise<{items:InboxItem[];error:boolean}> {
  const now=new Date().toISOString();
  const {data,error}=await supabaseAdmin.from("site_announcements").select("*,receipt:site_announcement_recipients!inner(read_at,acknowledged_at)").eq("receipt.target_kind",kind).eq("receipt.target_id",id).is("archived_at",null).lte("publish_at",now).or(`expires_at.is.null,expires_at.gt.${now}`).order("pinned",{ascending:false}).order("publish_at",{ascending:false}).limit(100);
  const items:InboxItem[]=(data||[]).flatMap(row=>{const {receipt,...announcement}=row;const r=receipt?.[0];return r?[{announcement:announcement as Announcement,read_at:r.read_at,acknowledged_at:r.acknowledged_at}]:[];});
  let legacyError=false;
  if(kind==="intern"){
    const legacy=await supabaseAdmin.from("internship_announcements").select("id,title,body,publisher_role,created_at").eq("intern_id",id).order("created_at",{ascending:false}).limit(50);
    legacyError=Boolean(legacy.error);
    for(const row of legacy.data||[])items.push({legacy:true,read_at:row.created_at,acknowledged_at:null,announcement:{id:row.id,title:row.title,body:row.body,publisher_role:row.publisher_role,sender_name:row.publisher_role==="manager"?"Internship Instructor":"Internship Supervisor",category:"Internship updates",pinned:false,requires_ack:false,publish_at:row.created_at,due_at:null,expires_at:null,archived_at:null,resource_href:null,audience_label:"Individual"}});
  }
  items.sort((a,b)=>Number(b.announcement.pinned)-Number(a.announcement.pinned)||Date.parse(b.announcement.publish_at)-Date.parse(a.announcement.publish_at));
  return {items,error:Boolean(error)||legacyError};
}
export async function countUnreadAnnouncements(internId:string){
  const now=new Date().toISOString();
  const {count}=await supabaseAdmin.from("site_announcements").select("id,receipt:site_announcement_recipients!inner(target_id)",{count:"exact",head:true}).eq("receipt.target_kind","intern").eq("receipt.target_id",internId).is("receipt.read_at",null).is("archived_at",null).lte("publish_at",now).or(`expires_at.is.null,expires_at.gt.${now}`);
  return count||0;
}
