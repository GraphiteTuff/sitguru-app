import { NextResponse,type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { studioConfig,validState,connect,STUDIO_COOKIE } from "@/lib/social-studio/server";
export const runtime="nodejs";
export async function GET(request:NextRequest) {
  const cfg=studioConfig();
  const finish=(status:string)=>{
    const url=new URL("/social-studio",cfg?.redirect||"https://www.sitguru.com"); url.searchParams.set("tiktok",status);
    const response=NextResponse.redirect(url);
    response.cookies.set(STUDIO_COOKIE,"",{httpOnly:true,secure:true,sameSite:"lax",maxAge:0,path:"/api/social-studio/tiktok"});
    response.headers.set("Cache-Control","no-store"); response.headers.set("Referrer-Policy","no-referrer");
    return response;
  };
  const {data:{user}}=await (await createClient()).auth.getUser();
  const code=request.nextUrl.searchParams.get("code")||"";
  if(!cfg||!user||user.is_anonymous||!validState(request.nextUrl.searchParams.get("state")||"",request.cookies.get(STUDIO_COOKIE)?.value||"",user.id,cfg)||code.length>4096||!code||request.nextUrl.searchParams.has("error")) return finish("not_connected");
  try {await connect(user.id,code,cfg);return finish("connected");} catch {return finish("not_connected");}
}
