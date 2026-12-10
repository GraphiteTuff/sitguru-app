import "server-only";
import {createHmac,randomUUID} from "node:crypto";
import {supabaseAdmin} from "@/lib/supabase/admin";
import {eventSignature,isSignedEvent} from "./signature";
import type {SearchRow} from "./model";
type Input={event_name:string;event_type:string;source:string;session_id?:string;user_id?:string;page_path?:string;role?:string;metadata:Record<string,unknown>};
function signingKey(){
 const dedicated=process.env.AI_SEARCH_EVENT_SIGNING_SECRET;
 if(dedicated)return dedicated;
 const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!serviceKey)throw Error("Search event signing unavailable");
 // Derive a domain-separated key rather than exposing or storing the service credential.
 return createHmac("sha256",serviceKey).update("sitguru:ai-search:event-signing:key:v1").digest("hex");
}
export async function insertSearchEvent(input:Input){
 const row={...input,id:randomUUID(),created_at:new Date().toISOString()};
 const signature=eventSignature(row,signingKey());
 return supabaseAdmin.from("analytics_events").insert({...row,metadata:{...row.metadata,signature}});
}
export function verifiedSearchEvent(row:SearchRow){try{return isSignedEvent(row,signingKey());}catch{return false;}}
