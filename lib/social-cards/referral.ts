import { partnerBrandPhotos } from "./partner-photos";
import { resolvePublicReferral } from "@/lib/referrals/public-referral";
import { SOCIAL_SITE, safeSocialSlug, type PublicSocialCard } from "./metadata";

export async function getPartnerReferralSocialCard(slug: string): Promise<PublicSocialCard | null> {
  if (!safeSocialSlug(slug)) return null;
  const referral = await resolvePublicReferral(slug);
  if (!referral?.partnerId || referral.partnerStatus !== "active") return null;
  const url = SOCIAL_SITE + "/r/" + encodeURIComponent(referral.code);
  return {
    kind:"partner-referral",slug:referral.code,name:referral.displayName,
    eyebrow:"MEET YOUR SITGURU PARTNER",location:referral.region,detail:"SitGuru Partner Network",
    title:"Meet " + referral.displayName + " on SitGuru",description:"Discover local pet care through " + referral.displayName + ".",
    callToAction:"Scan to connect with this Partner",footer:"Explore SitGuru through this Partner invitation.",
    pageUrl:url,qrUrl:url+"?via=qr",photos:partnerBrandPhotos(referral.displayName),
  };
}
