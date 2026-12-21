export const INTERN_REFERRAL_ROLES = [
  "pet_parent",
  "guru",
  "ambassador",
  "creator",
  "partner",
] as const;

export type InternReferralRole = (typeof INTERN_REFERRAL_ROLES)[number];

export type InternReferralSignupRole = InternReferralRole | "both";

export type InternReferralSignupStatus = "pending_review" | "verified" | "declined";

export type InternReferralSignupSource =
  | "signup"
  | "ambassador_apply"
  | "creator_apply"
  | "partner_apply";

export type InternReferralSignup = {
  id: string;
  internId: string;
  referralCode: string;
  referredUserId: string | null;
  referredEmail: string | null;
  referredName: string | null;
  referredRole: InternReferralSignupRole;
  source: InternReferralSignupSource;
  status: InternReferralSignupStatus;
  createdAt: string;
};

export type InternReferralCounts = Record<InternReferralRole, number>;

export type InternReferralSnapshot = {
  internId: string;
  internName: string;
  code: string;
  invitationPath: string;
  invitationUrl: string;
  counts: InternReferralCounts;
  pendingCredit: number;
  verifiedCredit: number;
  totalCredit: number;
  recent: InternReferralSignup[];
  unavailable?: boolean;
};

export const INTERN_REFERRAL_ROLE_LABELS: Record<InternReferralRole, string> = {
  pet_parent: "Pet Parents",
  guru: "Gurus",
  ambassador: "Ambassadors",
  creator: "Creators",
  partner: "Partners",
};

export const INTERN_REFERRAL_PUBLIC_ORIGIN = "https://www.sitguru.com";

export function emptyInternReferralCounts(): InternReferralCounts {
  return {
    pet_parent: 0,
    guru: 0,
    ambassador: 0,
    creator: 0,
    partner: 0,
  };
}

export function internReferralRoleFromIntent(intent: string | null | undefined): InternReferralSignupRole {
  const value = String(intent || "").trim().toLowerCase();
  if (value === "guru") return "guru";
  if (value === "ambassador") return "ambassador";
  if (value === "creator") return "creator";
  if (value === "partner") return "partner";
  if (value === "both") return "both";
  return "pet_parent";
}

export function internReferralRoleLabel(role: InternReferralSignupRole) {
  if (role === "both") return "Pet Parent and Guru";
  return INTERN_REFERRAL_ROLE_LABELS[role];
}

export function internReferralInvitationPath(code: string) {
  return `/r/${encodeURIComponent(code)}`;
}

export function internReferralInvitationUrl(code: string, origin = INTERN_REFERRAL_PUBLIC_ORIGIN) {
  return `${origin.replace(/\/$/, "")}${internReferralInvitationPath(code)}?utm_source=sitguru_intern&utm_campaign=intern_referral`;
}

export function internReferralQrUrl(code: string, origin = INTERN_REFERRAL_PUBLIC_ORIGIN) {
  return `${internReferralInvitationUrl(code, origin)}&via=qr`;
}

export function internReferralJoinLinks(code: string) {
  const encoded = encodeURIComponent(code);
  const tracking = `ref=${encoded}&utm_source=sitguru_intern&utm_campaign=intern_referral`;
  return {
    petParent: `/signup?role=pet_parent&type=pet_parent&${tracking}&program=intern&next=${encodeURIComponent("/customer/dashboard")}`,
    guru: `/signup?role=guru&type=guru&${tracking}&program=intern&next=${encodeURIComponent("/guru/dashboard")}`,
    ambassador: `/programs/ambassadors/apply?${tracking}`,
    creator: `/reads/partner?${tracking}#application`,
    partner: `/partners/apply?${tracking}`,
  };
}

export function summarizeInternReferralSignups(signups: readonly InternReferralSignup[]) {
  const counts = emptyInternReferralCounts();
  let pendingCredit = 0;
  let verifiedCredit = 0;

  for (const signup of signups) {
    if (signup.status === "declined") continue;
    if (signup.referredRole === "both") {
      counts.pet_parent += 1;
      counts.guru += 1;
    } else {
      counts[signup.referredRole] += 1;
    }
    if (signup.status === "verified") verifiedCredit += 1;
    else pendingCredit += 1;
  }

  return {
    counts,
    pendingCredit,
    verifiedCredit,
    totalCredit: pendingCredit + verifiedCredit,
  };
}

export function internReferralCreditCopy() {
  return "Each recorded signup is intern growth credit for community growth. SitGuru verifies the person before that credit is earned. QR scans and link clicks are visits, not signups.";
}

export function fixtureInternReferralSnapshot(input?: {
  internId?: string;
  internName?: string;
}): InternReferralSnapshot {
  const internId = input?.internId || "doc-intern-taylor-morgan";
  const internName = input?.internName || "Taylor Morgan";
  const code = "TAYL-042";
  const recent: InternReferralSignup[] = [
    {
      id: "fixture-signup-1",
      internId,
      referralCode: code,
      referredUserId: null,
      referredEmail: "alex.parent@example.test",
      referredName: "Alex Parent",
      referredRole: "pet_parent",
      source: "signup",
      status: "verified",
      createdAt: "2026-12-18T15:00:00.000Z",
    },
    {
      id: "fixture-signup-2",
      internId,
      referralCode: code,
      referredUserId: null,
      referredEmail: "jordan.guru@example.test",
      referredName: "Jordan Guru",
      referredRole: "guru",
      source: "signup",
      status: "pending_review",
      createdAt: "2026-12-19T16:30:00.000Z",
    },
    {
      id: "fixture-signup-3",
      internId,
      referralCode: code,
      referredUserId: null,
      referredEmail: "sam.ambassador@example.test",
      referredName: "Sam Ambassador",
      referredRole: "ambassador",
      source: "ambassador_apply",
      status: "pending_review",
      createdAt: "2026-12-20T14:10:00.000Z",
    },
    {
      id: "fixture-signup-4",
      internId,
      referralCode: code,
      referredUserId: null,
      referredEmail: "riley.creator@example.test",
      referredName: "Riley Creator",
      referredRole: "creator",
      source: "creator_apply",
      status: "pending_review",
      createdAt: "2026-12-20T18:45:00.000Z",
    },
    {
      id: "fixture-signup-5",
      internId,
      referralCode: code,
      referredUserId: null,
      referredEmail: "casey.partner@example.test",
      referredName: "Casey Partner",
      referredRole: "partner",
      source: "partner_apply",
      status: "verified",
      createdAt: "2026-12-21T11:05:00.000Z",
    },
  ];
  const summary = summarizeInternReferralSignups(recent);
  return {
    internId,
    internName,
    code,
    invitationPath: internReferralInvitationPath(code),
    invitationUrl: internReferralInvitationUrl(code),
    ...summary,
    recent,
  };
}
