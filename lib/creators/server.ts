import "server-only";
import {createClient} from "@/lib/supabase/server";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {type CreatorProfile,type CreatorItem,validCreatorSlug,publicHttps,episodeMedia,CREATOR_KINDS} from "./model";
const PROFILE="slug,public_name,organization,show_name,bio,website,avatar_url,founding,active";
const ITEMS="id,creator_slug,kind,title,description,url,image_url,price_label,event_date,status,created_at";
export async function publicCreator(slug:string):Promise<CreatorProfile|null>{
 if(!validCreatorSlug(slug))return null;
 const {data,error}=await db.from("creator_network_profiles").select(PROFILE).eq("slug",slug).eq("active",true).maybeSingle();
 if(error)throw new Error("Creator Network unavailable");
 return data as CreatorProfile|null;
}
export async function publicCreators():Promise<CreatorProfile[]>{
 const {data,error}=await db.from("creator_network_profiles").select(PROFILE).eq("active",true).order("founding",{ascending:false}).order("public_name").limit(100);
 if(error)throw new Error("Creator Network unavailable");return (data||[]) as CreatorProfile[];
}
export async function publicCreatorItems(slug:string):Promise<CreatorItem[]>{
 const {data,error}=await db.from("creator_network_items").select(ITEMS).eq("creator_slug",slug).eq("status","published").not("kind","in","(brand_asset,podcast_feed)").order("created_at",{ascending:false}).limit(100);
 if(error)throw new Error("Creator content unavailable");
 const rows=(data||[]) as CreatorItem[];
 // If a staff member archives a synced Reads record separately, respect that decision.
 const linked=rows.filter(x=>x.kind==="episode"||x.kind==="book"||(x.kind==="video"&&episodeMedia(x.url).youtube));
 if(!linked.length)return rows;
 const {data:catalog,error:catalogError}=await db.from("reads_content").select("id,status,visibility,published_at").in("id",linked.map(x=>x.id));
 if(catalogError)throw new Error("Reads catalog unavailable");
 const approved=new Set((catalog||[]).filter(x=>x.status==="published"&&x.visibility==="public"&&(!x.published_at||Date.parse(x.published_at)<=Date.now())).map(x=>x.id));
 const ids=new Set(linked.map(x=>x.id));
 return rows.filter(x=>!ids.has(x.id)||approved.has(x.id));
}
export async function verifiedUser(){
 const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
 return !error&&user?.email&&user.email_confirmed_at?user:null;
}
export async function creatorAccess(){
 const user=await verifiedUser();if(!user)return null;
 return creatorAccessForUser(user);
}
// Only pass an identity returned by Supabase auth.getUser().
export async function creatorAccessForUser(user: import("@supabase/supabase-js").User){
 if(!user.email || !user.email_confirmed_at)return null;
 const {data,error}=await db.from("creator_network_profiles").select("slug,public_name,organization,show_name,bio,website,avatar_url,founding,active,owner_user_id").eq("owner_email",user.email!.trim().toLowerCase()).eq("active",true).maybeSingle();
 if(error)throw new Error("Creator workspace unavailable");
 if(!data||(data.owner_user_id&&data.owner_user_id!==user.id))return null;
 return {user,profile:data as CreatorProfile&{owner_user_id:string|null}};
}
export async function creatorItems(slug:string):Promise<CreatorItem[]>{
 const {data,error}=await db.from("creator_network_items").select("id,creator_slug,kind,title,description,url,image_url,price_label,event_date,status,created_at,review_note").eq("creator_slug",slug).order("created_at",{ascending:false}).limit(200);
 if(error)throw new Error("Submissions unavailable");return (data||[]) as CreatorItem[];
}
export async function creatorMetrics(slug:string){
 const since=new Date(Date.now()-30*86400000).toISOString();
 const [views,outbound,visits,follows,items]=await Promise.all([
 db.from("reads_analytics_events").select("id",{count:"exact",head:true}).eq("event_name","page_view").contains("metadata",{creator:slug,surface:"creator_profile"}).gte("created_at",since),
 db.from("creator_network_events").select("id",{count:"exact",head:true}).eq("creator_slug",slug).eq("event_kind","outbound").gte("created_at",since),
 db.from("creator_network_events").select("id",{count:"exact",head:true}).eq("creator_slug",slug).eq("event_kind","sitguru_visit").gte("created_at",since),
 db.from("creator_network_follows").select("user_id",{count:"exact",head:true}).eq("creator_slug",slug),
 db.from("creator_network_items").select("id").eq("creator_slug",slug).eq("kind","episode").eq("status","published").limit(1000)]);
 const plays=items.error?null:items.data?.length?await db.from("reads_analytics_events").select("id",{count:"exact",head:true}).eq("event_name","podcast_play").in("content_id",items.data.map(x=>x.id)).gte("created_at",since):{count:0,error:null};
 const count=(r:{count:number|null;error:unknown}|null)=>r?.error||!r?null:r.count??0;
 return {views:count(views),outbound:count(outbound),visits:count(visits),follows:count(follows),plays:count(plays)};
}
export function parseCreatorItem(form:FormData){
 const str=(key:string)=>String(form.get(key)||"").trim();
 const kind=str("kind");const title=str("title"),description=str("description"),url=publicHttps(str("url")),image=str("image_url"),image_url=image?publicHttps(image):null,price_label=str("price_label")||null,event_date=str("event_date")||null;
 if(!Object.hasOwn(CREATOR_KINDS,kind)||!title||title.length>180||description.length>4000||!url||(image&&!image_url)||(price_label&&price_label.length>80)||form.get("rights")!=="yes")throw new Error("Check the required fields and public HTTPS links.");
 if(kind!=="brand_asset"&&kind!=="podcast_feed"&&[url,image_url].some(value=>value&&[...new URL(value).searchParams.keys()].some(k=>/^(token|auth|authorization|signature|sig|key|expires|policy|x-amz-.*|x-goog-.*)$/i.test(k))))throw new Error("Use public links without private access tokens.");
 if(event_date&&(!/^\d{4}-\d{2}-\d{2}$/.test(event_date)||!Number.isFinite(Date.parse(event_date))||new Date(Date.parse(event_date)).toISOString().slice(0,10)!==event_date))throw new Error("Enter a valid date.");
 return {kind,title,description,url,image_url,price_label,event_date,rights_confirmed:true};
}
export async function recordCreatorEvent(slug:string,event_kind:"outbound"|"sitguru_visit",channel:"link"|"qr"|"social",item_id?:string){
 const {error}=await db.from("creator_network_events").insert({creator_slug:slug,event_kind,channel,item_id:item_id||null});
 if(error)console.warn("[creator network] event unavailable",error.code);
}
