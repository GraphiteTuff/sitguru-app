import { registrationDay, registrationWindow, type RegistrationWindow } from "@/lib/growth-center-v2/registration-intelligence";
import type { AdminIdentity } from "@/lib/admin/identity";
export const PERIODS=[["today","Today"],["last_7","7 days"],["last_30","30 days"],["last_90","90 days"],["lwtd","LWTD"],["lmtd","LMTD"],["lytd","LYTD"],["all","All time"],["custom","Custom"]] as const;
export type OwnerWindow=RegistrationWindow & {selection:string;label:string;startDay:string;endDay:string;notice:string|null};
export type Row=Record<string,unknown>;
export type Metric={label:string;value:number|null;detail:string;href:string;tone?:"blue"|"green"|"violet"|"amber"|"rose"|"teal";unit?:"money"|"hours"|"percent";prior?:number|null};
export type ReadResult={rows:Row[];ok:boolean;issue:string|null};
export const str=(v:unknown)=>typeof v==="string"?v.trim():"";
export function number(v:unknown){if(v===null||v===undefined||v==="")return null;const n=Number(v);return Number.isFinite(n)?n:null;}
export function dayValid(v:string){return /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T12:00:00Z"))&&new Date(v+"T12:00:00Z").toISOString().slice(0,10)===v;}
const shift=(d:string,n:number)=>new Date(Date.parse(d+"T12:00:00Z")+n*86400000).toISOString().slice(0,10);
export function ownerWindow(raw:string,start:string,end:string,now=new Date()):OwnerWindow{
 let selection=PERIODS.some(([id])=>id===raw)?raw:"last_30",notice:string|null=null;
 let w:RegistrationWindow;
 if(selection==="custom"&&dayValid(start)&&dayValid(end)&&start<=end&&end<=registrationDay(now.toISOString())&&start>="2000-01-01"){
  const days=Math.round((Date.parse(end)-Date.parse(start))/86400000)+1;
  const boundary=(d:string)=>registrationWindow("today",new Date(d+"T12:00:00Z")).start;
  w={period:"last_30",start:boundary(start),end:boundary(shift(end,1)),priorStart:boundary(shift(start,-days)),priorEnd:boundary(start)};
 }else{
  if(selection==="custom"){notice="Choose valid dates through today. Showing the last 30 days instead.";selection="last_30";}
  w=registrationWindow(selection,now);
 }
 return {...w,selection,label:PERIODS.find(([id])=>id===selection)?.[1]||"30 days",startDay:selection==="all"?"1970-01-01":registrationDay(w.start),endDay:registrationDay(new Date(Date.parse(w.end)-1).toISOString()),notice};
}
export function ownerAccess(actor:Pick<AdminIdentity,"canAccessAdmin"|"canAccessFinancials"|"isSuperUser"|"role"|"modules">|null){
 const admitted=Boolean(actor?.canAccessAdmin);
 const executive=Boolean(admitted&&actor&&(actor.isSuperUser||(["admin","executive_viewer"].includes(actor.role)&&Object.values(actor.modules).every(Boolean))));
 return {admitted,executive,finance:Boolean(admitted&&actor?.canAccessFinancials&&actor.modules.financials)};
}
export function status(r:Row,key="status"){return str(r[key]).toLowerCase();}
export function sumRows(source:ReadResult,read:(r:Row)=>number|null):number|null{
 if(!source.ok)return null;let total=0;
 for(const row of source.rows){const n=read(row);if(n===null)return null;total+=n;}
 return total;
}
export function countRows(source:ReadResult,test:(r:Row)=>boolean=()=>true){return source.ok?source.rows.filter(test).length:null;}
export function paidBooking(r:Row){return ["paid","succeeded","captured","completed","partially_refunded","refunded"].includes(status(r))&&Boolean(str(r.paid_at));}
export function matchedFunnel(source:ReadResult){
 if(!source.ok)return null;
 const sessions=new Map<string,{home:number;search:number;click:number}>();
 for(const r of source.rows){
  const id=str(r.session_id),at=Date.parse(str(r.created_at));
  if(!id||!Number.isFinite(at))continue;
  const s=sessions.get(id)||{home:Infinity,search:Infinity,click:Infinity};
  if(r.event_name==="homepage_visit")s.home=Math.min(s.home,at);
  sessions.set(id,s);
 }
 for(const r of source.rows){const s=sessions.get(str(r.session_id)),at=Date.parse(str(r.created_at));if(s&&r.event_name==="search_started"&&at>=s.home)s.search=Math.min(s.search,at);}
 for(const r of source.rows){const s=sessions.get(str(r.session_id)),at=Date.parse(str(r.created_at));if(s&&r.event_name==="booking_cta_clicked"&&at>=s.search)s.click=Math.min(s.click,at);}
 const all=[...sessions.values()];
 return {home:all.filter(s=>Number.isFinite(s.home)).length,search:all.filter(s=>Number.isFinite(s.search)).length,click:all.filter(s=>Number.isFinite(s.click)).length,coverage:source.rows.filter(r=>str(r.session_id)).length,events:source.rows.length};
}
export function categoryTotals(rows:Row[],key:string,amount:(r:Row)=>number|null){
 const m=new Map<string,number>();for(const row of rows){const n=amount(row);if(n===null||n<0)return null;const k=str(row[key])||"Uncategorized";m.set(k,(m.get(k)||0)+n);}
 return [...m].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value);
}
