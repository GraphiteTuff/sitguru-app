import {publicCreator} from "@/lib/creators/server";
import {creatorQr,creatorGraphic,creatorGuide,creatorBundle} from "@/lib/creators/promo-kit";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const p=await publicCreator(slug);if(!p)return new Response("Not found",{status:404});
 const key=new URL(request.url).searchParams.get("asset")||"guide";
 try{
 let data:Buffer,mime:string,ext:string;
 if(key==="qr"){data=await creatorQr(p);mime="image/png";ext="png";}
 else if(key==="square"||key==="story"){data=await creatorGraphic(p,key);mime="image/png";ext="png";}
 else if(key==="bundle"){data=await creatorBundle(p);mime="application/zip";ext="zip";}
 else if(key==="guide"){data=Buffer.from(creatorGuide(p));mime="text/plain; charset=utf-8";ext="txt";}
 else return new Response("Not found",{status:404});
 return new Response(new Uint8Array(data),{headers:{"Content-Type":mime,"Content-Disposition":(key==="qr"?"inline":"attachment")+'; filename="sitguru-'+slug+'-'+key+'.'+ext+'"',"Cache-Control":"public, max-age=3600","X-Content-Type-Options":"nosniff"}});
 }catch(error){console.warn("[creator kit] render unavailable",error instanceof Error?error.message:"unknown");return new Response("Brand kit temporarily unavailable",{status:503});}
}
