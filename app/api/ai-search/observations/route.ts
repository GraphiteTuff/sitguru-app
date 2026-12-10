import { NextRequest,NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { canUseGrowthPortal } from "@/lib/admin/growth/access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { COMPETITORS,EVENTS,isPlatform,isProductionHost } from "@/lib/ai-search/model";
import { LOCAL_LOCATIONS,LOCAL_SERVICES } from "@/lib/seo/local-care";
export const dynamic="force-dynamic";
export async function POST(req:NextRequest){
 if(req.headers.get("origin")!==req.nextUrl.origin||req.headers.get("sec-fetch-site")==="cross-site")return NextResponse.json({error:"Origin not allowed"},{status:403});
 const actor=await getAdminIdentity();
 if(!actor||!canUseGrowthPortal(actor))return NextResponse.json({error:"Growth portal access required"},{status:403});
 if(!isProductionHost(req.nextUrl.hostname))return NextResponse.json({error:"Search observations can only be saved on the production site."},{status:403});
 const b=await req.json().catch(()=>null);
 if(!isPlatform(b?.platform)||!LOCAL_LOCATIONS.some(l=>l.slug===b?.location)||!LOCAL_SERVICES.some(s=>s.path===b?.service)||typeof b?.sitguru!=="boolean"||!Array.isArray(b?.competitors))return NextResponse.json({error:"Complete all search check fields."},{status:400});
 const competitors=COMPETITORS.filter(c=>b.competitors.includes(c));
 try{
  const {error}=await supabaseAdmin.from("analytics_events").insert({event_name:EVENTS.observation,event_type:"manual_search_check",source:b.platform,user_id:actor.id,metadata:{location:b.location,service:b.service,sitguru:b.sitguru,competitors,evidence:"staff_observed"}});
  if(error)throw Error("write failed");
  return NextResponse.json({ok:true},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return NextResponse.json({error:"Could not save search check."},{status:503});}
}
