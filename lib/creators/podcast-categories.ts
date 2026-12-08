import "server-only";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {publicAvatar} from "./model";

export async function podcastCategoryMembers(category?:string) {
 let query=db.from("podcast_category_creators").select("category,creator_slug,creator_network_profiles!inner(public_name,show_name,avatar_url,active),podcast_category_features(category)").eq("creator_network_profiles.active",true).order("creator_slug");
 if(category) query=query.eq("category",category);
 const {data,error}=await query;
 if(error)throw new Error("Podcast categories unavailable");
 return (data||[]).map(row=>{
   const profile=Array.isArray(row.creator_network_profiles)?row.creator_network_profiles[0]:row.creator_network_profiles;
   return {category:String(row.category),slug:String(row.creator_slug),name:String(profile.public_name),show:String(profile.show_name),avatar:publicAvatar(profile.avatar_url),
     featured:Array.isArray(row.podcast_category_features)?row.podcast_category_features.length>0:Boolean(row.podcast_category_features)};
 });
}
