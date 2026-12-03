import { countRegistrations,emptyRegistrationCounts,REGISTRATION_TYPES,type Registration,type RegistrationCounts,type MarketSupply } from "./registration-intelligence";

export type CampusChartCard={id:string;campus:string;intern:string;avatar:string;status:string;visits:number|null;scans:number|null;reportedPetParents:number|null;reportedGuruApplications:number|null;reportedBookings:number|null;milestones:number|null;milestoneTotal:number|null};
export type OutreachActivity={views:number|null;clicks:number|null;visits:number|null;scans:number|null;leads:number|null;signupEvents:number|null;bookingEvents:number|null;linkedSignupEvents:number|null;linkedBookingEvents:number|null;visitorToSignupRate:number|null;signupToBookingRate:number|null};
export type SavedGrowthGoal={id:string;label:string;metric:string;target:number;start:string;end:string;scope:string;companyWide:boolean};
export type GrowthChartExtras={goals:SavedGrowthGoal[];campus:CampusChartCard[];campusIssues:string[];activity:OutreachActivity;campaigns:{slug:string;name:string;target:string}[];issues:string[]};
export const SOURCE_SERIES=[
 {label:"Campus outreach",color:"#a78bfa"},
 {label:"Facebook",color:"#60a5fa"},
 {label:"Instagram",color:"#f472b6"},
 {label:"LinkedIn",color:"#38bdf8"},
 {label:"Referrals",color:"#34d399"},
 {label:"TikTok",color:"#fb7185"},
 {label:"Other / Unknown",color:"#94a3b8"},
] as const;
export function registrationSourceSeries(rows:Registration[]){
 const counts=new Map<string,number>(SOURCE_SERIES.map(s=>[s.label,0]));
 for(const r of rows){
  const source=r.source;
  const key=source==="Referral"||source==="Ambassador referral"||source==="Partner referral"?"Referrals":counts.has(source)?source:"Other / Unknown";
  counts.set(key,(counts.get(key)||0)+1);
 }
 return SOURCE_SERIES.map(s=>({...s,value:counts.get(s.label)||0}));
}
export function growthTrendSeries(buckets:{day:string;counts:RegistrationCounts}[],cumulative=false){
 const running=emptyRegistrationCounts();
 return buckets.map(b=>{
  if(!cumulative)return b;
  for(const type of REGISTRATION_TYPES)running[type]+=b.counts[type];
  return {day:b.day,counts:{...running}};
 });
}
export function marketBalanceSeries(supply:MarketSupply[]){
 return [...supply].filter(m=>m.city&&m.state).sort((a,b)=>b.bookableCount+b.parentCount-a.bookableCount-a.parentCount||a.city.localeCompare(b.city)).slice(0,8).map(m=>({...m,label:m.city+", "+m.state}));
}
/** Counts represent event records, not distinct visitors or linked conversions. */
export function summarizeOutreachEvents(rows:Record<string,unknown>[],available:boolean):OutreachActivity{
 const count=(type:string)=>available?rows.filter(r=>String(r.event_type||"").toLowerCase()===type).length:null;
 const signups=rows.filter(r=>/^signup(?:_|$)/i.test(String(r.event_type||"")));
 const bookings=rows.filter(r=>String(r.event_type||"").toLowerCase()==="booking");
 return {views:count("page_view"),clicks:count("click"),visits:count("visit"),scans:count("qr_scan"),leads:count("lead"),signupEvents:available?signups.length:null,bookingEvents:available?bookings.length:null,linkedSignupEvents:available?signups.filter(r=>r.user_id||r.profile_id||r.customer_id).length:null,linkedBookingEvents:available?bookings.filter(r=>r.booking_id).length:null,visitorToSignupRate:null,signupToBookingRate:null};
}
export function enrollmentSummary(rows:Registration[]){
 const counts=countRegistrations(rows);
 return {total:rows.length,counts,attributed:rows.filter(r=>r.source!=="Unknown / untracked").length,campaignLinked:rows.filter(r=>Boolean(r.campaign)).length};
}

/** A saved goal is compared only with the same covered time interval.
 * Individual/campaign targets are not compared with company-wide actuals. */
export function savedGoalProgress(goal:SavedGrowthGoal,snapshot:{window:{start:string;end:string};current:Registration[];issues:string[]}){
 const start=Date.parse(goal.start),end=Date.parse(goal.end);
 if(!goal.companyWide||!Number.isFinite(start)||!Number.isFinite(end)||start>=end||start<Date.parse(snapshot.window.start)||end>Date.parse(snapshot.window.end))return null;
 const mapping:Record<string,Registration["type"]>={guru_registrations:"guru",pet_parent_registrations:"pet_parent",ambassador_registrations:"ambassador",partner_registrations:"partner"};
 const role=mapping[goal.metric];
 if(!role&&goal.metric!=="campaign_signups")return null;
 const tables=role==="guru"?["gurus"]:role==="pet_parent"?["profiles","user_roles"]:role==="ambassador"?["ambassadors"]:role==="partner"?["partners"]:["gurus","profiles","user_roles","ambassadors","partners","growth_campaign_events"];
 if(snapshot.issues.some(issue=>tables.some(table=>issue.startsWith(table+" "))))return null;
 const records=snapshot.current.filter(r=>Date.parse(r.createdAt)>=start&&Date.parse(r.createdAt)<end);
 const actual=role?records.filter(r=>r.type===role).length:records.filter(r=>Boolean(r.campaign)).length;
 return {actual,percent:goal.target>0?actual/goal.target*100:0};
}


export function registrationGrowthChange(current:number,prior:number,complete=true){
 return {delta:complete?current-prior:null,percent:complete&&prior>0?(current-prior)/prior*100:null};
}
