import { getGuruPublicQrUrl } from "@/app/guru/[slug]/_profile-page";
import { safeSocialSlug } from "@/lib/social-cards/metadata";
import { renderGuruQrPng } from "@/lib/guru/profile-qr";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(request:Request){
  const slug=new URL(request.url).searchParams.get("slug")||"";
  if(!safeSocialSlug(slug))return new Response("Invalid profile",{status:400,headers:{"Cache-Control":"no-store"}});
  try{
    const url=await getGuruPublicQrUrl(slug);
    if(!url)return new Response("Profile not found",{status:404,headers:{"Cache-Control":"no-store"}});
    const png=await renderGuruQrPng(url);
    return new Response(new Uint8Array(png),{headers:{
      "Content-Type":"image/png",
      "Content-Disposition":'inline; filename="sitguru-profile-qr.png"',
      "Cache-Control":"public, max-age=60, must-revalidate",
      "X-Content-Type-Options":"nosniff",
    }});
  }catch{
    return new Response("QR code temporarily unavailable",{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
