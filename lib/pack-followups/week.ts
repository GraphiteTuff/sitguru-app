/** Shared Sunday–Saturday calendar windows in SitGuru's Eastern business timezone. */
export const PACK_TIME_ZONE = "America/New_York";
export function easternDayKey(now = new Date()): string {
 const parts=new Intl.DateTimeFormat("en-US",{timeZone:PACK_TIME_ZONE,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const n=(type:string)=>parts.find(p=>p.type===type)?.value||"";
 return `${n("year")}-${n("month")}-${n("day")}`;
}
export function dayShift(key:string,offset:number):string{
 const match=/^\d{4}-\d{2}-\d{2}$/.test(key);
 if(!match)throw new Error("Invalid date key");
 const date=new Date(`${key}T12:00:00Z`);
 date.setUTCDate(date.getUTCDate()+offset);
 return date.toISOString().slice(0,10);
}
export function weekWindow(today:string,offsetWeeks=0){
 const weekday=new Date(`${today}T12:00:00Z`).getUTCDay();
 const start=dayShift(today,-weekday+offsetWeeks*7);
 return {start,end:dayShift(start,6),label:"Sunday–Saturday"};
}
export function weekPreference(question:string):number{
 if(/\bnext week\b/i.test(question))return 1;
 if(/\blast week\b|\bprevious week\b/i.test(question))return -1;
 return 0;
}
export function taskDayKey(date:string):string{return String(date||"").slice(0,10);}
