import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";

export const applicationAcknowledgmentVersion = "application-2026-11-28-v1";
export const applicationAcknowledgment = "I confirm that the information in this application is accurate. If approved, I will follow SitGuru’s promotion and disclosure requirements and accept a separate affiliate agreement before participating.";

export async function getAffiliatePublisherControls() {
  const defaults = {
    internal_visibility: false,
    public_visibility: false,
    public_enrollment: false,
    referral_tracking: false,
    commission_accrual: false,
    payout_processing: false,
    automatic_payouts: false,
    revision: 0,
  };

  try {
    const { data, error } = await supabaseAdmin
      .from("affiliate_publisher_controls")
      .select("internal_visibility,public_visibility,public_enrollment,referral_tracking,commission_accrual,payout_processing,automatic_payouts,revision")
      .eq("singleton", true)
      .maybeSingle();
    if (!error && data) return data as typeof defaults;
    if (error && error.code !== "PGRST205") console.error("[affiliate controls]", error.code);
  } catch {
    console.error("[affiliate controls] database unavailable");
  }

  return defaults;
}

export const intakeStatuses = {
  prospect: "Prospect",
  received: "Application received",
  review: "Under review",
  information_requested: "Additional information requested",
  approved: "Approved",
  onboarding: "Onboarding",
  active: "Active",
  paused: "Paused",
  rejected: "Rejected",
  suspended: "Suspended",
  archived: "Archived",
} as const;

export const researchFields = [
  ["credibility", "Website credibility"],
  ["ownership", "Ownership"],
  ["traffic", "Website traffic"],
  ["demographics", "Audience demographics"],
  ["geography", "Geographic reach"],
  ["search_visibility", "Search visibility"],
  ["partnerships", "Existing partnerships"],
  ["competitors", "Competitor relationships"],
  ["article_placement", "Article placement opportunities"],
  ["backlinks", "Backlink opportunities"],
  ["commission_proposal", "Expected commission structure"],
  ["reputation", "Reputational risks"],
  ["market_alignment", "Market alignment"],
  ["recommendation", "Pilot recommendation"],
] as const;

export function readAgreementAcceptance(embedded: unknown) {
  const row: unknown = Array.isArray(embedded) ? embedded[0] : embedded;
  if (!row || typeof row !== "object" || !("accepted_at" in row)) return null;
  return typeof row.accepted_at === "string" ? row.accepted_at : null;
}
