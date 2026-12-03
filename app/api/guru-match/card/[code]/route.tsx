import { getGuruMatchSocialCard } from "@/lib/social-cards/guru-match";
import { publicCardPhoto } from "@/lib/social-cards/assets";
import { renderPublicSocialCard } from "@/lib/social-cards/card-image";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{code:string}>}){
  const {code}=await params;
  try{
    const card=await getGuruMatchSocialCard(code);
    if(!card)return new Response("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
    const png=await renderPublicSocialCard(card,"portrait",await publicCardPhoto(card));
    return new Response(new Uint8Array(png),{headers:{"Content-Type":"image/png","Content-Length":String(png.byteLength),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Disposition":'inline; filename="sitguru-guru-social-portrait.png"'}});
  }catch(error){
    console.error("[guru-match-card]",error instanceof Error?error.name:"unknown");
    return new Response("Card image temporarily unavailable",{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
