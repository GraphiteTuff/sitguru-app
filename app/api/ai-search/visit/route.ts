import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { COOKIE, EVENTS, MAX_AGE, isProductionHost, publicLanding, sourceFor, validSession } from "@/lib/ai-search/model";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 if(!isProductionHost(req.nextUrl.hostname))return NextResponse.json({ok:false,reason:"non-production"});
 if(req.headers.get("origin")!==req.nextUrl.origin||req.headers.get("sec-fetch-site")==="cross-site")return NextResponse.json({error:"Origin not allowed"},{status:403});
 if(Number(req.headers.get("content-length")||0)>2048)return NextResponse.json({error:"Invalid request"},{status:400});
 if(validSession(req.cookies.get(COOKIE)?.value))return NextResponse.json({ok:true});
 const body=await req.json().catch(()=>null),path=publicLanding(body?.path);
 const signal=sourceFor(body?.host,body?.tag,body?.medium);
 if(!path||!signal)return NextResponse.json({ok:true,tracked:false});
 try{
  const session=randomUUID();
  const {error}=await supabaseAdmin.from("analytics_events").insert({event_name:EVENTS.visit,event_type:"acquisition",source:signal.platform,session_id:session,page_path:path,metadata:{evidence:signal.evidence}});
  if(error)throw Error("insert failed");
  const response=NextResponse.json({ok:true,tracked:true},{headers:{"Cache-Control":"no-store"}});
  response.cookies.set(COOKIE,session,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:MAX_AGE});
  return response;
 }catch{return NextResponse.json({error:"Attribution temporarily unavailable"},{status:503});}
}
