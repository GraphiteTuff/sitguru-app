import { resolveRequestUser } from "@/lib/supabase/request-auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { studioConfig,memberTokens,hasMemberConnection,getProfile,getVideos,creatorInfo,hasScope,DRAFTS,disconnect,transfer,memberOrigin } from "@/lib/social-studio/server";
import { MAX_VIDEO_BYTES,validDraft,type StudioData } from "@/lib/social-studio/model";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=90;
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request) {
  const auth=await resolveRequestUser(request); if(!auth||auth.user.is_anonymous) return json({error:"Sign in to continue."},401);
  const uid=auth.user.id,cfg=studioConfig();
  const data:StudioData={enabled:!!cfg,mode:cfg?.mode??null,connected:false,linked:false,scopes:[],profile:null,videos:[],creator:null,drafts:[]};
  try {
    const drafts=await supabaseAdmin.from(DRAFTS).select("id,caption,planned_for,created_at").eq("user_id",uid).order("created_at",{ascending:false}).limit(100);
    if(drafts.error) throw new Error("Planner is unavailable.");
    data.drafts=drafts.data;
    if(cfg) {
      data.linked=await hasMemberConnection(uid,cfg);
      if(data.linked) {
        try {
          const t=await memberTokens(uid,cfg);
          if(t) {
            data.connected=true; data.scopes=t.scope.split(",");
            const results=await Promise.allSettled([getProfile(t),hasScope(t,"video.list")?getVideos(t):Promise.resolve([]),cfg.direct&&hasScope(t,"video.publish")?creatorInfo(t):Promise.resolve(null)] as const);
            if(results[0].status==="fulfilled") data.profile=results[0].value;
            if(results[1].status==="fulfilled") data.videos=results[1].value;
            if(results[2].status==="fulfilled") data.creator=results[2].value;
            if(results.some(r=>r.status==="rejected")) data.warning="Some TikTok data could not be retrieved. Check permissions and refresh.";
          }
        } catch {
          data.warning="TikTok authorization expired or could not be refreshed. Reconnect or disconnect this account.";
        }
      }
    }
  } catch { data.warning="Some studio data is unavailable. Refresh or reconnect TikTok."; }
  return json(data);
}
export async function POST(request:Request) {
  const auth=await resolveRequestUser(request); if(!auth||auth.user.is_anonymous) return json({error:"Sign in to continue."},401);
  if(auth.authSource==="cookie" && !memberOrigin(request)) return json({error:"Trusted origin required."},403);
  const uid=auth.user.id;
  try {
    const length=Number(request.headers.get("content-length"));
    if(!Number.isFinite(length)||length<=0||length>MAX_VIDEO_BYTES+32768) return json({error:"Request too large or missing content length."},413);
    if(request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      const cfg=studioConfig(); if(!cfg) return json({error:"TikTok connection is unavailable."},503);
      const form=await request.formData(); const file=form.get("video");
      const t=await memberTokens(uid,cfg); if(!t||!(file instanceof File)) return json({error:"Connect TikTok and choose a video."},400);
      return json({message:await transfer(t,cfg,file,form)});
    }
    if(length>8192) return json({error:"Request too large."},413);
    const body=await request.json();
    if(body.action==="save") {
      const record=validDraft(body.caption,body.planned_for);
      const {count,error:countError}=await supabaseAdmin.from(DRAFTS).select("id",{count:"exact",head:true}).eq("user_id",uid);
      if(countError||count===null||count>=100) return json({error:"Planner unavailable or 100 saved ideas reached."},409);
      const {error}=await supabaseAdmin.from(DRAFTS).insert({user_id:uid,...record});
      if(error) throw new Error("Could not save idea.");
      return json({message:"Idea saved."});
    }
    if(body.action==="delete" && typeof body.id==="string" && /^[0-9a-f-]{36}$/i.test(body.id)) {
      const {error}=await supabaseAdmin.from(DRAFTS).delete().eq("user_id",uid).eq("id",body.id);
      if(error) throw new Error("Could not delete idea.");
      return json({message:"Idea removed."});
    }
    if(body.action==="disconnect") {
      const cfg=studioConfig(); if(!cfg) return json({error:"Revoke access directly from TikTok settings."},503);
      await disconnect(uid,cfg); return json({message:"TikTok disconnected."});
    }
    return json({error:"Unsupported action."},400);
  } catch {return json({error:"Could not complete the action. Check the file, permissions or connection and try again."},400);}
}
