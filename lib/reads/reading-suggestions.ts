import "server-only";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import type {ReadingFormat} from "./reading-engagement";
export type ReadingSuggestion={id:string;content_type:ReadingFormat;title:string;author_publisher:string;source_url:string|null;content_slug:string|null;display_name:string;recommendation:string;status:"submitted"|"published"|"declined";created_at:string};
const cols="id,content_type,title,author_publisher,source_url,content_slug,display_name,recommendation,status,created_at";
export async function publishedReadingSuggestions(format:ReadingFormat):Promise<ReadingSuggestion[]>{
 const {data,error}=await db.from("reads_reading_suggestions").select(cols).eq("content_type",format).eq("status","published").order("created_at",{ascending:false}).limit(24);
 if(error)throw new Error("Community recommendations unavailable");return (data||[]) as ReadingSuggestion[];
}
export async function reviewReadingSuggestions():Promise<ReadingSuggestion[]>{
 const {data,error}=await db.from("reads_reading_suggestions").select(cols).order("created_at",{ascending:false}).limit(200);
 if(error)throw new Error("Review queue unavailable");return (data||[]) as ReadingSuggestion[];
}
