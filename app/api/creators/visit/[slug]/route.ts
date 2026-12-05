import {NextResponse} from "next/server";
import {publicCreator,recordCreatorEvent} from "@/lib/creators/server";
import {SITE} from "@/lib/creators/model";
export const dynamic="force-dynamic";
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;if(!await publicCreator(slug))return new NextResponse("Not found",{status:404});
 const source=new URL(request.url).searchParams.get("via");const via=source==="qr"||source==="social"?source:"link";
 await recordCreatorEvent(slug,"sitguru_visit",via);
 const url=new URL("/",SITE);url.searchParams.set("utm_source",slug);url.searchParams.set("utm_medium",via);url.searchParams.set("utm_campaign","creator-network");
 const res=NextResponse.redirect(url,302);res.headers.set("Cache-Control","no-store");return res;
}
