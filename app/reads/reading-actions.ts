"use server";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {verifiedUser} from "@/lib/creators/server";
import {fetchContentBySlug} from "@/lib/reads/queries";
import {isReadingItem,canFollowReading,readingKey,readingStates,readingSlugPattern,type ReadingFormat,type ReadingKind,type ReadingState} from "@/lib/reads/reading-engagement";
type Result={ok:true;state:ReadingState}|{ok:false;reason:"login"|"unavailable"};
export async function setReadingEngagement(format:ReadingFormat,slug:string,kind:ReadingKind,active:boolean):Promise<Result>{
 if(!["book","magazine","video","author","expert"].includes(format)||typeof slug!=="string"||!readingSlugPattern.test(slug)||!["like","save","follow"].includes(kind)||typeof active!=="boolean"||(kind==="follow"&&!canFollowReading(format)))return {ok:false,reason:"unavailable"};
 try{
  const user=await verifiedUser();if(!user)return {ok:false,reason:"login"};
  const item=await fetchContentBySlug(format,slug);
  if(!isReadingItem(item)||item.content_type!==format)return {ok:false,reason:"unavailable"};
  const key=readingKey(item,kind);
  const {error}=active?await db.from("reads_reading_engagement").upsert({user_id:user.id,kind,target_key:key,content_type:format,content_slug:item.slug},{onConflict:"user_id,kind,target_key",ignoreDuplicates:true}):await db.from("reads_reading_engagement").delete().eq("user_id",user.id).eq("kind",kind).eq("target_key",key);
  if(error)return {ok:false,reason:"unavailable"};
  const result=(await readingStates([item],user.id))[item.slug]?.[kind];
  return result?{ok:true,state:result}:{ok:false,reason:"unavailable"};
 }catch{return {ok:false,reason:"unavailable"};}
}
