import { NextRequest,NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { importRecentPackMembers } from "@/lib/pack-followups/auto-import";

export const dynamic="force-dynamic";
export const runtime="nodejs";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const respond=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
/** Staff-authenticated admin action, does not send messages to members. */
export async function POST(req:NextRequest){
 const origin=req.headers.get("origin");
 if(origin!==req.nextUrl.origin||req.headers.get("sec-fetch-site")==="cross-site")
   return respond({error:"Invalid origin."},403);
 const actor=await getAdminIdentity();
 if(!actor?.canAccessAdmin||!actor.isSuperUser)
   return respond({error:"Super Admin permission required."},403);
 try{
  const payload=await req.json().catch(()=>({}));
  if(payload&&typeof payload!=="object")return respond({error:"Invalid request."},400);
  const report=await importRecentPackMembers({dryRun:payload?.dryRun===true});
  return respond(report);
 }catch(e){
  console.error("[pack-auto-import] Admin sync failed",e instanceof Error?e.message:"unknown");
  return respond({error:"Could not sync new member follow-ups."},503);
 }
}
