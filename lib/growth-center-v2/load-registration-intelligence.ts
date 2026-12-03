import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isLivePetParentProfile } from "@/lib/admin/customers/pet-parents";
import { lookupZipLocation } from "@/lib/location/zip-lookup";
import { normalizeRegistrationSource, registrationEligible, registrationLocation, registrationWindow, text, type Registration, type RegistrationType } from "./registration-intelligence";

type Row = Record<string, unknown>;
const PROFILE = "id,user_id,role,account_type,signup_role,signup_source,created_at,city,state,zip_code,service_city,service_state,service_zip,is_demo,is_test_account,is_archived,archived_at,deleted_at,admin_status";
const specs = [
  ["gurus","id,profile_id,user_id,created_at,city,state,zip_code,service_city,service_state,service_zip,is_demo,is_test_account,is_archived,admin_status,status"],
  ["profiles",PROFILE],
  ["ambassadors","id,user_id,created_at,city,state,zip_code,base_zip_code,source,is_test_account,is_archived,archived_at,admin_status,status"],
  ["partners","id,application_id,owner_user_id,created_at,city,state,zip_code,status"],
  ["partner_applications","id,applicant_user_id,created_at,city,state,zip_code,status"],
] as const;

async function loadRows(table: string, columns: string, start: string, end: string) {
  const rows: Row[] = [];
  try {
    for(let offset=0; offset<20000; offset+=500) {
      const {data,error} = await supabaseAdmin.from(table).select(columns).gte("created_at",start).lt("created_at",end).order("created_at").order("id").range(offset,offset+499);
      if(error) return { rows: [] as Row[], issue: table+" unavailable" };
      const page = (data || []) as unknown as Row[];
      rows.push(...page);
      if(page.length<500) return {rows,issue:""};
    }
    return {rows,issue:table+" reached reporting limit; totals are partial"};
  } catch { return {rows: [] as Row[],issue:table+" unavailable"}; }
}

export async function loadRegistrationIntelligence(period: string) {
  const window = registrationWindow(period);
  const results = await Promise.all(specs.map(([table,cols])=>loadRows(table,cols,window.priorStart,window.end)));
  const [gurus,profiles,ambassadors,partners,applications] = results.map(r=>r.rows);
  const issues = results.map(r=>r.issue).filter(Boolean);
  const records: Registration[] = [];
  const ids = new Set<string>();
  const profileById = new Map<string,Row>();
  for(const profile of profiles) {
    if(text(profile.id)) profileById.set(text(profile.id),profile);
    if(text(profile.user_id)) profileById.set(text(profile.user_id),profile);
  }
  // Only observed attribution from the member's recorded source is used.
  // Do not infer a campaign or staff owner from time or geographic proximity.
  function add(row: Row,type: RegistrationType,kind?:Registration["kind"]) {
    const id = text(row.id);
    const createdAt = text(row.created_at);
    if(!id || !Number.isFinite(Date.parse(createdAt)) || !registrationEligible(row)) return;
    const key = type+":"+id;
    if(ids.has(key)) return;
    const profile = profileById.get(text(row.profile_id)) || profileById.get(text(row.user_id)) || profileById.get(text(row.owner_user_id)) || profileById.get(text(row.applicant_user_id));
    if(profile && !registrationEligible(profile)) return;
    ids.add(key);
    const location = registrationLocation(row);
    const fallback = profile ? registrationLocation(profile) : {city:"",state:"",zip:""};
    // Do not combine incompatible home and service locations.
    const place = location.city || location.state || location.zip ? location : fallback;
    const source = normalizeRegistrationSource(row.signup_source || row.source || profile?.signup_source);
    records.push({type,createdAt,...place,source,kind});
  }
  gurus.forEach(row=>add(row,"guru"));
  profiles.filter(isLivePetParentProfile).forEach(row=>add(row,"pet_parent"));
  ambassadors.forEach(row=>add(row,"ambassador"));
  // An approved application and its resulting partner record represent one acquisition.
  // Load linked applications outside the selected window when necessary.
  const linked = new Set(partners.map(row=>text(row.application_id)).filter(Boolean));
  const known = new Set(applications.map(row=>text(row.id)));
  const missing = [...linked].filter(id=>!known.has(id));
  const historical = new Map<string,Row>();
  for(let i=0;i<missing.length;i+=100) {
    try {
      const {data,error}=await supabaseAdmin.from("partner_applications").select(specs[4][1]).in("id",missing.slice(i,i+100));
      if(error) {issues.push("Some linked partner applications could not be checked");break;}
      for(const row of (data||[]) as unknown as Row[]) historical.set(text(row.id),row);
    } catch {issues.push("Some linked partner applications could not be checked");break;}
  }
  applications.forEach(row=>add(row,"partner","application"));
  partners.forEach(row=>{
    const applicationId=text(row.application_id);
    if(known.has(applicationId)||historical.has(applicationId)) return;
    if(applicationId) {issues.push("A linked partner application was not available; partner record date used");}
    add(row,"partner","partner_record");
  });
  // Resolve missing city/state only from ZIP; never send a private street address.
  const zips=[...new Set(records.filter(r=>r.zip&&(!r.city||!r.state)).map(r=>r.zip))].slice(0,30);
  const locations=new Map<string,Awaited<ReturnType<typeof lookupZipLocation>>>();
  await Promise.all(zips.map(async zip=>{locations.set(zip,await lookupZipLocation(zip));}));
  for(const record of records){
    const place=locations.get(record.zip);
    if(place){record.city ||= place.city;record.state ||= place.state;}
  }
  records.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
  const inRange=(record:Registration,start:string,end:string)=>Date.parse(record.createdAt)>=Date.parse(start)&&Date.parse(record.createdAt)<Date.parse(end);
  return {
    window,
    current:records.filter(row=>inRange(row,window.start,window.end)),
    prior:records.filter(row=>inRange(row,window.priorStart,window.priorEnd)),
    issues:[...new Set(issues)],
    capturedAt:new Date().toISOString(),
  };
}
export type RegistrationIntelligenceSnapshot = Awaited<ReturnType<typeof loadRegistrationIntelligence>>;
