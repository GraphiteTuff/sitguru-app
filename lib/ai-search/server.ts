import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { insertSearchEvent, verifiedSearchEvent } from "./storage";
import { loadSeoGuruDirectory } from "@/lib/gurus/public-search-server";
import { directoryLocations, LOCAL_SERVICES, localGurus, localPath } from "@/lib/seo/local-care";
import { EVENTS, aggregate, reportingWindow, selectPeriod, validSession, MAX_AGE, isPlatform, publicLanding, type SearchRow } from "./model";

const LIMIT=12000;
async function rows(event:string,start:string,end:string){
 const data:SearchRow[]=[];
 try{
  for(let offset=0;offset<LIMIT;offset+=1000){
   const {data:page,error}=await supabaseAdmin.from("analytics_events").select("id,session_id,user_id,source,page_path,created_at,metadata,event_name").eq("event_name",event).gte("created_at",start).lt("created_at",end).order("created_at",{ascending:true}).order("id",{ascending:true}).range(offset,offset+999);
   if(error)throw Error("read failed");
   data.push(...((page||[]) as SearchRow[]).filter(verifiedSearchEvent));
   if(!page||page.length<1000)return {data,complete:true};
  }
  return {data,complete:false};
 }catch{return {data,complete:false};}
}
export async function loadAiSearchReport(raw:unknown,override?:{start:string;end:string}){
 const period=selectPeriod(raw),capturedAt=new Date().toISOString(),window=override||reportingWindow(period,new Date(capturedAt));
 const [visits,signups,crawls,checks,directory]=await Promise.all([
  rows(EVENTS.visit,window.start,window.end),rows(EVENTS.signup,window.start,window.end),
  rows(EVENTS.crawler,window.start,window.end),rows(EVENTS.observation,window.start,window.end),
  loadSeoGuruDirectory().catch(()=>null)
 ]);
 const complete=visits.complete&&signups.complete;
 const report=aggregate(visits.data,signups.data,crawls.data,checks.data,complete);
 const markets=directory===null?null:directoryLocations(directory);
 const coverage=markets===null||directory===null?null:markets.map(location=>({slug:location.slug,name:location.name,state:location.state,statewide:location.statewide===true,services:LOCAL_SERVICES.map(service=>({label:service.title,path:localPath(service,location),count:localGurus(directory,service,location).length}))}));
 return {...report,period,window,capturedAt,complete:{visits:visits.complete,signups:signups.complete,crawls:crawls.complete,checks:checks.complete},coverage,publicProfiles:directory?.length??null,eligiblePages:coverage?.reduce((n,l)=>n+l.services.filter(s=>s.count>0).length,0)??null,totalPages:(markets?.length??0)*LOCAL_SERVICES.length,statesWithProfiles:coverage===null?null:coverage.filter(l=>l.statewide&&l.services.some(s=>s.count>0)).length,citiesWithProfiles:coverage===null?null:coverage.filter(l=>!l.statewide&&l.services.some(s=>s.count>0)).length};
}
export type AiSearchReport=Awaited<ReturnType<typeof loadAiSearchReport>>;

/** Called only after the existing signup verification and provisioning succeed. */
export async function recordSearchSignup(session:string|undefined,userId:string,role:string){
 if(!validSession(session)||!["pet_parent","both"].includes(role))return;
 const now=Date.now();
 const {data:visit,error}=await supabaseAdmin.from("analytics_events").select("id,event_name,source,created_at,session_id,user_id,page_path,metadata").eq("event_name",EVENTS.visit).eq("session_id",session).gte("created_at",new Date(now-MAX_AGE*1000).toISOString()).order("created_at",{ascending:true}).limit(1).maybeSingle();
 if(error||!visit||!isPlatform(visit.source)||!verifiedSearchEvent(visit as SearchRow))return;
 const {data:existing,error:readError}=await supabaseAdmin.from("analytics_events").select("id,event_name,source,created_at,session_id,user_id,page_path,metadata").eq("event_name",EVENTS.signup).eq("user_id",userId).limit(100);
 if(readError||((existing||[]) as SearchRow[]).some(verifiedSearchEvent))return;
 await insertSearchEvent({event_name:EVENTS.signup,event_type:"acquisition",source:visit.source,session_id:session,user_id:userId,role:"pet_parent",metadata:{attribution:"matched_search_session"}});
}

const recent=new Map<string,number>();
export async function recordCrawlerSignal(agent:{token:string;platform:string;purpose:string},path:string){
 const bucket=publicLanding(path)||(["/robots.txt","/sitemap.xml"].includes(path)?path:null);
 if(!bucket)return;
 const now=Date.now(),key=agent.token+"|"+bucket;
 if((recent.get(key)||0)>now-60000)return;
 if(recent.size>=512){for(const [k,v] of recent)if(v<=now-60000)recent.delete(k);if(recent.size>=512)return;}
 recent.set(key,now);
 try{await insertSearchEvent({event_name:EVENTS.crawler,event_type:"crawl_signal",source:agent.platform,page_path:bucket,metadata:{agent:agent.token,purpose:agent.purpose,verified:false,sampled:true}});}catch{/* Never delay public responses. */}
}
