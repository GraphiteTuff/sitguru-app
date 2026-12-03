import { NextRequest,NextResponse } from "next/server";
import { importRecentPackMembers } from "@/lib/pack-followups/auto-import";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export const maxDuration=60;
export async function GET(request:NextRequest){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!==`Bearer ${secret}`)
   return NextResponse.json({error:"Unauthorized"},{status:401});
 try{
  return NextResponse.json({ok:true,...await importRecentPackMembers()},{headers:{"Cache-Control":"private, no-store"}});
 }catch(e){
  console.error("[pack-auto-import] Scheduled sync failed",e instanceof Error?e.message:"unknown");
  return NextResponse.json({ok:false,error:"Scheduled registration import failed"},{status:503});
 }
}
