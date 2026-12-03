import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isLivePetParentProfile } from "@/lib/admin/customers/pet-parents";
import { lookupCityLocation, lookupZipLocation, type ZipLocation } from "@/lib/location/zip-lookup";
import {
  applySignupAttribution, marketSupplyKey, normalizeRegistrationSource, normalizeRegistrationState,
  registrationEligible, registrationLocation, registrationWindow, text,
  type Registration, type RegistrationIdentity, type RegistrationType, type MarketSupply,
} from "./registration-intelligence";

type Row = Record<string, unknown>;
const PROFILE = "id,user_id,role,account_type,signup_role,signup_source,created_at,city,state,zip_code,service_city,service_state,service_zip,service_zip_code,is_demo,is_test_account,is_archived,archived_at,deleted_at,admin_status";
const GURU = "id,profile_id,user_id,created_at,city,state,zip_code,service_city,service_state,service_zip,service_zip_code,is_demo,is_test_account,is_archived,admin_status,status,is_bookable,is_active,is_public";
const AMBASSADOR = "id,user_id,created_at,city,state,zip_code,base_zip_code,source,is_test_account,is_archived,archived_at,admin_status,status";
const PARTNER = "id,application_id,owner_user_id,created_at,city,state,zip_code,status";
const APPLICATION = "id,applicant_user_id,created_at,city,state,zip_code,status";
const EVENT = "id,event_type,created_at,source,campaign_slug,user_id,profile_id,customer_id,guru_id,program_application_id";
async function loadRows(table:string,columns:string,range?:{start:string;end:string},signups=false) {
  const rows:Row[]=[];
  try {
    for(let offset=0;offset<20000;offset+=500) {
      let query=supabaseAdmin.from(table).select(columns);
      if(range) query=query.gte("created_at",range.start).lt("created_at",range.end);
      if(signups) query=query.or("event_type.eq.signup,event_type.like.signup_%");
      const {data,error}=await query.order("created_at").order("id").range(offset,offset+499);
      if(error) return {rows:[] as Row[],issue:table+" unavailable"};
      const page=(data||[]) as unknown as Row[];
      rows.push(...page);
      if(page.length<500) return {rows,issue:""};
    }
    return {rows,issue:table+" reached reporting limit; totals are partial"};
  } catch {return {rows:[] as Row[],issue:table+" unavailable"};}
}

function locationKey(row:Pick<Registration,"city"|"state"|"zip">){
  if(row.zip) return "zip:"+row.zip;
  if(row.city&&/^[A-Z]{2}$/.test(row.state)&&/^[\p{L} .'-]{1,80}$/u.test(row.city)) return "city:"+row.city.toLowerCase()+"|"+row.state;
  return "";
}
async function boundedLookup(row:Pick<Registration,"city"|"state"|"zip">):Promise<ZipLocation|null>{
  let timeout:ReturnType<typeof setTimeout>|undefined;
  try {
    return await Promise.race([
      row.zip ? lookupZipLocation(row.zip) : lookupCityLocation(row.city,row.state),
      new Promise<null>(resolve=>{timeout=setTimeout(()=>resolve(null),3500);}),
    ]);
  } catch {return null;} finally {if(timeout) clearTimeout(timeout);}
}

export async function loadRegistrationIntelligence(period:string) {
  const window=registrationWindow(period);
  const range={start:window.priorStart,end:window.end};
  const attributionRange={start:new Date(Date.parse(range.start)-86400000).toISOString(),end:new Date(Date.parse(range.end)+86400000).toISOString()};
  // All current Guru/profile records are used only to establish marketplace coverage and
  // resolve linked roles. The registration feed itself is strictly date-windowed.
  const results=await Promise.all([
    loadRows("gurus",GURU), loadRows("profiles",PROFILE),
    loadRows("ambassadors",AMBASSADOR,range), loadRows("partners",PARTNER,range),
    loadRows("partner_applications",APPLICATION,range), loadRows("growth_campaign_events",EVENT,attributionRange,true),
  ]);
  const [gurus,profiles,ambassadors,partners,applications,events]=results.map(r=>r.rows);
  const issues=results.map(r=>r.issue).filter(Boolean);
  const profileById=new Map<string,Row>();
  for(const p of profiles){
    if(text(p.id)) profileById.set(text(p.id),p);
    if(text(p.user_id)) profileById.set(text(p.user_id),p);
  }
  const linkedProfile=(row:Row)=>profileById.get(text(row.profile_id))||profileById.get(text(row.user_id))||profileById.get(text(row.owner_user_id))||profileById.get(text(row.applicant_user_id));
  const eligible=(row:Row)=>registrationEligible(row)&&(!linkedProfile(row)||registrationEligible(linkedProfile(row)!));
  const place=(row:Row)=>{
    const location=registrationLocation(row);
    const profile=linkedProfile(row);
    return location.city||location.state||location.zip?location:profile?registrationLocation(profile):location;
  };
  const inRange=(iso:string,start:string,end:string)=>Date.parse(iso)>=Date.parse(start)&&Date.parse(iso)<Date.parse(end);
  const records:Registration[]=[];
  const leads:Registration[]=[];
  const ids=new Set<string>();
  const candidates:RegistrationIdentity[]=[];
  function add(row:Row,type:RegistrationType,kind?:Registration["kind"]){
    const id=text(row.id), createdAt=text(row.created_at);
    if(!id||!eligible(row)||!inRange(createdAt,range.start,range.end)) return;
    const key=type+":"+kind+":"+id;
    if(ids.has(key)) return;
    ids.add(key);
    const profile=linkedProfile(row);
    const record:Registration={type,createdAt,...place(row),source:normalizeRegistrationSource(row.signup_source||row.source||profile?.signup_source),kind};
    if(kind==="application") leads.push(record); else records.push(record);
    candidates.push({row:record,recordId:id,identity:[row.profile_id,row.user_id,row.owner_user_id,row.applicant_user_id,profile?.id,profile?.user_id,type==="pet_parent"?id:null].map(text).filter(Boolean)});
  }
  const liveGurus=gurus.filter(eligible), liveParents=profiles.filter(isLivePetParentProfile).filter(eligible);
  liveGurus.forEach(row=>add(row,"guru"));
  liveParents.forEach(row=>add(row,"pet_parent"));
  ambassadors.forEach(row=>add(row,"ambassador"));
  partners.forEach(row=>add(row,"partner","partner_record"));
  applications.forEach(row=>add(row,"partner","application"));
  applySignupAttribution(candidates,events);

  // Geocode only public ZIP/city centers, never a private address or user GPS.
  // Bounded lookups are deduplicated; unresolved markets remain in tables and totals.
  const all=[...records,...leads];
  const lookupRows=new Map<string,Registration>();
  for(const r of all){const key=locationKey(r);if(key&&!lookupRows.has(key)&&lookupRows.size<60) lookupRows.set(key,r);}
  const locations=new Map<string,ZipLocation|null>();
  await Promise.all([...lookupRows].map(async ([key,row])=>{locations.set(key,await boundedLookup(row));}));
  function resolvedPlace(row:Pick<Registration,"city"|"state"|"zip">){
    const located=locations.get(locationKey(row));
    if(!located||row.state&&normalizeRegistrationState(located.state)!==row.state) return row;
    return {...row,city:row.city||located.city,state:row.state||located.state};
  }
  for(const record of all){
    const located=locations.get(locationKey(record));
    const resolved=resolvedPlace(record);
    record.city=resolved.city;record.state=resolved.state;
    if(located&&normalizeRegistrationState(located.state)===record.state&&typeof located.latitude==="number"&&typeof located.longitude==="number"&&Number.isFinite(located.latitude)&&Number.isFinite(located.longitude)){
      record.geo={latitude:located.latitude,longitude:located.longitude};
    }
  }
  const marketSupply=new Map<string,MarketSupply>();
  let missingBaselineLocations=0;
  function countSupply(row:Row,kind:"guru"|"pet_parent"){
    const p=resolvedPlace(place(row));
    const key=marketSupplyKey(p.city,p.state);
    if(!key){missingBaselineLocations++;return;}
    const bucket=marketSupply.get(key)||{city:p.city,state:p.state,guruCount:0,bookableCount:0,parentCount:0};
    if(kind==="guru"){
      bucket.guruCount++;
      if(row.is_bookable===true&&row.is_active!==false&&row.is_public!==false) bucket.bookableCount++;
    }else bucket.parentCount++;
    marketSupply.set(key,bucket);
  }
  liveGurus.forEach(row=>countSupply(row,"guru"));
  liveParents.forEach(row=>countSupply(row,"pet_parent"));
  const sort=(a:Registration,b:Registration)=>Date.parse(b.createdAt)-Date.parse(a.createdAt);
  records.sort(sort);leads.sort(sort);
  return {
    window,
    current:records.filter(row=>inRange(row.createdAt,window.start,window.end)),
    prior:records.filter(row=>inRange(row.createdAt,window.priorStart,window.priorEnd)),
    partnerLeads:leads.filter(row=>inRange(row.createdAt,window.start,window.end)),
    marketSupply:[...marketSupply.values()],
    missingBaselineLocations,
    supplyReliable:!results[0].issue&&!results[1].issue,
    issues:[...new Set(issues)], capturedAt:new Date().toISOString(),
  };
}
export type RegistrationIntelligenceSnapshot=Awaited<ReturnType<typeof loadRegistrationIntelligence>>;
