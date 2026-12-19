import { eventStateTimezone } from "./nationwide-markets";

type SourceDate={date?:string|{start_date?:string;when?:string};time?:string};
const MONTHS=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
const dayMs=86_400_000;
const clockPattern=/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])\.?m\.?\b/gi;
function timeParts(value:string){
  return Array.from(value.matchAll(clockPattern),match=>({
    hour:Number(match[1])%12+(match[3].toLowerCase()==="p"?12:0),
    minute:Number(match[2]||0),
  }));
}
function localWallTime(year:number,month:number,day:number,hour:number,minute:number,zone:string){
  const target=Date.UTC(year,month-1,day,hour,minute);
  let epoch=target;
  const formatter=new Intl.DateTimeFormat("en-US",{timeZone:zone,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"});
  for(let i=0;i<3;i++){
    const p=formatter.formatToParts(new Date(epoch));
    const val=(k:string)=>Number(p.find(x=>x.type===k)?.value);
    const wall=Date.UTC(val("year"),val("month")-1,val("day"),val("hour"),val("minute"));
    epoch+=target-wall;
  }
  return new Date(epoch);
}

export function discoveredEventTimezone(state:string,city?:string|null){
  const place=(city||"").toLowerCase().trim();
  if(state==="TX"&&place==="el paso")return "America/Denver";
  if(state==="FL"&&["pensacola","panama city","destin","fort walton beach"].includes(place))return "America/Chicago";
  if(state==="TN"&&["knoxville","chattanooga","johnson city"].includes(place))return "America/New_York";
  if(state==="ID"&&["coeur d'alene","lewiston","moscow"].includes(place))return "America/Los_Angeles";
  if(state==="IN"&&["gary","evansville","hammond"].includes(place))return "America/Chicago";
  return eventStateTimezone(state);
}

/** Preserve the organizer's local time. Never synthesize a date or duration. */
export function parseDiscoveryTiming(source:SourceDate,zone:string,reference=new Date()){
  const dateText=typeof source.date==="string"?source.date:source.date?.start_date||source.date?.when||"";
  const when=typeof source.date==="object"?source.date?.when||"":"";
  const timingText=source.time||when||dateText;
  let times=timeParts(timingText);
  if(!times.length&&when)times=timeParts(when);
  if(!times.length)return null;
  const iso=dateText.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/);
  const md=dateText.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})\b/i);
  if(!iso&&!md)return null;
  const explicitYear=iso?.[1]||dateText.match(/\b(20\d\d)\b/)?.[1]||when.match(/\b(20\d\d)\b/)?.[1];
  const referenceYear=Number(new Intl.DateTimeFormat("en-US",{year:"numeric",timeZone:zone}).format(reference));
  let year=explicitYear?Number(explicitYear):referenceYear;
  const month=iso?Number(iso[2]):MONTHS.indexOf(md![1].toLowerCase())+1;
  const day=iso?Number(iso[3]):Number(md![2]);
  if(month<1||month>12||day<1||day>new Date(Date.UTC(year,month,0)).getUTCDate())return null;
  let start=localWallTime(year,month,day,times[0].hour,times[0].minute,zone);
  if(!explicitYear&&start.getTime()<reference.getTime()-dayMs){
    // Yearless December/January results cross the year boundary; old dates
    // months in the past are not silently promoted to next year.
    if(reference.getUTCMonth()<10||month>2)return null;
    year++;
    start=localWallTime(year,month,day,times[0].hour,times[0].minute,zone);
  }
  if(start.getTime()<reference.getTime()-dayMs||start.getTime()>reference.getTime()+400*dayMs)return null;
  let end:Date|null=null;
  if(times.length>1){
    const candidate=localWallTime(year,month,day,times[1].hour,times[1].minute,zone);
    if(candidate>start)end=candidate;
  }
  const localDay=`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
  return {startAt:start.toISOString(),endAt:end?.toISOString()||null,localDay,timezone:zone};
}

export function explicitlyFree(title:string,description:string){
  const text=`${title} ${description}`;
  if(/\b(?:not free|fee required|paid admission)\b/i.test(text))return false;
  return /\b(?:free (?:event|admission|entry|to attend)|no (?:admission|entry) fee|admission is free|free of charge)\b/i.test(text);
}
export function explicitlyPetFriendly(title:string,description:string){
  const text=`${title} ${description}`;
  if(/\b(?:no pets|no dogs|pets (?:are )?not allowed|dogs (?:are )?not allowed)\b/i.test(text))return false;
  return /\b(?:pet[- ]friendly|dog[- ]friendly|pets welcome|dogs welcome|bring your (?:pet|dog)|leashed dogs)\b/i.test(text);
}
