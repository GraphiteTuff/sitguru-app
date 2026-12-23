/** Member-owned TikTok integration. Never reuse official-account rows or expose tokens. */
import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { uploadApprovedVideoToTikTokDraft, tiktokDraftUploadDestination } from "@/lib/tiktok/content-posting";
import { BASE_SCOPES, scopesFor, MAX_VIDEO_BYTES, canDirectPost, mp4Duration, type Creator, type Mode, type Profile, type Video } from "./model";

const PROVIDER = "https://open.tiktokapis.com";
const TABLE = "member_social_studio_connections";
export const DRAFTS = "member_social_studio_drafts";
export const STUDIO_COOKIE = "sitguru_member_studio_state";
type Config = { mode: Mode; key: Buffer; clientKey: string; clientSecret: string; redirect: string; direct: boolean };
type Tokens = { access_token: string; refresh_token: string; open_id: string; scope: string; expires_at: number; refresh_expires_at: number };
export function studioConfig(): Config | null {
  if (process.env.SOCIAL_STUDIO_TIKTOK_ENABLED !== "true") return null;
  const mode = process.env.SOCIAL_STUDIO_TIKTOK_MODE;
  const staging = process.env.SITGURU_ISOLATED_STAGING === "true";
  if ((mode !== "sandbox" && mode !== "production") || (staging !== (mode === "sandbox"))) return null;
  if (mode === "production" && process.env.SOCIAL_STUDIO_TIKTOK_APPROVED !== "true") return null;
  const clientKey = process.env.SOCIAL_STUDIO_TIKTOK_CLIENT_KEY;
  const clientSecret = process.env.SOCIAL_STUDIO_TIKTOK_CLIENT_SECRET;
  const key = Buffer.from(process.env.SOCIAL_STUDIO_TIKTOK_ENCRYPTION_KEY || "", "base64");
  if (!clientKey || !clientSecret || key.length !== 32) return null;
  const origin = staging ? "https://sitguru-tiktok-staging-jason-graffs-projects.vercel.app" : "https://www.sitguru.com";
  return { mode, key, clientKey, clientSecret, redirect: origin + "/api/social-studio/tiktok/callback", direct: process.env.SOCIAL_STUDIO_TIKTOK_DIRECT_ENABLED === "true" && (mode === "sandbox" || process.env.SOCIAL_STUDIO_TIKTOK_DIRECT_AUDITED === "true") };
}
export function memberOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !!origin && origin === new URL(request.url).origin;
}
export function encrypt(value: unknown, key: Buffer, aad: string) {
  const iv = randomBytes(12); const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad));
  const body = Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()]);
  return [iv,cipher.getAuthTag(),body].map(b=>b.toString("base64url")).join(".");
}
export function decrypt<T>(value: string, key: Buffer, aad: string): T {
  const [iv, tag, body, ...rest] = value.split(".");
  if (!iv || !tag || !body || rest.length) throw new Error("Invalid credential");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv,"base64url"));
  decipher.setAAD(Buffer.from(aad)); decipher.setAuthTag(Buffer.from(tag,"base64url"));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(body,"base64url")),decipher.final()]).toString("utf8")) as T;
}
const aad = (uid: string, config: Config) => "social-studio:"+uid+":"+config.mode;
export function makeState(uid: string, cfg: Config) {
  const state = randomBytes(32).toString("base64url");
  return {state, cookie: encrypt({state, expiry: Date.now()+600_000},cfg.key,aad(uid,cfg)+":oauth")};
}
export function validState(state: string, cookie: string, uid: string, cfg: Config) {
  try {
    const stored = decrypt<{state:string;expiry:number}>(cookie,cfg.key,aad(uid,cfg)+":oauth");
    return stored.expiry > Date.now() && state.length === stored.state.length && state.length === 43 && timingSafeEqual(Buffer.from(state),Buffer.from(stored.state));
  } catch { return false; }
}
export function authUrl(state: string, cfg: Config) {
  const url = new URL("https://www.tiktok.com/v2/auth/authorize/");
  url.search = new URLSearchParams({client_key:cfg.clientKey,response_type:"code",scope:scopesFor(cfg.direct).join(","),redirect_uri:cfg.redirect,state}).toString();
  return url.toString();
}
async function tokenRequest(cfg: Config, data: Record<string,string>): Promise<Tokens> {
  const response = await fetch(PROVIDER+"/v2/oauth/token/", {method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_key:cfg.clientKey,client_secret:cfg.clientSecret,...data}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
  if (!response.ok) throw new Error("TikTok authorization failed.");
  const t = await response.json();
  if (typeof t.access_token !== "string" || typeof t.refresh_token !== "string" || typeof t.open_id !== "string" || typeof t.scope !== "string" || !Number.isFinite(t.expires_in) || t.expires_in<=0 || !Number.isFinite(t.refresh_expires_in) || t.refresh_expires_in<=0 || !t.scope.split(",").includes(BASE_SCOPES[0])) throw new Error("TikTok did not return a valid authorization.");
  return {access_token:t.access_token,refresh_token:t.refresh_token,open_id:t.open_id,scope:t.scope,expires_at:Date.now()+t.expires_in*1000,refresh_expires_at:Date.now()+t.refresh_expires_in*1000};
}
export async function connect(uid:string, code:string, cfg:Config) {
  const t = await tokenRequest(cfg,{grant_type:"authorization_code",code,redirect_uri:cfg.redirect});
  const {error} = await supabaseAdmin.from(TABLE).upsert({user_id:uid,mode:cfg.mode,encrypted_token:encrypt(t,cfg.key,aad(uid,cfg)),updated_at:new Date().toISOString()},{onConflict:"user_id,mode"});
  if (error) throw new Error("Could not save connection.");
}
export async function hasMemberConnection(uid:string,cfg:Config):Promise<boolean> {
  const {data,error} = await supabaseAdmin.from(TABLE).select("user_id").eq("user_id",uid).eq("mode",cfg.mode).maybeSingle();
  if(error) throw new Error("Could not read connection.");
  return !!data;
}
async function storedTokens(uid:string,cfg:Config):Promise<Tokens|null> {
  const {data,error} = await supabaseAdmin.from(TABLE).select("encrypted_token").eq("user_id",uid).eq("mode",cfg.mode).maybeSingle();
  if(error) throw new Error("Could not read connection.");
  if(!data) return null;
  try { return decrypt<Tokens>(data.encrypted_token,cfg.key,aad(uid,cfg)); }
  catch { return null; }
}
export async function memberTokens(uid:string,cfg:Config):Promise<Tokens|null> {
  const {data,error} = await supabaseAdmin.from(TABLE).select("encrypted_token").eq("user_id",uid).eq("mode",cfg.mode).maybeSingle();
  if(error) throw new Error("Could not read connection.");
  if(!data) return null;
  const t = decrypt<Tokens>(data.encrypted_token,cfg.key,aad(uid,cfg));
  if(t.expires_at>Date.now()+60_000) return t;
  if(t.refresh_expires_at<=Date.now()) throw new Error("TikTok authorization expired. Reconnect your account.");
  const next = await tokenRequest(cfg,{grant_type:"refresh_token",refresh_token:t.refresh_token});
  if(next.open_id!==t.open_id) throw new Error("Account identity changed; reconnect.");
  const updated = await supabaseAdmin.from(TABLE).update({encrypted_token:encrypt(next,cfg.key,aad(uid,cfg)),updated_at:new Date().toISOString()}).eq("user_id",uid).eq("mode",cfg.mode).eq("encrypted_token",data.encrypted_token).select("user_id").maybeSingle();
  if(updated.error || !updated.data) throw new Error("Connection changed. Refresh the page.");
  return next;
}
export async function disconnect(uid:string,cfg:Config) {
  // Local removal must succeed even when refresh or revoke fails, so expired
  // credentials can be deleted without forcing the member to reauthorize.
  let accessToken: string | undefined;
  try { accessToken = (await storedTokens(uid,cfg))?.access_token; } catch { accessToken = undefined; }
  if (accessToken) {
    try {
      await fetch(PROVIDER+"/v2/oauth/revoke/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_key:cfg.clientKey,client_secret:cfg.clientSecret,token:accessToken}),signal:AbortSignal.timeout(12000),redirect:"error"});
    } catch { /* Keep going so the stored row is still deleted. */ }
  }
  const {error}=await supabaseAdmin.from(TABLE).delete().eq("user_id",uid).eq("mode",cfg.mode);
  if(error) throw new Error("Could not remove connection.");
}
export async function tiktokRequest<T>(t:Tokens,path:string,body?:unknown):Promise<T> {
  const res=await fetch(PROVIDER+path,{method:body===undefined?"GET":"POST",headers:{Authorization:"Bearer "+t.access_token,"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!res.ok) throw new Error("TikTok could not complete this request.");
  const result=await res.json();
  if(result.error?.code!=="ok" || !result.data) throw new Error("TikTok did not authorize this request.");
  return result.data as T;
}
export function hasScope(t:Tokens,scope:string) { return t.scope.split(",").includes(scope); }
export async function getProfile(t:Tokens) {
  const stats=hasScope(t,"user.info.stats")?",follower_count,following_count,likes_count,video_count":"";
  const result=await tiktokRequest<{user:Profile&{open_id:string}}>(t,"/v2/user/info/?fields=open_id,display_name"+stats);
  if(result.user?.open_id!==t.open_id) throw new Error("Account identity could not be verified.");
  const {display_name,follower_count,following_count,likes_count,video_count}=result.user;
  return {display_name,follower_count,following_count,likes_count,video_count};
}
export async function getVideos(t:Tokens) {
  const data=await tiktokRequest<{videos?:Video[]}>(t,"/v2/video/list/?fields=id,title,view_count,like_count,comment_count,share_count",{max_count:20});
  return (data.videos||[]).map(v=>({id:v.id,title:v.title,view_count:v.view_count,like_count:v.like_count,comment_count:v.comment_count,share_count:v.share_count}));
}
export async function creatorInfo(t:Tokens) {
  const c = await tiktokRequest<Creator>(t,"/v2/post/publish/creator_info/query/",{});
  return {creator_nickname:c.creator_nickname,privacy_level_options:c.privacy_level_options,comment_disabled:c.comment_disabled,duet_disabled:c.duet_disabled,stitch_disabled:c.stitch_disabled,max_video_post_duration_sec:c.max_video_post_duration_sec};
}
export async function transfer(t:Tokens,cfg:Config,file:File,form:FormData) {
  if(file.type!=="video/mp4" || file.size<12 || file.size>MAX_VIDEO_BYTES) throw new Error("Choose a supported MP4 up to 3.5 MB.");
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(String.fromCharCode(...bytes.subarray(4,8))!=="ftyp") throw new Error("The selected file is not an MP4.");
  if(form.get("consent")!=="yes") throw new Error("Confirm content rights and TikTok transfer.");
  if(form.get("kind")==="draft") {
    if(!hasScope(t,"video.upload")) throw new Error("Reconnect with video upload permission.");
    await uploadApprovedVideoToTikTokDraft({accessToken:t.access_token,bytes,mime:file.type});
    return "Video bytes accepted. Open your TikTok inbox to finish editing and posting.";
  }
  if(form.get("kind")!=="direct" || !cfg.direct || !hasScope(t,"video.publish")) throw new Error("Direct posting is not enabled.");
  const c=await creatorInfo(t);
  const privacy=String(form.get("privacy")||""); const title=String(form.get("caption")||"");
  const disclose=form.get("disclose")==="yes";
  const ownBusiness=disclose && form.get("ownBusiness")==="yes", branded=disclose && form.get("branded")==="yes";
  if(title.length>2200 || !canDirectPost(cfg.mode,c,privacy,true,mp4Duration(bytes),branded,ownBusiness,disclose) || form.get("creator")!==c.creator_nickname) throw new Error("Review current creator information, posting permissions, commercial disclosure and video duration.");
  const data=await tiktokRequest<{publish_id:string;upload_url:string}>(t,"/v2/post/publish/video/init/",{post_info:{title,privacy_level:privacy,disable_comment:c.comment_disabled||form.get("comments")!=="yes",disable_duet:c.duet_disabled||form.get("duet")!=="yes",disable_stitch:c.stitch_disabled||form.get("stitch")!=="yes",brand_content_toggle:branded,brand_organic_toggle:ownBusiness},source_info:{source:"FILE_UPLOAD",video_size:bytes.length,chunk_size:bytes.length,total_chunk_count:1}});
  const result=await fetch(tiktokDraftUploadDestination(data.upload_url),{method:"PUT",body:bytes.buffer,headers:{"Content-Type":file.type,"Content-Length":String(bytes.length),"Content-Range":`bytes 0-${bytes.length-1}/${bytes.length}`},redirect:"error",signal:AbortSignal.timeout(60000)});
  if(![200,201].includes(result.status)) throw new Error("TikTok did not accept the video bytes.");
  return "TikTok accepted your upload for processing. Check your account for the final posting result.";
}
