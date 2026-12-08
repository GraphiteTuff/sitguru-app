"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {getReadsIdentity} from "@/lib/reads/access";
import {creatorAccess,parseCreatorItem,verifiedUser,publicCreator} from "@/lib/creators/server";
import {validCreatorSlug,publicHttps,episodeMedia} from "@/lib/creators/model";
import {homepagePodcastCatalog} from "@/lib/reads/queries";
import {canPlayEpisode,toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import {getPodcastRecruitmentTopic} from "@/lib/reads/podcast-recruitment-topics";
const studio="/reads/creators/studio",staff="/reads/creators/staff";
function staffReturn(form:FormData,role?:string){
 const p=form.get("staff_portal");
 if(p==="admin"&&role==="admin")return "/admin/creators";
 if(p==="manager"&&(role==="admin"||role==="manager"))return "/manager/creators";
 return role==="admin"?"/admin/creators":role==="manager"?"/manager/creators":staff;
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function refresh(slug:string){revalidatePath("/reads/creators");revalidatePath("/reads/creators/"+slug);revalidatePath(studio);revalidatePath(staff);revalidatePath("/admin/creators");revalidatePath("/manager/creators");revalidatePath("/reads");revalidatePath("/reads/podcasts");revalidatePath("/reads/books");revalidatePath("/reads/videos");}
export async function activateCreator(form:FormData){
 const access=await creatorAccess();
 if(!access||form.get("confirm")!=="yes")redirect(studio+"?result=restricted");
 const {user,profile}=access;
 if(profile.owner_user_id===user.id)redirect(studio+"?result=ready");
 const {data,error}=await db.from("creator_network_profiles").update({owner_user_id:user.id}).eq("slug",profile.slug).eq("owner_email",user.email!.trim().toLowerCase()).is("owner_user_id",null).select("slug").maybeSingle();
 if(error||!data)redirect(studio+"?result=restricted");
 redirect(studio+"?result=ready");
}
export async function submitCreatorItem(form:FormData){
 const access=await creatorAccess();if(!access||access.profile.owner_user_id!==access.user.id)redirect(studio+"?result=restricted");
 let item;try{item=parseCreatorItem(form);}catch{redirect(studio+"?result=invalid");}
 const edit=String(form.get("id")||"");const slug=access.profile.slug;
 if(edit&&!uuid.test(edit))redirect(studio+"?result=invalid");
 const row={...item,creator_slug:slug,created_by:access.user.id,status:"submitted",updated_at:new Date().toISOString()};
 const response=edit?await db.from("creator_network_items").update(row).eq("id",edit).eq("creator_slug",slug).eq("kind",item.kind).eq("status","changes_requested").select("id").maybeSingle():await db.from("creator_network_items").insert(row).select("id").single();
 if(response.error||!response.data)redirect(studio+"?result=unavailable");
 refresh(slug);redirect(studio+"?result=submitted");
}
export async function withdrawCreatorItem(form:FormData){
 const access=await creatorAccess();if(!access||access.profile.owner_user_id!==access.user.id)redirect(studio+"?result=restricted");
 const id=String(form.get("id")||"");if(!uuid.test(id))redirect(studio+"?result=invalid");
 const {data}=await db.from("creator_network_items").select("id").eq("id",id).eq("creator_slug",access.profile.slug).maybeSingle();
 if(!data)redirect(studio+"?result=restricted");
 const {error}=await db.rpc("review_creator_network_item",{p_item:id,p_actor:access.user.id,p_decision:"withdrawn",p_note:"Withdrawn by creator"});
 if(error)redirect(studio+"?result=unavailable");refresh(access.profile.slug);redirect(studio+"?result=withdrawn");
}
export async function submitStaffCreatorItem(form:FormData){
 const identity=await getReadsIdentity();const target=staffReturn(form,identity?.staffRole);if(!identity?.canSubmit)redirect(target+"?result=restricted");
 const slug=String(form.get("creator_slug")||"");if(!validCreatorSlug(slug)||!await publicCreator(slug))redirect(target+"?result=invalid");
 let item;try{item=parseCreatorItem(form);}catch{redirect(target+"?result=invalid");}
 const {error}=await db.from("creator_network_items").insert({...item,creator_slug:slug,created_by:identity.id,status:"submitted"});
 if(error)redirect(target+"?result=unavailable");refresh(slug);redirect(target+"?result=submitted");
}
export async function inviteCreator(form:FormData){
 const staffUser=await getReadsIdentity();const target=staffReturn(form,staffUser?.staffRole);if(!staffUser?.canManagePartnerships)redirect(target+"?result=restricted");
 const s=(key:string)=>String(form.get(key)||"").trim();const slug=s("slug").toLowerCase(),email=s("email").toLowerCase(),name=s("name"),org=s("organization"),show=s("show")||org,bio=s("bio"),website=s("website")?publicHttps(s("website")):null;
 if(!validCreatorSlug(slug)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!name||name.length>120||!org||org.length>180||show.length>180||bio.length>4000||(s("website")&&!website)||form.get("permission")!=="yes")redirect(target+"?result=invalid");
 const {error}=await db.from("creator_network_profiles").insert({slug,owner_email:email,public_name:name,organization:org,show_name:show,bio,website,active:true});
 if(error)redirect(target+"?result=unavailable");refresh(slug);redirect(target+"?result=invited");
}
export async function reviewCreatorItem(form:FormData){
 const identity=await getReadsIdentity();const target=staffReturn(form,identity?.staffRole);if(!identity?.canPublish)redirect(target+"?result=restricted");
 const id=String(form.get("id")||""),decision=String(form.get("decision")||""),note=String(form.get("note")||"").trim();
 if(!uuid.test(id)||!["publish","changes_requested","withdrawn"].includes(decision)||note.length>2000||(decision==="changes_requested"&&!note))redirect(target+"?result=invalid");
 const {data:item,error:lookupError}=await db.from("creator_network_items").select("creator_slug,url,kind,updated_at").eq("id",id).maybeSingle();
 if(lookupError||!item)redirect(target+"?result=unavailable");
 if(decision==="publish"&&(!await publicCreator(item.creator_slug)||!publicHttps(item.url)))redirect(target+"?result=invalid");
 const media=episodeMedia(item.url);const {error}=await db.rpc("review_creator_network_item",{p_item:id,p_actor:identity.id,p_decision:decision,p_note:note,p_expected_updated_at:item.updated_at,p_embed:item.kind==="episode"?media.embed:null,p_youtube:["episode","video"].includes(item.kind)?media.youtube:null});
 if(error)redirect(target+"?result=unavailable");refresh(item.creator_slug);redirect(target+"?result=reviewed");
}
export async function toggleCreatorFollow(form:FormData){
 const slug=String(form.get("slug")||"");if(!validCreatorSlug(slug)||!await publicCreator(slug))redirect("/reads/creators");
 const path="/reads/creators/"+slug;const user=await verifiedUser();if(!user)redirect("/login?next="+encodeURIComponent(path));
 if(form.get("action")==="unfollow"){await db.from("creator_network_follows").delete().eq("creator_slug",slug).eq("user_id",user.id);}
 else{await db.from("creator_network_follows").upsert({creator_slug:slug,user_id:user.id},{onConflict:"creator_slug,user_id",ignoreDuplicates:true});}
 revalidatePath(path);redirect(path);
}

export async function saveHomepageEpisode(form:FormData) {
 const access = await creatorAccess();
 if (!access || access.profile.owner_user_id !== access.user.id) redirect(studio+"?result=restricted");
 const id = String(form.get("episode") ?? "");
 if (id) {
   const owned = toHomepageEpisodes(await homepagePodcastCatalog(access.profile.slug));
   if (!owned.some(e=>e.id===id && canPlayEpisode(e))) redirect(studio+"?result=invalid");
 }
 const {data,error} = await db.from("creator_network_profiles").update({homepage_episode_id:id || null})
   .eq("slug",access.profile.slug).eq("owner_user_id",access.user.id).eq("active",true).select("slug").maybeSingle();
 if (error || !data) redirect(studio+"?result=unavailable");
 revalidatePath(studio);
 revalidatePath("/api/reads/homepage-listens");
 redirect(studio+"?result=homepage");
}

export async function managePodcastCategory(form:FormData){
 const actor=await getReadsIdentity();
 const target=staffReturn(form,actor?.staffRole);
 if(!actor?.canManagePartnerships)redirect(target+"?result=restricted");
 const topic=getPodcastRecruitmentTopic(form.get("category"));
 const slug=String(form.get("creator")||""), operation=form.get("operation");
 if(!topic||!validCreatorSlug(slug)||!await publicCreator(slug))redirect(target+"?result=invalid");
 const member={category:topic.slug,creator_slug:slug};
 let error;
 if(operation==="add")({error}=await db.from("podcast_category_creators").upsert(member,{onConflict:"category,creator_slug"}));
 else if(operation==="feature")({error}=await db.from("podcast_category_features").upsert(member,{onConflict:"category"}));
 else if(operation==="remove")({error}=await db.from("podcast_category_creators").delete().match(member));
 else if(operation==="unfeature")({error}=await db.from("podcast_category_features").delete().match(member));
 else redirect(target+"?result=invalid");
 if(error)redirect(target+"?result=unavailable");
 revalidatePath("/api/reads/homepage-listens");
 redirect(target+"?result=category#podcast-categories");
}
