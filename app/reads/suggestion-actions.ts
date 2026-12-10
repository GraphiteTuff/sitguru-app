"use server";
import {revalidatePath} from "next/cache";
import {verifiedUser} from "@/lib/creators/server";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {getReadsIdentity} from "@/lib/reads/access";
import {fetchContentBySlug} from "@/lib/reads/queries";
import {readingSlugPattern} from "@/lib/reads/reading-engagement";
import {isPublishedPublic} from "@/lib/reads/public-presentation";
import {memberSource,type SuggestionFormat} from "@/lib/reads/reading-suggestions";
export async function submitReadingSuggestion(form:FormData):Promise<{ok:boolean;message:string}>{
 const user=await verifiedUser();if(!user)return {ok:false,message:"Please sign in to share your recommendation."};
 const get=(key:string)=>String(form.get(key)||"").trim();
 const format=get("format") as SuggestionFormat;
 const source=await memberSource(user.id);
 const requested=get("source");
 if(requested&&requested!==source)return {ok:false,message:"This recommendation lane requires the matching registered SitGuru account."};
 let title=get("title"),author=get("author"),slug=get("slug");
 const name=get("name"),recommendation=get("recommendation"),rawUrl=get("url");
 if(!["book","magazine","video","podcast"].includes(format)||name.length<1||name.length>80||recommendation.length<10||recommendation.length>1200||form.get("consent")!=="yes")return {ok:false,message:"Enter a public display name, recommendation and consent."};
 if(slug){
  if(!readingSlugPattern.test(slug))return {ok:false,message:"Invalid title."};
  const item=await fetchContentBySlug(format,slug);
  if(!item||!isPublishedPublic(item)||item.content_type!==format||(item.id.startsWith("demo-")&&item.id!=="demo-book-the-forever-dog"))return {ok:false,message:"This title is not available."};
  title=item.title;author=item.book?.author_name||item.publication?.publication_name||item.podcast?.show_name||item.video?.guest_name||"";
 }else slug="";
 if(!title||title.length>200||author.length>160)return {ok:false,message:"Enter a valid title and author or publisher."};
 let url:string|null=null;
 if(rawUrl){try{const parsed=new URL(rawUrl);if(parsed.protocol!=="https:"||parsed.username||parsed.password||rawUrl.length>2048)throw Error();url=parsed.href;}catch{return {ok:false,message:"Use a valid HTTPS publisher or retailer link."};}}
 // Limit pending submissions, and never trust identity/role fields from the form.
 const {count,error:countError}=await db.from("reads_reading_suggestions").select("id",{count:"exact",head:true}).eq("user_id",user.id).gte("created_at",new Date(Date.now()-86400000).toISOString());
 if(countError)return {ok:false,message:"Recommendations are temporarily unavailable."};
 if((count||0)>=10)return {ok:false,message:"You've reached today's recommendation limit. Try again tomorrow."};
 const {error}=await db.from("reads_reading_suggestions").insert({user_id:user.id,member_source:source,content_type:format,title,author_publisher:author,source_url:url,content_slug:slug||null,display_name:name,recommendation,status:"submitted"});
 if(error)return {ok:false,message:error.code==="23505"?"You already have this title waiting for review.":"Unable to submit. Please try again."};
 return {ok:true,message:"Thank you! Your recommendation was sent to the SitGuru team for review."};
}
export async function moderateReadingSuggestion(id:string,status:"published"|"declined"){
 const staff=await getReadsIdentity();if(!staff?.canPublish||!staff.canReview||!/^[0-9a-f-]{36}$/i.test(id)||!["published","declined"].includes(status))return {ok:false,message:"Not authorized."};
 const {data,error}=await db.from("reads_reading_suggestions").update({status,reviewed_by:staff.id,reviewed_at:new Date().toISOString()}).eq("id",id).in("status",status==="published"?["submitted"]:["submitted","published"]).select("id").maybeSingle();
 if(error||!data)return {ok:false,message:"Unable to update; the recommendation may already have been reviewed."};
 for(const path of ["/reads/books","/reads/magazines","/manager/reads/community","/admin/growth/reads/community","/reads/community/"+id,"/reads/videos","/reads/podcasts","/reads/guru-picks","/reads/pet-parent-picks"])revalidatePath(path);
 return {ok:true,message:status==="published"?"Recommendation published.":"Recommendation declined."};
}
