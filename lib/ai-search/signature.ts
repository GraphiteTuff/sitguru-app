import {createHmac,timingSafeEqual} from "node:crypto";
type EventFields={id?:string;event_name?:string;source?:string|null;session_id?:string|null;user_id?:string|null;page_path?:string|null;created_at:string;metadata?:Record<string,unknown>|null};
function stable(value:unknown):unknown {
 if(Array.isArray(value))return value.map(stable);
 if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,stable(v)]));
 return value;
}
export function eventSignature(row:EventFields,key:string){
 const {signature:_signature,...metadata}=row.metadata||{};
 const message=JSON.stringify(stable({id:row.id,event:row.event_name,source:row.source||null,session:row.session_id||null,user:row.user_id||null,path:row.page_path||null,at:new Date(row.created_at).toISOString(),metadata}));
 return createHmac("sha256",key).update("sitguru:ai-search:v1\0"+message).digest("hex");
}
export function isSignedEvent(row:EventFields,key:string){
 const signature=row.metadata?.signature;
 if(typeof signature!=="string"||!/^[a-f0-9]{64}$/.test(signature)||!row.id||!Number.isFinite(Date.parse(row.created_at)))return false;
 return timingSafeEqual(Buffer.from(signature,"hex"),Buffer.from(eventSignature(row,key),"hex"));
}
