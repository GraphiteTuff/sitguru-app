export type MemberReferralProgram = "pet_parent" | "guru" | "ambassador";

type ProgramTracking = {
  source?: string | null;
  campaign?: string | null;
  utmSource?: string | null;
  utmCampaign?: string | null;
};

// These are link-origin markers, not the destination signup role. A caller
// must separately verify the code owner's corresponding member workspace.
const markers: Readonly<Record<string, MemberReferralProgram>> = Object.freeze({
  pawperks: "pet_parent",
  petperks: "pet_parent",
  pet_parent_referral: "pet_parent",
  customer_referral: "pet_parent",
  guru_referral: "guru",
  guru_referrals: "guru",
  ambassador_short_link: "ambassador",
  sitguru_ambassador: "ambassador",
  ambassador_referral: "ambassador",
  ambassador_pet_parent_referral: "ambassador",
  ambassador_guru_referral: "ambassador",
});

export function selectMemberReferralProgram(tracking: ProgramTracking): MemberReferralProgram | null {
  for (const hint of [tracking.source, tracking.campaign, tracking.utmSource, tracking.utmCampaign]) {
    const normalized = hint?.trim().toLowerCase().replace(/[\s-]+/g, "_") || "";
    if (Object.prototype.hasOwnProperty.call(markers, normalized)) return markers[normalized];
  }
  return null;
}
