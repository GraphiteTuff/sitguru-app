"use server";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {verifiedUser,publicCreator} from "@/lib/creators/server";
import {validCreatorSlug} from "@/lib/creators/model";
import {creatorSubscriberState,episodeLikeStates,uuidPattern,type EngagementState} from "@/lib/reads/studio-engagement";
type Result={ok:true;state:EngagementState}|{ok:false;reason:"login"|"unavailable"};

export async function setEpisodeLiked(id:string,liked:boolean):Promise<Result>{
 if(typeof id!=="string"||!uuidPattern.test(id)||typeof liked!=="boolean")return {ok:false,reason:"unavailable"};
 const user=await verifiedUser();if(!user)return {ok:false,reason:"login"};
 const before=await episodeLikeStates([id],user.id);
 if(!before[id])return {ok:false,reason:"unavailable"};
 const {error}=liked?await db.from("reads_episode_likes").upsert({episode_id:id,user_id:user.id},{onConflict:"episode_id,user_id",ignoreDuplicates:true}):await db.from("reads_episode_likes").delete().eq("episode_id",id).eq("user_id",user.id);
 if(error)return {ok:false,reason:"unavailable"};
 const after=await episodeLikeStates([id],user.id);
 return after[id]?{ok:true,state:after[id]}:{ok:false,reason:"unavailable"};
}

export async function setCreatorSubscribed(slug:string,subscribed:boolean):Promise<Result>{
 if(typeof slug!=="string"||!validCreatorSlug(slug)||typeof subscribed!=="boolean")return {ok:false,reason:"unavailable"};
 const user=await verifiedUser();if(!user)return {ok:false,reason:"login"};
 if(!await publicCreator(slug))return {ok:false,reason:"unavailable"};
 const {error}=subscribed?await db.from("creator_network_follows").upsert({creator_slug:slug,user_id:user.id},{onConflict:"creator_slug,user_id",ignoreDuplicates:true}):await db.from("creator_network_follows").delete().eq("creator_slug",slug).eq("user_id",user.id);
 if(error)return {ok:false,reason:"unavailable"};
 return {ok:true,state:await creatorSubscriberState(slug,user.id)};
}
