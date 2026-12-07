import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type Task = { member_type:string; member_email:string|null; member_user_id:string|null; source_type:string|null; source_record_id:string|null };
type Source = {id:string; user_id?:string|null; owner_user_id?:string|null; email:string|null; city:string|null; state:string|null; slug?:string|null; is_public?:boolean|null};
export function validContactEmail(value:unknown):string|null {
  if(typeof value!=="string")return null;
  const email=value.trim();
  return email.length<=254 && /^[^\s@<>,;?&#%:/\\]+@[^\s@<>,;?&#%:/\\]+\.[^\s@<>,;?&#%:/\\]+$/.test(email)?email:null;
}
/** Only resolve contact details from trusted auto-import source IDs. Never look up arbitrary user IDs supplied in manual tasks. */
export async function attachFollowUpContacts<T extends Task>(tasks:T[]){
  const db=createSupabaseAdminClient();
  const ids=(kind:string)=>[...new Set(tasks.filter(t=>t.source_type===kind&&t.source_record_id).map(t=>t.source_record_id as string))];
  const guruIds=ids("gurus"), profileIds=ids("profiles"), partnerIds=ids("partners");
  const results=await Promise.all([
    guruIds.length?db.from("gurus").select("id,user_id,email,city,state,slug,is_public").in("id",guruIds):Promise.resolve({data:[],error:null}),
    profileIds.length?db.from("profiles").select("id,user_id,email,city,state").in("id",profileIds):Promise.resolve({data:[],error:null}),
    partnerIds.length?db.from("partners").select("id,owner_user_id,email,city,state").in("id",partnerIds):Promise.resolve({data:[],error:null})
  ]);
  const kinds=["gurus","profiles","partners"];
  const sources=new Map<string,Source>();
  results.forEach((result,i)=>{
    if(result.error){console.warn("[pack-followups] Contact lookup unavailable for",kinds[i]);return;}
    for(const row of (result.data??[]) as Source[])sources.set(kinds[i]+":"+row.id,row);
  });
  return tasks.map(task=>{
    const expected=task.member_type==="guru"?"gurus":task.member_type==="pet_parent"?"profiles":task.member_type==="partner"?"partners":null;
    const candidate=expected===task.source_type?sources.get(task.source_type+":"+task.source_record_id):undefined;
    const row=candidate&&(!task.member_user_id||(candidate.user_id??candidate.owner_user_id)===task.member_user_id)?candidate:undefined;
    // A verified source is authoritative, even when its email is missing.
    const email=validContactEmail(row?row.email:!task.source_type&&!task.source_record_id?task.member_email:null);
    const slug=row?.is_public&&task.member_type==="guru"&&typeof row.slug==="string"&&/^[a-zA-Z0-9_-]+$/.test(row.slug)?row.slug:null;
    return {...task,member_email:email,member_contact_email:email,member_contact_location:row?[row.city,row.state].filter(Boolean).join(", "):"",member_profile_url:slug?"/guru/"+encodeURIComponent(slug):null};
  });
}
