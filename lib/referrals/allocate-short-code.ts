import "server-only";
import { randomInt } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { shortMemberCode } from "./short-member-code";

const namespaces = [
  ["pawperks_account_referral_codes", "normalized_code"],
  ["pawperks_referral_code_aliases", "normalized_alias_code"],
  ["referral_profiles", "referral_code"],
  ["referral_codes", "code"],
  ["referral_codes", "slug"],
  ["profiles", "referral_code"],
  ["gurus", "referral_code"],
  ["guru_referral_campaigns", "referral_code"],
  ["ambassadors", "referral_code"],
  ["partners", "referral_code"],
  ["ambassador_leads", "referral_code"],
  ["affiliates", "referral_code"],
  ["internship_intern_referral_codes", "code"],
] as const;

/** Fail closed if the registry cannot be checked. Never reuse a legacy alias. */
export async function allocateShortMemberCode(name: string) {
  for (let attempt = 0; attempt < 32; attempt++) {
    const code = shortMemberCode(name, randomInt(1000000));
    const results = await Promise.all(namespaces.map(([table, column]) =>
      supabaseAdmin.from(table).select("id").ilike(column, code).limit(1)
    ));
    const error = results.find(result => result.error)?.error;
    if (error) throw error;
    if (!results.some(result => result.data?.length)) return code;
  }
  throw new Error("No available short referral code; please try again.");
}
