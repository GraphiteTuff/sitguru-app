import { GURU_MATCH_SERVICES, type GuruDirectoryEntry } from "./matching";
import { guruFirstName } from "./public-intro";

export const DEFAULT_OPENING = "Whether you're traveling, working long hours, or simply need an extra helping hand, connect with {name} for:";
export const DEFAULT_DISCOVERY = "Discover local independent pet care providers, compare their services, and check availability.";
export const SOCIAL_CAPTION_LIMIT = 2600;
export type SocialTemplate = { opening: string; discovery: string; hashtags: boolean };
export const DEFAULT_TEMPLATE: SocialTemplate = { opening: DEFAULT_OPENING, discovery: DEFAULT_DISCOVERY, hashtags: true };
export function captionFingerprint(g: GuruDirectoryEntry) {
  return JSON.stringify([g.name,g.city,g.state,g.promotionKind,[...g.serviceKeys].sort()]);
}
const tag = (value: string) => value.replace(/[^\p{L}\p{N}]/gu,"");
export function defaultSocialCaption(g: GuruDirectoryEntry, template: SocialTemplate = DEFAULT_TEMPLATE) {
  const name=guruFirstName(g.name), city=g.city, state=g.state;
  const personal=g.canFeatureGuru;
  const labels=personal ? g.serviceKeys.map(k=>GURU_MATCH_SERVICES.find(s=>s.key===k)?.label).filter(Boolean) as string[] : [];
  const intro=template.opening.replaceAll("{name}",name).replaceAll("{city}",city).replaceAll("{state}",state);
  const body = personal ? [
    `Meet Your Local ${city} Pet Care Guru – ${name}!`,
    `Looking for local pet care in ${city}, ${state}?`,
    labels.length ? intro+"\n\n"+labels.map(s=>"- "+s).join("\n") : `Discover ${name}'s profile and check their current services and availability.`,
    `Joining SitGuru as a Pet Parent is completely FREE! Explore ${name}’s profile and connect directly.`,
    "💚 Local Pet Care. Big Heart.",`👇 Meet ${name} today!`,
  ] : [
    `Looking for local pet care in ${city}, ${state}?`,
    template.discovery.replaceAll("{city}",city).replaceAll("{state}",state),
    "Joining SitGuru as a Pet Parent is completely FREE! Explore local care and confirm services and availability before booking.",
    "💚 Local Pet Care. Big Heart.","👇 Discover local pet care today!",
  ];
  if(template.hashtags)body.push([...new Set(["#SitGuru","#"+tag(city+state),"#"+state,...labels.map(s=>"#"+tag(s)),"#PetCare","#SupportLocal","#JoinThePack"])].join(" "));
  return body.join("\n\n");
}
export function completeSocialCaption(body: string, shareUrl: string) {
  return body.trim()+"\n\n"+shareUrl;
}
export function validateCaptionBody(value: unknown) {
  if(typeof value!=="string" || value.trim().length<20 || value.length>SOCIAL_CAPTION_LIMIT || /https?:\/\/|www\.|sitguru\.com\/s\//i.test(value))
    throw new Error("Enter a caption of 20–2,600 characters without URLs. The verified share link is appended automatically.");
  return value.trim();
}
export function facebookGroupPostUrl(input: unknown) {
  let url: URL;
  try { url=new URL(String(input)); } catch { throw new Error("Enter the Facebook group post permalink."); }
  if(url.protocol!=="https:" || url.username || url.password || !["facebook.com","www.facebook.com","m.facebook.com"].includes(url.hostname) || !/^\/groups\/[^/]+\/(posts|permalink)\/[^/]+\/?$/.test(url.pathname))
    throw new Error("Use a direct Facebook group post permalink (not a group homepage).");
  return "https://www.facebook.com"+url.pathname.replace(/\/$/,"");
}
