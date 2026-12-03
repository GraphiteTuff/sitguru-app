import { DR_BALDWIN_SLUG, getHomepagePartnerSpotlight } from "@/lib/partners/homepage-spotlight";
import { getSpotlightHeadshot } from "@/lib/partners/spotlight-images";
import { SOCIAL_SITE, type PublicSocialCard } from "./metadata";

export async function getSpotlightSocialCard(slug: string): Promise<PublicSocialCard | null> {
  if (slug !== DR_BALDWIN_SLUG) return null;
  const item = await getHomepagePartnerSpotlight();
  if (!item?.is_published) return null;
  const url = SOCIAL_SITE + "/partners/spotlight/" + encodeURIComponent(slug);
  const headshot = getSpotlightHeadshot(item);
  return {
    kind:"spotlight",slug,name:item.title.replace(/^Meet\s+/i,""),eyebrow:"SITGURU PARTNER SPOTLIGHT",
    location:item.subtitle || "SitGuru Partner",detail:"Pet wellness • Partner spotlight",
    title:item.title + " | SitGuru Partner Spotlight",description:item.description.slice(0,200),
    callToAction:"Scan to meet our Partner",footer:"Discover their story and services.",
    pageUrl:url,qrUrl:url,photos:[headshot.src],spotlightImagePath:item.image_path || undefined,
  };
}
