import { zonedParts } from "./date-range";

// Registration reporting uses local calendar midnight, including DST boundaries.
// Recalculate the offset against the original wall-clock target, not the
// already-adjusted instant (which would apply the offset twice).
function registrationMidnightUtc(year:number,month:number,day:number,timeZone:string,hour=0,minute=0,second=0) {
  const target=Date.UTC(year,month-1,day,hour,minute,second);
  let instant=target;
  for(let i=0;i<4;i++) {
    const p=zonedParts(new Date(instant),timeZone);
    const observed=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
    const adjusted=instant+(target-observed);
    if(adjusted===instant) break;
    instant=adjusted;
  }
  return new Date(instant);
}

export const REGISTRATION_TYPES = ["guru", "pet_parent", "ambassador", "partner"] as const;
export type RegistrationType = typeof REGISTRATION_TYPES[number];
export type RegistrationCounts = Record<RegistrationType, number>;
export const REGISTRATION_STYLE = {
  guru: { label: "Gurus", singular: "Guru", color: "#16845A", tint: "#E6F4EB", text: "#12623F" },
  pet_parent: { label: "Pet Parents", singular: "Pet Parent", color: "#3478CF", tint: "#EAF2FD", text: "#205CA8" },
  ambassador: { label: "Ambassadors", singular: "Ambassador", color: "#9254CA", tint: "#F3EAFB", text: "#713AA7" },
  partner: { label: "Partners", singular: "Partner", color: "#B47A20", tint: "#FCF3DF", text: "#79510F" },
} as const;
export const REGISTRATION_PERIODS = [
  { value: "week", label: "This week" },
  { value: "last_week", label: "Last week" },
  { value: "today", label: "Today" },
  { value: "last_7", label: "Last 7 days" },
  { value: "last_30", label: "Last 30 days" },
  { value: "last_90", label: "Last 90 days" },
  { value: "all", label: "All time" },
  { value: "lwtd", label: "LWTD" },
  { value: "lmtd", label: "LMTD" },
  { value: "lytd", label: "LYTD" },
] as const;
type Period = typeof REGISTRATION_PERIODS[number]["value"];
export const REGISTRATION_COMPARISONS = {lwtd:{current:"Week to date",prior:"Last week to date",monthly:false},lmtd:{current:"Month to date",prior:"Last month to date",monthly:false},lytd:{current:"Year to date",prior:"Last year to date",monthly:true}} as const;
export type RegistrationComparison=keyof typeof REGISTRATION_COMPARISONS;
export function isRegistrationComparison(period:string):period is RegistrationComparison{return Object.hasOwn(REGISTRATION_COMPARISONS,period);}
export type RegistrationWindow={period:Period;start:string;end:string;priorStart:string;priorEnd:string;comparisonClamped?:boolean};
type Row = Record<string, unknown>;
export type Registration = {
  type: RegistrationType;
  createdAt: string;
  city: string;
  state: string;
  zip: string;
  source: string;
  kind?: "application" | "partner_record";
  enrollmentBasis?: "verified_role";
  campaign?: string;
  memberName?: string;
  photoUrl?: string | null;
  profileHref?: string;
  services?: string[];
  locationQuality?: "provided" | "resolved" | "missing" | "zip_unverified" | "state_conflict" | "city_review";
  locationNote?: string;
  sourceEvidence?: "recorded" | "signup_link" | "self_reported" | "linked_event" | "verified_referral";
  geo?: { latitude: number; longitude: number };
};
export type RegistrationMarket = {
  key: string; label: string; city: string; state: string; zip: string;
  counts: RegistrationCounts; total: number;
};
export const emptyRegistrationCounts = (): RegistrationCounts => ({ guru: 0, pet_parent: 0, ambassador: 0, partner: 0 });
export function countRegistrations(rows: Registration[]) {
  const counts = emptyRegistrationCounts();
  for (const row of rows) counts[row.type]++;
  return counts;
}
export function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }
export function registrationEligible(row: Row) {
  return !row.deleted_at && !row.archived_at &&
    row.is_archived !== true && row.is_demo !== true && row.is_test_account !== true &&
    ![row.admin_status, row.status].some(value =>
      /^(archived|deleted|spam|likely_spam|test|test_account|demo)$/i.test(text(value)));
}
const STATES = "AL:ALABAMA,AK:ALASKA,AZ:ARIZONA,AR:ARKANSAS,CA:CALIFORNIA,CO:COLORADO,CT:CONNECTICUT,DE:DELAWARE,DC:DISTRICT OF COLUMBIA,FL:FLORIDA,GA:GEORGIA,HI:HAWAII,ID:IDAHO,IL:ILLINOIS,IN:INDIANA,IA:IOWA,KS:KANSAS,KY:KENTUCKY,LA:LOUISIANA,ME:MAINE,MD:MARYLAND,MA:MASSACHUSETTS,MI:MICHIGAN,MN:MINNESOTA,MS:MISSISSIPPI,MO:MISSOURI,MT:MONTANA,NE:NEBRASKA,NV:NEVADA,NH:NEW HAMPSHIRE,NJ:NEW JERSEY,NM:NEW MEXICO,NY:NEW YORK,NC:NORTH CAROLINA,ND:NORTH DAKOTA,OH:OHIO,OK:OKLAHOMA,OR:OREGON,PA:PENNSYLVANIA,RI:RHODE ISLAND,SC:SOUTH CAROLINA,SD:SOUTH DAKOTA,TN:TENNESSEE,TX:TEXAS,UT:UTAH,VT:VERMONT,VA:VIRGINIA,WA:WASHINGTON,WV:WEST VIRGINIA,WI:WISCONSIN,WY:WYOMING".split(",").map(s=>s.split(":"));
export function normalizeRegistrationState(value: unknown) {
  const state = text(value).toUpperCase();
  return STATES.find(([code,name])=>state===code||state===name)?.[0] || state;
}
export function registrationLocation(row: Row) {
  // Use service location when provided; never select an address or precise coordinates.
  const service = Boolean(text(row.service_city) || text(row.service_state) || text(row.service_zip) || text(row.service_zip_code));
  const city = service ? text(row.service_city) : text(row.city);
  const state = normalizeRegistrationState(service ? row.service_state : row.state);
  const raw = service ? text(row.service_zip) || text(row.service_zip_code) : text(row.zip_code) || text(row.base_zip_code);
  const zip = /^\d{5}(?:-\d{4})?$/.test(raw) ? raw.slice(0,5) : "";
  return { city, state, zip };
}
export function normalizeRegistrationSource(value: unknown) {
  const key = text(value).toLowerCase().replace(/[\s-]+/g, "_");
  const known: Record<string, string> = {
    facebook: "Facebook", facebook_group: "Facebook", instagram: "Instagram", tiktok: "TikTok",
    linkedin: "LinkedIn", youtube: "YouTube", x: "X", twitter: "X",
    google: "Google", email: "Email", direct: "Direct", friend_family: "Friend / family", local_event: "Local event", other: "Other",
    referral: "Referral", ambassador: "Ambassador referral", partner: "Partner referral",
    campus: "Campus outreach", campus_outreach: "Campus outreach",
    organic: "Organic", qr: "QR code", qr_code: "QR code", sitguru: "SitGuru",
  };
  if (key.startsWith("self_reported_")) { const value=key.slice("self_reported_".length); return Object.hasOwn(known,value)?known[value]:"Unknown / untracked"; }
  return Object.hasOwn(known,key) ? known[key] : "Unknown / untracked";
}
const TZ = "America/New_York";
export function registrationWindow(raw: string, now = new Date()):RegistrationWindow {
  const period: Period = REGISTRATION_PERIODS.some(p => p.value === raw) ? raw as Period : "week";
  const local = zonedParts(now, TZ);
  const day = new Date(Date.UTC(local.year, local.month-1, local.day));
  const monday = (day.getUTCDay() + 6) % 7;
  const days = period === "today" ? 1 : period === "last_30" ? 30 : period === "last_90" ? 90 : 7;
  const offset = period === "week" ? -monday : period === "last_week" ? -monday-7 : 1-days;
  const endOffset = period === "last_week" ? -monday : 1;
  const iso = (n: number) => {
    const d = new Date(day.getTime());
    d.setUTCDate(d.getUTCDate()+n);
    return registrationMidnightUtc(d.getUTCFullYear(), d.getUTCMonth()+1, d.getUTCDate(), TZ).toISOString();
  };
  if(isRegistrationComparison(period)){
    const localDate=(year:number,month:number,date:number,h=0,m=0,s=0)=>registrationMidnightUtc(year,month,date,TZ,h,m,s).toISOString();
    const elapsed=(year:number,month:number,date:number)=>localDate(year,month,date,local.hour,local.minute,local.second);
    if(period==="lwtd"){
      const prevDay=new Date(day.getTime());prevDay.setUTCDate(prevDay.getUTCDate()-7);
      return {period,start:iso(-monday),end:now.toISOString(),priorStart:iso(-monday-7),priorEnd:elapsed(prevDay.getUTCFullYear(),prevDay.getUTCMonth()+1,prevDay.getUTCDate())};
    }
    const priorBase=period==="lmtd"?new Date(Date.UTC(local.year,local.month-2,1)):new Date(Date.UTC(local.year-1,0,1));
    const priorYear=priorBase.getUTCFullYear(),priorMonth=period==="lmtd"?priorBase.getUTCMonth()+1:local.month;
    const priorLastDay=new Date(Date.UTC(priorYear,priorMonth,0)).getUTCDate();
    // If the prior month has fewer days, compare both through the same available day/time.
    const matchedDay=Math.min(local.day,priorLastDay);
    const comparisonClamped=matchedDay!==local.day;
    const start=localDate(local.year,period==="lytd"?1:local.month,1);
    const priorStart=localDate(priorYear,period==="lytd"?1:priorMonth,1);
    return {period,start,end:comparisonClamped?elapsed(local.year,local.month,matchedDay):now.toISOString(),priorStart,priorEnd:elapsed(priorYear,priorMonth,matchedDay),comparisonClamped};
  }
  if(period==="all"){
    const start="1970-01-01T00:00:00.000Z";
    return {period,start,end:iso(1),priorStart:start,priorEnd:start};
  }
  const width = endOffset-offset;
  return { period, start: iso(offset), end: iso(endOffset), priorStart: iso(period==="week"?offset-7:offset-width), priorEnd: iso(period==="week"?endOffset-7:offset) };
}
export function registrationDay(iso: string) {
  const d = new Date(iso);
  const p = zonedParts(d, TZ);
  return [p.year, String(p.month).padStart(2,"0"), String(p.day).padStart(2,"0")].join("-");
}
export function filterRegistrations(rows: Registration[], type: string, market: string, source: string, campaign = "all") {
  const q = market.trim().toLowerCase();
  return rows.filter(row =>
    (!REGISTRATION_TYPES.includes(type as RegistrationType) || row.type === type) &&
    (!q || [row.city, row.state, row.zip, row.city + ", " + row.state, row.city + " " + row.state + " " + row.zip].some(s => s.toLowerCase().includes(q))) &&
    (!source || source === "all" || row.source === source) &&
    (campaign === "all" || (campaign === "__untracked__" ? !row.campaign : row.campaign === campaign)));
}
export function registrationMarkets(rows: Registration[], level: "city" | "zip" | "state" = "city"): RegistrationMarket[] {
  const groups = new Map<string, RegistrationMarket>();
  for (const row of rows) {
    const cityLabel = row.city && row.state ? row.city + ", " + row.state : row.zip ? "ZIP " + row.zip : row.state ? row.state + " (city unknown)" : "Location unknown";
    const key = level === "state" ? row.state.toLowerCase() || "unknown" : level === "zip" ? row.zip || "unknown" : cityLabel.toLowerCase();
    const label = level === "state" ? row.state || "State unknown" : level === "zip" ? (row.zip ? row.zip + (row.city ? " · " + row.city : "") : "ZIP unknown") : cityLabel;
    const market = groups.get(key) || { key, label, city: row.city, state: row.state, zip: level === "zip" ? row.zip : "", counts: emptyRegistrationCounts(), total: 0 };
    market.counts[row.type]++;
    market.total++;
    groups.set(key, market);
  }
  return Array.from(groups.values()).sort((a,b)=>b.total-a.total || a.label.localeCompare(b.label));
}
export function registrationTrend(rows: Registration[], start: string, end: string) {
  const days = new Map<string, RegistrationCounts>();
  let key = registrationDay(start);
  const last = registrationDay(new Date(new Date(end).getTime()-1).toISOString());
  for (let i=0; i<93 && key<=last; i++) {
    days.set(key, emptyRegistrationCounts());
    const next = new Date(key+"T12:00:00Z");
    next.setUTCDate(next.getUTCDate()+1);
    key = next.toISOString().slice(0,10);
  }
  for (const row of rows) {
    const day = days.get(registrationDay(row.createdAt));
    if (day) day[row.type]++;
  }
  return [...days.entries()].map(([day, counts])=>({day, counts}));
}

export type RegistrationMapPoint = RegistrationMarket & {latitude:number;longitude:number};
export function registrationMapPoints(rows: Registration[]): RegistrationMapPoint[] {
  const groups = new Map<string, RegistrationMapPoint>();
  for(const row of rows) {
    const geo=row.geo;
    if(!geo||!Number.isFinite(geo.latitude)||!Number.isFinite(geo.longitude)||Math.abs(geo.latitude)>90||Math.abs(geo.longitude)>180) continue;
    const key=row.zip ? "zip:"+row.zip : "city:"+(row.city+", "+row.state).toLowerCase();
    const label=[row.city,row.state,row.zip].filter(Boolean).join(" · ");
    const point=groups.get(key)||{key,label,city:row.city,state:row.state,zip:row.zip,counts:emptyRegistrationCounts(),total:0,...geo};
    point.total++;
    point.counts[row.type]++;
    groups.set(key,point);
  }
  return [...groups.values()].sort((a,b)=>b.total-a.total||a.label.localeCompare(b.label));
}
export type MarketSupply = {city:string;state:string;guruCount:number;bookableCount:number;parentCount:number};
export function marketSupplyKey(city:string,state:string) {
  return city&&state ? city.trim().toLowerCase()+"|"+normalizeRegistrationState(state) : "";
}
export function registrationOpportunities(rows:Registration[], supply:MarketSupply[], reliable:boolean) {
  const baseline=new Map(supply.map(m=>[marketSupplyKey(m.city,m.state),m]));
  return registrationMarkets(rows).filter(m=>m.city&&m.state).slice(0,8).map(m=>{
    const b=baseline.get(marketSupplyKey(m.city,m.state));
    const hasCoverage=reliable&&Boolean(b);
    let action="Review local demand and available care";
    let reason="Registration activity is a signal, not confirmed booking demand.";
    if(hasCoverage&&b){
      if(b.bookableCount>=2&&b.parentCount<5){action="Prioritize Pet Parent outreach";reason="At least two bookable Gurus and fewer than five registered Pet Parents.";}
      else if(b.parentCount>=5&&b.bookableCount<2){action="Review Guru recruitment";reason="At least five registered Pet Parents and fewer than two bookable Gurus.";}
      else if(b.bookableCount>=2&&b.parentCount>=5){action="Promote local matches and first bookings";reason="Both member groups have a local presence; confirm availability and service fit.";}
      else {action="Build local awareness";reason="Both sides of the recorded marketplace are still small.";}
    }
    return {...m,baseline:hasCoverage?b:null,action,reason};
  });
}
export type RegistrationIdentity = {row:Registration;identity:string[];recordId:string};
export type SignupEvent = Record<string,unknown>;
// Join explicit IDs only. Ambiguous events and unrelated registration times are not attributed.
export function applySignupAttribution(candidates:RegistrationIdentity[], events:SignupEvent[]) {
  const matches=new Map<Registration,SignupEvent[]>();
  for(const event of events){
    const when=Date.parse(text(event.created_at));
    if(!Number.isFinite(when)||!/^signup(?:_|$)/i.test(text(event.event_type))) continue;
    const directGuru=text(event.guru_id), directApplication=text(event.program_application_id);
    const ids=[event.user_id,event.profile_id,event.customer_id].map(text).filter(Boolean);
    const eligible=candidates.filter(c=>{
      if(Math.abs(when-Date.parse(c.row.createdAt))>24*60*60*1000) return false;
      // A Guru mentioned in a Pet Parent conversion is not necessarily its registrant.
      if(ids.length) return ids.some(id=>c.identity.includes(id));
      if(directGuru&&text(event.event_type)==="signup_guru") return c.row.type==="guru"&&c.recordId===directGuru;
      if(directApplication&&text(event.event_type)==="signup_partner") return c.row.kind==="application"&&c.recordId===directApplication;
      return false;
    });
    if(eligible.length!==1) continue;
    const record=eligible[0].row;
    const bucket=matches.get(record)||[];
    bucket.push(event); matches.set(record,bucket);
  }
  for(const [row,eventsForRow] of matches){
    const sources=[...new Set(eventsForRow.filter(e=>!text(e.source).toLowerCase().startsWith("self_reported_")).map(e=>normalizeRegistrationSource(e.source)).filter(s=>s!=="Unknown / untracked"))];
    const campaigns=[...new Set(eventsForRow.map(e=>text(e.campaign_slug)).filter(s=>/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(s)))];
    if((row.source==="Unknown / untracked"||row.sourceEvidence==="self_reported")&&sources.length===1) { row.source=sources[0]; row.sourceEvidence="linked_event"; }
    if(campaigns.length===1) row.campaign=campaigns[0];
  }
}

function safePhoto(values:unknown[]):string|null {
  for(const value of values){
    const s=text(value);
    if(!s)continue;
    if(/^\/(?:images|avatars|uploads|storage\/v1\/object\/public)\/[a-zA-Z0-9_./%~-]+$/.test(s)&&!s.split("/").includes(".."))return s;
    try{const url=new URL(s);if(url.protocol==="https:"&&!url.username&&!url.password)return url.toString();}catch{/* try next candidate */}
  }
  return null;
}
function profilePhoto(row:Row){return [row.profile_photo_url,row.avatar_url,row.photo_url,row.image_url];}
function safeName(value:unknown){const name=text(value).replace(/\s+/g," ");return name.length<=160&&!/[@<>]/.test(name)?name:"";}
function nameFromProfile(row:Row){return safeName(row.full_name)||safeName([text(row.first_name),text(row.last_name)].filter(Boolean).join(" "));}
export function registrationMemberDetails(row:Row,profile:Row|undefined,type:RegistrationType){
  const linked=profile||{};
  const ownName=type==="partner"?safeName(row.business_name):safeName(row.display_name)||nameFromProfile(row)||safeName(row.name);
  const memberName=ownName||nameFromProfile(linked)||REGISTRATION_STYLE[type].singular+" · name not provided";
  const photos=type==="ambassador"?(row.photo_approved===true?[row.ambassador_photo_url,...profilePhoto(linked)]:profilePhoto(linked)):type==="partner"?profilePhoto(linked):[...profilePhoto(row),...profilePhoto(linked)];
  const slug=text(row.slug);
  const profileHref=type==="guru"&&row.is_public===true&&row.is_public_visible!==false&&row.is_active!==false&&/^[a-z0-9][a-z0-9-]{0,120}$/i.test(slug)?"/guru/"+encodeURIComponent(slug):undefined;
  const services=type==="guru"&&Array.isArray(row.services)?row.services.map(v=>typeof v==="string"?v:typeof v==="object"&&v?text((v as Row).name)||text((v as Row).label):"").map(s=>s.replace(/_/g," ").trim()).filter(s=>s&&s.length<=80&&!/[@<>]/.test(s)).slice(0,12):undefined;
  return {memberName,photoUrl:safePhoto(photos),profileHref,services};
}
export function registrationAttribution(row:Row,profile:Row|undefined,createdAt:string):Pick<Registration,"source"|"sourceEvidence">{
  const sameSignup=profile&&Number.isFinite(Date.parse(text(profile.created_at)))&&Math.abs(Date.parse(createdAt)-Date.parse(text(profile.created_at)))<=86400000;
  const metadata=sameSignup&&profile?.auth_metadata_snapshot&&typeof profile.auth_metadata_snapshot==="object"&&!Array.isArray(profile.auth_metadata_snapshot)?profile.auth_metadata_snapshot as Row:{};
  const direct=[row.signup_source,row.source,...(sameSignup?[profile?.signup_source]:[])];
  const values=[metadata.utm_source,metadata.referral_platform,metadata.referral_source,...direct];
  for(const raw of [...values.filter(v=>!text(v).toLowerCase().startsWith("self_reported_")),...values.filter(v=>text(v).toLowerCase().startsWith("self_reported_"))]){
    const source=normalizeRegistrationSource(raw);
    if(source==="Unknown / untracked")continue;
    const self=text(raw).toLowerCase().startsWith("self_reported_");
    return {source,sourceEvidence:self?"self_reported":raw===metadata.utm_source||raw===metadata.referral_platform||raw===metadata.referral_source?"signup_link":"recorded"};
  }
  return {source:"Unknown / untracked"};
}
export function applyLockedReferralAttribution(candidates:RegistrationIdentity[],relationships:Row[]){
  for(const relationship of relationships){
    if(relationship.attribution_locked!==true)continue;
    const created=Date.parse(text(relationship.created_at));
    const role=text(relationship.referred_role).toLowerCase();
    const type=role==="customer"||role==="pet_parent"?"pet_parent":role;
    const ids=[relationship.referred_profile_id,relationship.referred_user_id].map(text).filter(Boolean);
    const matches=candidates.filter(c=>c.row.type===type&&ids.some(id=>c.identity.includes(id))&&Math.abs(created-Date.parse(c.row.createdAt))<=86400000);
    if(matches.length!==1)continue;
    const r=matches[0].row;
    if(r.source==="Unknown / untracked"||r.sourceEvidence==="self_reported"){
      const raw=relationship.utm_source||relationship.source;
      const source=text(raw).toLowerCase().startsWith("self_reported_")?"Referral":normalizeRegistrationSource(raw);
      r.source=source==="Unknown / untracked"?"Referral":source;
      r.sourceEvidence="verified_referral";
    }
  }
}
export function registrationLocationDisplay(row:Pick<Registration,"city"|"state"|"zip">,lookup:{city:string;state:string}|null|undefined):Pick<Registration,"city"|"state"|"zip"|"locationQuality"|"locationNote">{
  const locatedState=normalizeRegistrationState(lookup?.state);
  if(lookup&&locatedState&&row.zip){
    if(row.state&&row.state!==locatedState){
      return {...row,city:lookup.city||row.city,state:locatedState,locationQuality:"state_conflict",locationNote:"Recorded state "+row.state+" conflicts with ZIP "+row.zip+". Showing ZIP-derived location; verify the profile."};
    }
    if(!row.city||!row.state)return {...row,city:row.city||lookup.city,state:row.state||locatedState,locationQuality:"resolved",locationNote:"Missing city/state filled from the ZIP lookup."};
    if(lookup.city&&row.city.trim().toLowerCase()!==lookup.city.trim().toLowerCase())return {...row,locationQuality:"city_review",locationNote:"ZIP lookup primary city is "+lookup.city+". Alternate local city names may be valid; review if needed."};
    return {...row,locationQuality:"provided"};
  }
  if(!row.city||!row.state)return {...row,locationQuality:row.zip?"zip_unverified":"missing",locationNote:row.zip?"ZIP lookup unavailable; complete city/state.":"City or state missing."};
  if(row.zip&&!lookup)return {...row,locationQuality:"zip_unverified",locationNote:"ZIP could not be verified."};
  return {...row,locationQuality:"provided"};
}
export function registrationQualityCounts(rows:Registration[]){
  const areaCounts=new Map<string,number>();
  for(const row of rows){if(!row.zip||!row.city||!row.state)continue;const key=[row.type,row.city.toLowerCase(),row.state,row.zip].join("|");areaCounts.set(key,(areaCounts.get(key)||0)+1);}
  return {untracked:rows.filter(r=>r.source==="Unknown / untracked").length,
    missing:rows.filter(r=>r.locationQuality==="missing"||(!r.city&&!r.state&&!r.zip)).length,
    resolved:rows.filter(r=>r.locationQuality==="resolved").length,
    conflicts:rows.filter(r=>r.locationQuality==="state_conflict").length,
    review:rows.filter(r=>r.locationQuality==="city_review"||r.locationQuality==="zip_unverified").length,
    sharedAreaGroups:[...areaCounts.values()].filter(n=>n>1).length};
}

export function registrationMonthlyTrend(rows:Registration[],end:string,start?:string){
  const months=new Map<string,RegistrationCounts>();
  const last=registrationDay(new Date(Date.parse(end)-1).toISOString()).slice(0,7);
  const observed=rows.map(r=>registrationDay(r.createdAt).slice(0,7)).sort();
  const first=start?registrationDay(start).slice(0,7):observed[0]||last;
  let key=first;
  while(key<=last){
    months.set(key,emptyRegistrationCounts());
    const next=new Date(key+"-01T12:00:00Z");next.setUTCMonth(next.getUTCMonth()+1);key=next.toISOString().slice(0,7);
  }
  for(const row of rows){const month=months.get(registrationDay(row.createdAt).slice(0,7));if(month)month[row.type]++;}
  return [...months].map(([day,counts])=>({day,counts}));
}
