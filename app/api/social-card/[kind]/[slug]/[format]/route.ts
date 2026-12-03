import { getGuruSocialCardData } from "@/app/guru/[slug]/_profile-page";
import { getPartnerSocialCardData } from "@/app/p/[slug]/_profile-page";
import { getSpotlightSocialCard } from "@/lib/social-cards/spotlight";
import { getPartnerReferralSocialCard } from "@/lib/social-cards/referral";
import { getGuruMatchSocialCard } from "@/lib/social-cards/guru-match";
import { publicCardPhoto } from "@/lib/social-cards/assets";
import { renderPublicSocialCard } from "@/lib/social-cards/card-image";
import { safeSocialSlug, type PublicSocialCard } from "@/lib/social-cards/metadata";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, {params}: {params: Promise<{kind:string;slug:string;format:string}>}) {
  const {kind,slug,format} = await params;
  if (!safeSocialSlug(slug) || (format !== "portrait" && format !== "landscape")) {
    return new Response("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
  }
  try {
    let card: PublicSocialCard | null = null;
    switch (kind) {
      case "guru": card = await getGuruSocialCardData(slug); break;
      case "partner": card = await getPartnerSocialCardData(slug); break;
      case "spotlight": card = await getSpotlightSocialCard(slug); break;
      case "partner-referral": card = await getPartnerReferralSocialCard(slug); break;
      case "guru-match": card = await getGuruMatchSocialCard(slug); break;
    }
    if (!card) return new Response("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
    const png = await renderPublicSocialCard(card,format,await publicCardPhoto(card));
    return new Response(new Uint8Array(png),{headers:{
      "Content-Type":"image/png","Content-Length":String(png.byteLength),
      "Content-Disposition":'inline; filename="sitguru-social-card.png"',
      "Cache-Control":"public, max-age=60, must-revalidate","X-Content-Type-Options":"nosniff",
    }});
  } catch (error) {
    console.error("[public-social-card] render failed", error instanceof Error ? error.name : "unknown");
    return new Response("Social card temporarily unavailable",{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
