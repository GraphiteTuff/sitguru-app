import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { studioConfig,memberOrigin,makeState,authUrl,STUDIO_COOKIE } from "@/lib/social-studio/server";
export const runtime="nodejs";
export async function POST(request:Request) {
  const cfg=studioConfig(); if(!cfg||!memberOrigin(request)||new URL(request.url).origin!==new URL(cfg.redirect).origin) return Response.json({error:"TikTok connection unavailable."},{status:403});
  const {data:{user}}=await (await createClient()).auth.getUser();
  if(!user||user.is_anonymous) return Response.json({error:"Sign in first."},{status:401});
  const {state,cookie}=makeState(user.id,cfg);
  const result=NextResponse.redirect(authUrl(state,cfg),303);
  result.cookies.set(STUDIO_COOKIE,cookie,{httpOnly:true,secure:true,sameSite:"lax",maxAge:600,path:"/api/social-studio/tiktok"});
  result.headers.set("Cache-Control","no-store"); result.headers.set("Referrer-Policy","no-referrer");
  return result;
}
