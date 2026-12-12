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

type ReferralQuery = Record<string, string | string[] | undefined>;

// Preserve link-origin metadata through the public Guru landing page, without
// allowing incoming query parameters to override signup role or destination.
export function buildGuruApplyLink(refCode?: string | null, tracking: ReferralQuery = {}): string {
  const params = new URLSearchParams({ role: "guru", next: "/guru/dashboard" });
  const cleaned = typeof refCode === "string" ? refCode.trim() : "";
  if (cleaned) {
    params.set("ref", cleaned);
    params.set("type", "guru");
    for (const key of [
      "source", "referral_source", "medium", "campaign", "referral_campaign",
      "platform", "utm_source", "utm_medium", "utm_campaign", "utm_content",
    ]) {
      const raw = tracking[key];
      const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
      if (value) params.set(key, value.slice(0, 256));
    }
  }
  return `/signup?${params.toString()}`;
}
