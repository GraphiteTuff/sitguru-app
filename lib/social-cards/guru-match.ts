import { getGuruSocialCardData } from "@/app/guru/[slug]/_profile-page";
import { findApprovedShare, guruMatchQrUrl, isCode } from "@/lib/guru-match/service";
import { GURU_MATCH_SERVICES } from "@/lib/guru-match/matching";
import { SOCIAL_SITE, guruMeetCta, type PublicSocialCard } from "./metadata";

export async function getGuruMatchSocialCard(code: string): Promise<PublicSocialCard | null> {
  if (!isCode(code)) return null;
  const share = await findApprovedShare(code);
  if (!share) return null;
  const community = share.promotionType === "community";
  const profileOnly=share.profileOnly;
  const location = [share.city,share.state].filter(Boolean).join(", ");
  const detail = community ? "Explore local care" : profileOnly?"View profile":GURU_MATCH_SERVICES.find(s=>s.key===share.service_key)?.label || "Explore Guru services";
  const profile = community ? null : await getGuruSocialCardData(share.guru.slug);
  if (!community && !profile) return null;
  const name=community?"SitGuru Pet Care":profileOnly?(profile?.name||share.guru.name):share.guru.name;
  const url = SOCIAL_SITE + "/s/g/" + encodeURIComponent(code);
  return {
    kind:"guru-match",slug:code,name,location,detail,community,profileOnly,services:profileOnly?[]:profile?.services,experienceYears:share.guru.experienceYears,
    eyebrow:community?"DISCOVER LOCAL PET CARE":"MEET YOUR LOCAL GURU",
    title:community?"Explore local pet care on SitGuru":"Meet "+name+" on SitGuru",
    description:community?"Explore pet care options in "+location+".":profileOnly?"Meet "+name+" on SitGuru. Profile introduction, not a booking offer.":"See "+name+"'s SitGuru profile and care options.",
    callToAction:community?"Scan to Explore Local Pet Care!":guruMeetCta(name),
    footer:community?"Compare local care providers.":profileOnly?"View profile · no booking offer.":"See profile and booking options.",
    pageUrl:url,qrUrl:guruMatchQrUrl(code),photos:community?[]:profileOnly?(profile?.photos||share.guru.photoUrls):share.guru.photoUrls,
  };
}
