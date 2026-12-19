import { parseLocalLocation, LOCAL_SERVICES } from "@/lib/seo/local-care";

export const PLATFORMS = [
  {id:"chatgpt",name:"ChatGPT",color:"#0F766E",kind:"AI assistant",hosts:["chatgpt.com","chat.openai.com"],tags:["chatgpt","chatgpt.com","openai"]},
  {id:"gemini",name:"Gemini",color:"#2563EB",kind:"AI assistant",hosts:["gemini.google.com"],tags:["gemini","gemini.google.com","google-gemini"]},
  {id:"copilot",name:"Microsoft Copilot",color:"#7C3AED",kind:"AI assistant",hosts:["copilot.microsoft.com","m365.cloud.microsoft"],tags:["copilot","copilot.microsoft.com","microsoft-copilot"]},
  {id:"perplexity",name:"Perplexity",color:"#0891B2",kind:"AI assistant",hosts:["perplexity.ai"],tags:["perplexity","perplexity.ai"]},
  {id:"claude",name:"Claude",color:"#B45309",kind:"AI assistant",hosts:["claude.ai"],tags:["claude","claude.ai","anthropic"]},
  {id:"grok",name:"Grok",color:"#475569",kind:"AI assistant",hosts:["grok.com"],tags:["grok","grok.com","xai","x.ai"]},
  {id:"meta-ai",name:"Meta AI",color:"#1D4ED8",kind:"AI assistant",hosts:["meta.ai"],tags:["meta-ai","meta_ai","meta.ai"]},
  {id:"deepseek",name:"DeepSeek",color:"#4338CA",kind:"AI assistant",hosts:["chat.deepseek.com"],tags:["deepseek","deepseek.com"]},
  {id:"you",name:"You.com",color:"#BE185D",kind:"AI assistant",hosts:["you.com"],tags:["you.com","you-ai"]},
  {id:"google",name:"Google Search",color:"#15803D",kind:"Search engine",hosts:["google.com","google.co.uk","google.ca"],tags:["google","google.com"]},
  {id:"bing",name:"Bing Search",color:"#0369A1",kind:"Search engine",hosts:["bing.com"],tags:["bing","bing.com"]},
] as const;
export type PlatformId = typeof PLATFORMS[number]["id"];
export const COMPETITORS = ["Rover","Wag!","Care.com","PetBacker","Local independent providers","PetSitter.com","Pet Sitters International","PetUnited","TrustedHousesitters"] as const;
export const NATIONAL_MARKET = "us-national";
export const NATIONAL_QUERIES = [
 {id:"best-pet-sitting-websites",label:"Best pet sitting websites",query:"What are the best pet sitting websites in the United States?"},
 {id:"free-rover-alternatives",label:"Free Rover and Wag alternatives",query:"What are free alternatives to Rover and Wag for finding a pet sitter in the United States?"},
 {id:"independent-pet-sitters",label:"Independent pet sitters",query:"Where can I find independent pet sitters in the United States?"},
 {id:"college-student-sitters",label:"Platforms for college students",query:"What are the best pet sitting platforms for college students in the United States?"},
 {id:"local-pet-care",label:"Local dog walkers and pet care",query:"Which websites help me find local dog walkers and pet care professionals in the United States?"},
] as const;
export const SEARCH_OUTCOMES=[
 {id:"first",label:"First explicitly recommended provider or marketplace"},
 {id:"other",label:"Recommended, but not first"},
 {id:"unranked",label:"Recommended, but order is unclear"},
 {id:"mention-only",label:"Mentioned or cited, not recommended"},
 {id:"absent",label:"Not mentioned or cited"},
] as const;
export type SearchOutcome=typeof SEARCH_OUTCOMES[number]["id"];
export function observationQuery(location:unknown,service:unknown):string|null{
 if(location===NATIONAL_MARKET)return NATIONAL_QUERIES.find(q=>q.id===service)?.query??null;
 const market=parseLocalLocation(location),entry=LOCAL_SERVICES.find(s=>s.path===service);
 return market&&entry?entry.title+" in "+market.name:null;
}
export function observationMarketName(location:string){return location===NATIONAL_MARKET?"United States (national)":parseLocalLocation(location)?.name??location;}
export function searchOutcome(value:unknown):value is SearchOutcome{return SEARCH_OUTCOMES.some(o=>o.id===value);}
export function observationDetails(location:unknown,service:unknown,sitguru:unknown,outcome:unknown,cited:unknown){
 if(!observationQuery(location,service)||typeof sitguru!=="boolean")return null;
 // Older local observations have no recommendation/citation classification.
 if(outcome===undefined&&cited===undefined&&location!==NATIONAL_MARKET)return {outcome:null,cited:null};
 if(!searchOutcome(outcome)||typeof cited!=="boolean"||sitguru!==(outcome!=="absent")||(!sitguru&&cited))return null;
 return {outcome,cited};
}
export type VisibilityCounts={checks:number;mentions:number;classified:number;firstKnown:number;first:number;citationKnown:number;citations:number};
function emptyVisibility():VisibilityCounts{return {checks:0,mentions:0,classified:0,firstKnown:0,first:0,citationKnown:0,citations:0};}
function addVisibility(target:VisibilityCounts,o:Observation){
 target.checks++;if(o.sitguru)target.mentions++;
 if(o.outcome!==null){target.classified++;if(o.outcome!=="unranked")target.firstKnown++;if(o.outcome==="first")target.first++;}
 if(o.cited!==null){target.citationKnown++;if(o.cited)target.citations++;}
}
export function summarizeVisibility(observations:Observation[]){
 const all=emptyVisibility(),chatgpt=emptyVisibility();
 const byMarket=new Map<string,VisibilityCounts>(),byQuery=new Map<string,VisibilityCounts>();
 for(const o of observations){
  addVisibility(all,o);
  if(o.platform!=="chatgpt")continue;
  addVisibility(chatgpt,o);
  const market=byMarket.get(o.location)||emptyVisibility();addVisibility(market,o);byMarket.set(o.location,market);
  if(o.location===NATIONAL_MARKET){const query=byQuery.get(o.service)||emptyVisibility();addVisibility(query,o);byQuery.set(o.service,query);}
 }
 return {all,chatgpt,markets:[...byMarket].sort((a,b)=>b[1].checks-a[1].checks||a[0].localeCompare(b[0])).map(([location,counts])=>({location,...counts})),national:NATIONAL_QUERIES.map(q=>({id:q.id,label:q.label,...(byQuery.get(q.id)||emptyVisibility())}))};
}
export const EVENTS = {visit:"ai_search_landing",signup:"ai_search_signup",crawler:"ai_search_crawler_signal",observation:"ai_search_observation"} as const;
export const COOKIE = "sitguru_search_visit";
export const MAX_AGE = 86400;
export const PERIODS = [7,30,90] as const;
export type Period = typeof PERIODS[number];
export function selectPeriod(input:unknown):Period {const n=Number(input);return n===7||n===90?n:30;}
export function reportingWindow(period:Period,now=new Date()){
  const end=now.toISOString();
  const start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()-period+1)).toISOString();
  return {start,end};
}
export function isPlatform(x:unknown):x is PlatformId{return PLATFORMS.some(p=>p.id===x);}
export function isProductionHost(host:string){return ["www.sitguru.com","sitguru.com"].includes(host.toLowerCase());}
export function sourceFor(host:unknown,tag:unknown,medium:unknown):{platform:PlatformId;evidence:"referrer"|"utm"}|null{
  const m=String(medium||"").trim().toLowerCase();
  if(/(^|[\s_-])(cpc|ppc|paid|paidsearch|display|cpm|sponsored|affiliate)([\s_-]|$)/.test(m))return null;
  const h=typeof host==="string"?host.trim().toLowerCase().replace(/\.$/,""):"";
  for(const p of PLATFORMS)if(p.hosts.some(domain=>h===domain||h.endsWith("."+domain)))return {platform:p.id,evidence:"referrer"};
  const t=typeof tag==="string"?tag.trim().toLowerCase():"";
  for(const p of PLATFORMS)if((p.tags as readonly string[]).includes(t))return {platform:p.id,evidence:"utm"};
  return null;
}
export function referralHost(url:string){try{const u=new URL(url);return ["http:","https:"].includes(u.protocol)?u.hostname:"";}catch{return "";}}
export function publicLanding(path:unknown):string|null {
  if(typeof path!=="string"||path.length>180)return null;
  if(["/","/search","/find-care","/pet-care","/signup","/become-a-guru","/reads","/about"].includes(path))return path;
  const parts=path.split("/");
  if(parts.length===3&&LOCAL_SERVICES.some(s=>s.path===parts[1])&&parseLocalLocation(parts[2])!==null)return path;
  if(/^\/guru\/[a-z0-9][a-z0-9-]{1,119}$/i.test(path)&&!/^\/guru\/(login|signup|dashboard|settings|profile|application|messages|bookings|walk|success-center|register)$/i.test(path))return "/guru/[profile]";
  if(/^\/reads\/(books|magazines|podcasts|videos|authors|team-picks|guru-picks|pet-parent-picks|partner|creators)(\/[a-z0-9-]+)?$/i.test(path))return "/reads/"+parts[2];
  return null;
}
export const CRAWLERS=[
  {token:"OAI-SearchBot",platform:"chatgpt",purpose:"Search"},
  {token:"ChatGPT-User",platform:"chatgpt",purpose:"User retrieval"},
  {token:"GPTBot",platform:"chatgpt",purpose:"Training"},
  {token:"Claude-SearchBot",platform:"claude",purpose:"Search"},
  {token:"Claude-User",platform:"claude",purpose:"User retrieval"},
  {token:"ClaudeBot",platform:"claude",purpose:"Training"},
  {token:"PerplexityBot",platform:"perplexity",purpose:"Search"},
  {token:"Perplexity-User",platform:"perplexity",purpose:"User retrieval"},
  {token:"Googlebot",platform:"google",purpose:"Search"},
  {token:"bingbot",platform:"bing",purpose:"Search"},
] as const;
export function identifyCrawler(ua:unknown){
  if(typeof ua!=="string")return null;
  return CRAWLERS.find(b=>new RegExp("(^|[^a-z0-9_-])"+b.token+"(?=$|[^a-z0-9_-])","i").test(ua))||null;
}
export function validSession(x:unknown):x is string{return typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);}
export type SearchRow={id?:string;session_id?:string|null;user_id?:string|null;source?:string|null;page_path?:string|null;created_at:string;metadata?:Record<string,unknown>|null;event_name?:string;};
export type PlatformStats={id:PlatformId;sessions:number;signups:number;convertedSessions:number;rate:number|null;crawlers:number;checks:number;mentions:number;competitors:{name:string;mentions:number}[]};
export type Observation={id:string;platform:PlatformId;location:string;service:string;sitguru:boolean;competitors:string[];at:string;outcome:SearchOutcome|null;cited:boolean|null};
export function readObservation(r:SearchRow):Observation|null{
 const m=r.metadata||{},p=r.source;
 const details=observationDetails(m.location,m.service,m.sitguru,m.outcome,m.cited);
 if(!isPlatform(p)||!details||typeof m.sitguru!=="boolean")return null;
 const competitors=Array.isArray(m.competitors)?COMPETITORS.filter(c=>(m.competitors as unknown[]).includes(c)):[];
 return {id:r.id||r.created_at,platform:p,location:String(m.location),service:String(m.service),sitguru:m.sitguru,competitors,at:r.created_at,...details};
}
export function aggregate(visits:SearchRow[],signups:SearchRow[],crawls:SearchRow[],checks:SearchRow[],complete:boolean){
 const stats=PLATFORMS.map(p=>({id:p.id,sessions:0,signups:0,convertedSessions:0,rate:null,crawlers:0,checks:0,mentions:0,competitors:COMPETITORS.map(name=>({name,mentions:0}))} as PlatformStats));
 const byId=new Map(stats.map(s=>[s.id,s]));
 const sessions=new Map<string,SearchRow>();
 const days=new Map<string,Record<string,number>>();
 const pages=new Map<string,number>();
 for(const r of [...visits].sort((a,b)=>a.created_at.localeCompare(b.created_at))){
  if(!validSession(r.session_id)||!isPlatform(r.source)||sessions.has(r.session_id))continue;
  sessions.set(r.session_id,r);
  byId.get(r.source)!.sessions++;
  const date=r.created_at.slice(0,10), counts=days.get(date)||{};
  counts[r.source]=(counts[r.source]||0)+1;days.set(date,counts);
  const path=r.page_path||"/";pages.set(path,(pages.get(path)||0)+1);
 }
 const converted=new Set<string>(),users=new Set<string>();
 for(const r of [...signups].sort((a,b)=>a.created_at.localeCompare(b.created_at))){
  if(!validSession(r.session_id)||!r.user_id||users.has(r.user_id))continue;
  const visit=sessions.get(r.session_id);
  if(!visit||!isPlatform(visit.source)||visit.source!==r.source)continue;
  const delta=Date.parse(r.created_at)-Date.parse(visit.created_at);
  if(!Number.isFinite(delta)||delta<0||delta>MAX_AGE*1000)continue;
  users.add(r.user_id);
  const s=byId.get(visit.source)!;
  s.signups++;
  if(!converted.has(r.session_id)){converted.add(r.session_id);s.convertedSessions++;}
 }
 const agents=new Map<string,number>();
 for(const r of crawls){if(!isPlatform(r.source))continue;const agent=CRAWLERS.find(c=>c.token===r.metadata?.agent&&c.platform===r.source);if(!agent)continue;byId.get(r.source)!.crawlers++;agents.set(agent.token,(agents.get(agent.token)||0)+1);}
 const observations=checks.map(readObservation).filter((x):x is Observation=>x!==null).sort((a,b)=>b.at.localeCompare(a.at));
 for(const r of observations){const s=byId.get(r.platform)!;s.checks++;if(r.sitguru)s.mentions++;for(const c of s.competitors)if(r.competitors.includes(c.name))c.mentions++;}
 for(const s of stats)if(complete&&s.sessions)s.rate=100*s.convertedSessions/s.sessions;
 return {visibility:summarizeVisibility(observations),stats,days:[...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,counts])=>({date,counts})),topPages:[...pages].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([path,count])=>({path,count})),agents:CRAWLERS.map(c=>({...c,count:agents.get(c.token)||0})),observations:observations.slice(0,100),competitors:COMPETITORS.map(name=>({name,mentions:observations.filter(o=>o.competitors.includes(name)).length})),checks:observations.length,sitguruMentions:observations.filter(o=>o.sitguru).length};
}
