import "server-only";
import {createHash} from "node:crypto";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {fetchContentBySlug,fetchPublishedContent} from "./queries";
import {isPublishedPublic} from "./public-presentation";
import type {ReadsContentDetail} from "./types";

export type ReadingFormat="book"|"magazine"|"video"|"author"|"expert";
export function canFollowReading(format:ReadingFormat){return ["magazine","author","expert"].includes(format);}
export type ReadingKind="like"|"save"|"follow";
export type ReadingState={count:number|null;active:boolean};
export type ReadingStates={like:ReadingState;save:ReadingState;follow:ReadingState|null};
export const emptyReadingState:ReadingState={count:null,active:false};
export const readingSlugPattern=/^[a-z0-9][a-z0-9-]{0,254}$/i;
export function isReadingItem(item:ReadsContentDetail|null|undefined):item is ReadsContentDetail & {content_type:ReadingFormat}{
 return Boolean(item&&["book","magazine","video","author","expert"].includes(item.content_type)&&readingSlugPattern.test(item.slug)&&isPublishedPublic(item)&&(!item.id.startsWith("demo-")||item.id==="demo-book-the-forever-dog"));
}
export function publicationKey(item:ReadsContentDetail){
 const name=item.publication?.publication_name?.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
 return "publication:"+createHash("sha256").update(name?"name:"+name:"slug:"+item.slug).digest("hex");
}
export function readingKey(item:ReadsContentDetail,kind:ReadingKind){
 return kind==="follow"&&item.content_type==="magazine"?publicationKey(item):item.content_type+":"+item.slug;
}
export async function readingStates(items:ReadsContentDetail[],userId?:string|null):Promise<Record<string,ReadingStates>>{
 const allowed=items.filter(isReadingItem);
 const keys=[...new Set(allowed.flatMap(item=>[readingKey(item,"like"),...(item.content_type==="magazine"?[publicationKey(item)]:[])]))];
 const counts=new Map<string,ReadingState>();
 for(let offset=0;offset<keys.length;offset+=100){
  const {data,error}=await db.rpc("reads_reading_engagement_counts",{p_keys:keys.slice(offset,offset+100),p_user:userId||null});
  if(error)throw new Error("Reading engagement unavailable");
  for(const row of (data||[]) as {target_key:string;kind:ReadingKind;engagement_count:number|string|null;active:boolean}[]){
   counts.set(row.kind+"|"+row.target_key,{count:row.engagement_count===null?null:Number(row.engagement_count),active:Boolean(row.active)});
  }
 }
 return Object.fromEntries(allowed.map(item=>[item.slug,{
  like:counts.get("like|"+readingKey(item,"like"))||emptyReadingState,
  save:counts.get("save|"+readingKey(item,"save"))||emptyReadingState,
  follow:canFollowReading(item.content_type)?counts.get("follow|"+readingKey(item,"follow"))||emptyReadingState:null
 }]));
}
export async function readingLibrary(format:ReadingFormat,kind:"save"|"follow",userId:string):Promise<ReadsContentDetail[]>{
 if(kind==="follow"&&!canFollowReading(format))return [];
 const entries:{target_key:string;content_slug:string}[]=[];
 for(let offset=0;;offset+=100){
  const {data,error}=await db.from("reads_reading_engagement").select("target_key,content_slug").eq("user_id",userId).eq("kind",kind).eq("content_type",format).order("created_at",{ascending:false}).order("target_key").range(offset,offset+99);
  if(error)throw new Error("Reading library unavailable");
  entries.push(...(data||[]));
  if(!data||data.length<100)break;
 }
 if(!entries.length)return [];
 if(kind==="follow"&&format==="magazine"){
  const keys=new Set(entries.map(e=>e.target_key));const found:ReadsContentDetail[]=[];
  for(let offset=0;;offset+=100){
   const batch=await fetchPublishedContent({format:"magazine",limit:100,offset});
   found.push(...batch.filter(item=>isReadingItem(item)&&keys.has(publicationKey(item))));
   if(batch.length<100)break;
  }
  const deduped=new Map(found.map(item=>[item.slug,item]));
  return [...deduped.values()].sort((a,b)=>(Date.parse(b.publication?.issue_date||b.published_at||"")||0)-(Date.parse(a.publication?.issue_date||a.published_at||"")||0));
 }
 const items:ReadsContentDetail[]=[];
 for(let offset=0;offset<entries.length;offset+=8){
  const batch=await Promise.all(entries.slice(offset,offset+8).map(e=>fetchContentBySlug(format,e.content_slug)));
  items.push(...batch.filter(isReadingItem));
 }
 return items;
}
