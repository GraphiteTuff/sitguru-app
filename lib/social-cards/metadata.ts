import type { Metadata } from "next";
export const SOCIAL_SITE = "https://www.sitguru.com";
export type SocialCardKind = "guru" | "partner" | "spotlight" | "partner-referral" | "guru-match";
export type SocialCardFormat = "landscape" | "portrait";
export type PublicSocialCard = {
  kind: SocialCardKind; slug: string; name: string; eyebrow: string; location: string;
  detail: string; title: string; description: string; callToAction: string; footer: string;
  pageUrl: string; qrUrl: string; photos: string[]; spotlightImagePath?: string; services?: string[]; experienceYears?: number | null; isDemo?: boolean; community?: boolean;
};
/** Use the public-facing first name, never an internal or legal-name lookup. */
export function guruMeetCta(name:string){
  const first=name.trim().split(/\s+/)[0]?.replace(/[\u0000-\u001f\u007f]/g,"")||"Your Guru";
  return "Scan to Meet "+first+" Today!";
}
export function safeSocialSlug(slug: string) { return /^[A-Za-z0-9_-]{2,120}$/.test(slug); }
export function socialCardPath(kind: SocialCardKind, slug: string, format: SocialCardFormat = "landscape") {
  return safeSocialSlug(slug) ? "/api/social-card/" + kind + "/" + encodeURIComponent(slug) + "/" + format : "";
}
export function guruCardPathFromUrl(raw: string) {
  try {
    const url = new URL(raw);
    const match = /^\/guru\/([^/]+)\/?$/.exec(url.pathname);
    return url.origin === SOCIAL_SITE && match ? socialCardPath("guru",decodeURIComponent(match[1]),"portrait") : "";
  } catch { return ""; }
}
export function publicSocialMetadata(card: PublicSocialCard | null): Metadata {
  if (!card) return {};
  const imagePath = socialCardPath(card.kind,card.slug);
  if (!imagePath) return {};
  const url = SOCIAL_SITE + imagePath + "?v=friendly-20261203";
  const alt = card.name + " — full SitGuru promotional card with profile details and QR code";
  return {
    title:{absolute:card.title},description:card.description,alternates:{canonical:card.pageUrl},
    openGraph:{title:card.title,description:card.description,url:card.pageUrl,siteName:"SitGuru",type:"website",locale:"en_US",
      images:[{url,width:1200,height:630,type:"image/png",alt}]},
    twitter:{card:"summary_large_image",title:card.title,description:card.description,images:[{url,alt}]},
  };
}
