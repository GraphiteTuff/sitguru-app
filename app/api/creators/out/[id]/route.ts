import {NextResponse} from "next/server";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {publicCreator,publicCreatorItems,recordCreatorEvent} from "@/lib/creators/server";
import {publicHttps} from "@/lib/creators/model";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return new NextResponse("Not found",{status:404});
 const {data,error}=await db.from("creator_network_items").select("creator_slug").eq("id",id).eq("status","published").maybeSingle();
 if(error||!data||!await publicCreator(data.creator_slug))return new NextResponse("Not found",{status:404});
 const item=(await publicCreatorItems(data.creator_slug)).find(x=>x.id===id);
 const url=publicHttps(item?.url);if(!url)return new NextResponse("Not found",{status:404});
 await recordCreatorEvent(data.creator_slug,"outbound","link",id);
 const res=NextResponse.redirect(url,302);res.headers.set("Cache-Control","no-store");res.headers.set("Referrer-Policy","no-referrer");return res;
}
