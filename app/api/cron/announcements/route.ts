import { NextRequest,NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){const secret=process.env.CRON_SECRET;if(!secret||request.headers.get("authorization")!==`Bearer ${secret}`)return NextResponse.json({error:"Unauthorized"},{status:401});const {data,error}=await supabaseAdmin.rpc("dispatch_site_announcements",{p_limit:250});if(error){console.error("[announcements] dispatch failed",error.code);return NextResponse.json({error:"Dispatch failed"},{status:500});}return NextResponse.json({delivered:data});}
