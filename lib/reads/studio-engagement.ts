import "server-only";
import {supabaseAdmin as db} from "@/lib/supabase/admin";

export type EngagementState={count:number|null;active:boolean};
export const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function episodeLikeStates(ids:string[],userId?:string|null):Promise<Record<string,EngagementState>>{
 const unique=[...new Set(ids.filter(id=>uuidPattern.test(id)))];
 if(!unique.length)return {};
 const {data,error}=await db.rpc("reads_episode_like_counts",{p_ids:unique,p_user:userId||null});
 if(error)return {};
 return Object.fromEntries((data||[]).map((r:{episode_id:string;like_count:number|string;liked:boolean})=>[r.episode_id,{count:Number(r.like_count),active:!!r.liked}]));
}
export async function creatorSubscriberState(slug:string,userId?:string|null):Promise<EngagementState>{
 const [total,own]=await Promise.all([
  db.from("creator_network_follows").select("creator_slug",{count:"exact",head:true}).eq("creator_slug",slug),
  userId?db.from("creator_network_follows").select("creator_slug").eq("creator_slug",slug).eq("user_id",userId).maybeSingle():Promise.resolve({data:null,error:null})
 ]);
 return {count:total.error?null:total.count,active:!!own.data};
}
