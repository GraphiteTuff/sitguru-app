import type { HomepagePartnerSpotlight } from "./homepage-spotlight";

export const ANNABELS_TOUCH_LOGO = "/images/partners/annabels-touch-chiropractic.png";
export const ANNABELS_TOUCH_LOGO_ALT = "Annabel’s Touch Chiropractic logo";

export function getSpotlightHeadshot(item: HomepagePartnerSpotlight) {
  const hasHeadshot = item.image_url && item.image_url !== ANNABELS_TOUCH_LOGO;
  const alt = item.image_alt && !/^Annabel['’]s Touch Chiropractic logo$/i.test(item.image_alt)
    ? item.image_alt
    : "Dr. Gracyn Baldwin";

  return {
    src: hasHeadshot ? item.image_url : "/images/partners/IMG_2599.jpeg",
    alt,
  };
}
