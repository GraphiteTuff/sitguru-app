import { NextRequest,NextResponse } from "next/server";
import { dispatchPackReminderBatch } from "@/lib/pack-followups/notifications";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export const maxDuration=60;
export async function GET(request:NextRequest){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!==`Bearer ${secret}`)return NextResponse.json({error:"Unauthorized"},{status:401});
 try{return NextResponse.json({ok:true,...await dispatchPackReminderBatch()});}
 catch(e){console.error("[pack-followups] reminder cron failed",e);return NextResponse.json({ok:false,error:"Reminder job failed"},{status:500});}
}
