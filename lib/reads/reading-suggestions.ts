import "server-only";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
export type SuggestionFormat="book"|"magazine"|"video"|"podcast";
export type MemberSource="member"|"guru"|"pet_parent";
export type ReadingSuggestion={id:string;content_type:SuggestionFormat;member_source:MemberSource;title:string;author_publisher:string;source_url:string|null;content_slug:string|null;display_name:string;recommendation:string;status:"submitted"|"published"|"declined";created_at:string};
const cols="id,content_type,member_source,title,author_publisher,source_url,content_slug,display_name,recommendation,status,created_at";
export async function publishedReadingSuggestions(format:SuggestionFormat):Promise<ReadingSuggestion[]>{
 const {data,error}=await db.from("reads_reading_suggestions").select(cols).eq("content_type",format).eq("status","published").order("created_at",{ascending:false}).limit(24);
 if(error)throw new Error("Community recommendations unavailable");return (data||[]) as ReadingSuggestion[];
}
export async function publishedMemberPicks(source:Exclude<MemberSource,"member">,format?:string,q?:string):Promise<ReadingSuggestion[]>{
 let query=db.from("reads_reading_suggestions").select(cols).eq("status","published").eq("member_source",source).order("created_at",{ascending:false}).limit(100);
 if(format)query=query.eq("content_type",format);
 const {data,error}=await query;if(error)throw Error("Community picks unavailable");
 const term=q?.trim().toLowerCase();
 return ((data||[]) as ReadingSuggestion[]).filter(p=>!term||[p.title,p.author_publisher,p.display_name,p.recommendation].join(" ").toLowerCase().includes(term));
}
export async function memberSource(userId:string):Promise<MemberSource>{
 const [guru,profile]=await Promise.all([
  db.from("gurus").select("id").eq("user_id",userId).eq("is_active",true).eq("is_verified",true).limit(1).maybeSingle(),
  db.from("profiles").select("role,is_active").eq("id",userId).maybeSingle()
 ]);
 if(!guru.error&&guru.data)return "guru";
 if(!profile.error&&profile.data&&profile.data.is_active!==false&&["customer","pet_parent"].includes(String(profile.data?.role)))return "pet_parent";
 return "member";
}
export async function reviewReadingSuggestions():Promise<ReadingSuggestion[]>{
 const {data,error}=await db.from("reads_reading_suggestions").select(cols).order("created_at",{ascending:false}).limit(200);
 if(error)throw new Error("Review queue unavailable");return (data||[]) as ReadingSuggestion[];
}

/** Rolling 30-day reporting window for the server-side community review. */
export function readingReviewSince():string{return new Date(Date.now()-30*86400000).toISOString();}
