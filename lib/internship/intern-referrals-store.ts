import "server-only";

import { allocateShortMemberCode } from "@/lib/referrals/allocate-short-code";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  internReferralInvitationPath,
  internReferralInvitationUrl,
  internReferralRoleFromIntent,
  summarizeInternReferralSignups,
  type InternReferralSignup,
  type InternReferralSignupRole,
  type InternReferralSignupSource,
  type InternReferralSnapshot,
} from "@/lib/internship/intern-referrals";
import type { InternshipIntern } from "@/lib/internship/types";

type CodeRow = {
  intern_id: string;
  code: string;
  referral_code_id: string | null;
};

type SignupRow = {
  id: string;
  intern_id: string;
  referral_code: string;
  referred_user_id: string | null;
  referred_email: string | null;
  referred_name: string | null;
  referred_role: InternReferralSignupRole;
  source: InternReferralSignupSource;
  status: InternReferralSignup["status"];
  created_at: string;
};

function mapSignup(row: SignupRow): InternReferralSignup {
  return {
    id: row.id,
    internId: row.intern_id,
    referralCode: row.referral_code,
    referredUserId: row.referred_user_id,
    referredEmail: row.referred_email,
    referredName: row.referred_name,
    referredRole: row.referred_role,
    source: row.source,
    status: row.status,
    createdAt: row.created_at,
  };
}

function emptySnapshot(intern: Pick<InternshipIntern, "id" | "fullName" | "preferredName">): InternReferralSnapshot {
  return {
    internId: intern.id,
    internName: intern.preferredName || intern.fullName,
    code: "",
    invitationPath: "",
    invitationUrl: "",
    counts: {
      pet_parent: 0,
      guru: 0,
      ambassador: 0,
      creator: 0,
      partner: 0,
    },
    pendingCredit: 0,
    verifiedCredit: 0,
    totalCredit: 0,
    recent: [],
    unavailable: true,
  };
}

async function readInternCode(internId: string) {
  const { data, error } = await supabaseAdmin
    .from("internship_intern_referral_codes")
    .select("intern_id, code, referral_code_id")
    .eq("intern_id", internId)
    .maybeSingle();
  if (error) return { row: null, error };
  return { row: (data as CodeRow | null) || null, error: null };
}

export async function findInternReferralByCode(code: string) {
  const normalized = String(code || "").trim();
  if (!normalized) return null;
  const { data, error } = await supabaseAdmin
    .from("internship_intern_referral_codes")
    .select("intern_id, code, referral_code_id")
    .ilike("code", normalized)
    .maybeSingle();
  if (error || !data) return null;
  return data as CodeRow;
}

export async function ensureInternReferralCode(intern: InternshipIntern) {
  const existing = await readInternCode(intern.id);
  if (existing.error) {
    return { ok: false as const, error: existing.error.message, code: "", referralCodeId: "" };
  }
  if (existing.row?.code) {
    return {
      ok: true as const,
      code: existing.row.code,
      referralCodeId: existing.row.referral_code_id || "",
    };
  }

  try {
    const code = await allocateShortMemberCode(intern.preferredName || intern.fullName);
    const insertCode = await supabaseAdmin
      .from("referral_codes")
      .insert({
        owner_user_id: intern.userId,
        owner_type: "intern",
        code,
        slug: code,
        normalized_code: code.toUpperCase(),
        campaign_type: "general",
        program_type: "general",
        status: "active",
        owner_name: intern.preferredName || intern.fullName,
        owner_email: intern.email || intern.studentEmail || null,
        issued_to_type: "intern",
        issued_to_user_id: intern.userId,
        issued_to_name: intern.preferredName || intern.fullName,
        issued_to_email: intern.email || intern.studentEmail || null,
        source: "intern_portal",
        campaign: "intern_referral",
        landing_path: internReferralInvitationPath(code),
        payout_eligible: false,
        payout_status: "not_eligible",
        payout_notes: "Intern community-growth credit. SitGuru verifies signups before credit is earned.",
      })
      .select("id")
      .maybeSingle();

    if (insertCode.error || !insertCode.data?.id) {
      const raced = await readInternCode(intern.id);
      if (raced.row?.code) {
        return {
          ok: true as const,
          code: raced.row.code,
          referralCodeId: raced.row.referral_code_id || "",
        };
      }
      return {
        ok: false as const,
        error: insertCode.error?.message || "Could not create an intern referral code.",
        code: "",
        referralCodeId: "",
      };
    }

    const saved = await supabaseAdmin.from("internship_intern_referral_codes").insert({
      intern_id: intern.id,
      code,
      referral_code_id: insertCode.data.id,
    });

    if (saved.error) {
      const raced = await readInternCode(intern.id);
      if (raced.row?.code) {
        return {
          ok: true as const,
          code: raced.row.code,
          referralCodeId: raced.row.referral_code_id || "",
        };
      }
      return { ok: false as const, error: saved.error.message, code: "", referralCodeId: "" };
    }

    return { ok: true as const, code, referralCodeId: String(insertCode.data.id) };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not create an intern referral code.",
      code: "",
      referralCodeId: "",
    };
  }
}

export async function loadInternReferralSnapshot(
  intern: InternshipIntern,
  options?: { createIfMissing?: boolean },
): Promise<InternReferralSnapshot> {
  const internName = intern.preferredName || intern.fullName;
  let codeRow = (await readInternCode(intern.id)).row;
  if (!codeRow && options?.createIfMissing) {
    const ensured = await ensureInternReferralCode(intern);
    if (!ensured.ok) return emptySnapshot(intern);
    codeRow = {
      intern_id: intern.id,
      code: ensured.code,
      referral_code_id: ensured.referralCodeId || null,
    };
  }
  if (!codeRow?.code) {
    return {
      ...emptySnapshot(intern),
      unavailable: false,
    };
  }

  const { data, error } = await supabaseAdmin
    .from("internship_intern_referral_signups")
    .select(
      "id, intern_id, referral_code, referred_user_id, referred_email, referred_name, referred_role, source, status, created_at",
    )
    .eq("intern_id", intern.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return emptySnapshot(intern);

  const recent = ((data || []) as SignupRow[]).map(mapSignup);
  const summary = summarizeInternReferralSignups(recent);
  return {
    internId: intern.id,
    internName,
    code: codeRow.code,
    invitationPath: internReferralInvitationPath(codeRow.code),
    invitationUrl: internReferralInvitationUrl(codeRow.code),
    ...summary,
    recent,
  };
}

export async function recordInternReferralSignup(input: {
  code: string;
  referredUserId?: string | null;
  referredEmail?: string | null;
  referredName?: string | null;
  referredRole?: string | null;
  source?: InternReferralSignupSource;
}) {
  const found = await findInternReferralByCode(input.code);
  if (!found) return { recorded: false, reason: "unknown_code" as const };

  const email = String(input.referredEmail || "").trim().toLowerCase();
  const userId = String(input.referredUserId || "").trim() || null;
  const { data: intern } = await supabaseAdmin
    .from("internship_interns")
    .select("id, user_id, email, student_email, work_email")
    .eq("id", found.intern_id)
    .maybeSingle();

  if (!intern) return { recorded: false, reason: "missing_intern" as const };
  if (userId && intern.user_id && intern.user_id === userId) {
    return { recorded: false, reason: "self_referral" as const };
  }
  const internEmails = [intern.email, intern.student_email, intern.work_email]
    .map((value) => String(value || "").trim().toLowerCase())
    .filter(Boolean);
  if (email && internEmails.includes(email)) {
    return { recorded: false, reason: "self_referral" as const };
  }

  if (userId) {
    const { data: existingUser } = await supabaseAdmin
      .from("internship_intern_referral_signups")
      .select("id")
      .eq("intern_id", found.intern_id)
      .eq("referred_user_id", userId)
      .maybeSingle();
    if (existingUser) return { recorded: false, reason: "duplicate" as const };
  }
  if (email) {
    const { data: existingEmail } = await supabaseAdmin
      .from("internship_intern_referral_signups")
      .select("id")
      .eq("intern_id", found.intern_id)
      .ilike("referred_email", email)
      .maybeSingle();
    if (existingEmail) return { recorded: false, reason: "duplicate" as const };
  }

  const { error } = await supabaseAdmin.from("internship_intern_referral_signups").insert({
    intern_id: found.intern_id,
    referral_code: found.code,
    referred_user_id: userId,
    referred_email: email || null,
    referred_name: String(input.referredName || "").trim() || null,
    referred_role: internReferralRoleFromIntent(input.referredRole),
    source: input.source || "signup",
    status: "pending_review",
  });

  if (error) return { recorded: false, reason: "insert_failed" as const };
  return { recorded: true, reason: "recorded" as const };
}

export async function recordInternReferralFromOwner(input: {
  ownerType?: string | null;
  code?: string | null;
  referredUserId?: string | null;
  referredEmail?: string | null;
  referredName?: string | null;
  referredRole?: string | null;
  source?: InternReferralSignupSource;
}) {
  if (String(input.ownerType || "").trim().toLowerCase() !== "intern") {
    return { recorded: false, reason: "not_intern" as const };
  }
  return recordInternReferralSignup({
    code: String(input.code || ""),
    referredUserId: input.referredUserId,
    referredEmail: input.referredEmail,
    referredName: input.referredName,
    referredRole: input.referredRole,
    source: input.source || "signup",
  });
}
