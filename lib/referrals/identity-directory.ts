import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { ReferralIdentity } from "@/components/admin/referrals/ReferralIdentityDirectory";

export async function loadReferralIdentityDirectory(): Promise<{rows: ReferralIdentity[]; unavailable: boolean}> {
  try {
    const rows: ReferralIdentity[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const result = await supabaseAdmin.from("sitguru_referral_identity_directory")
        .select("identity_key,primary_code,display_name,owner_type,programs,code_count,linked_login,alias_count,confirmed_signups,confirmed_first_bookings,health")
        .order("identity_key").range(offset, offset + pageSize - 1);
      if (result.error) throw result.error;
      const page = (result.data ?? []) as ReferralIdentity[];
      rows.push(...page);
      if (page.length < pageSize) break;
    }
    return { rows, unavailable: false };
  } catch (error) {
    console.warn("[referral-identity-directory] unavailable", error);
    return { rows: [], unavailable: true };
  }
}

export async function getPrimaryMemberCode(userId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from("pawperks_account_referral_codes")
    .select("code").eq("user_id", userId).eq("status", "active").eq("member_primary", true).maybeSingle();
  if (error) throw error;
  return typeof data?.code === "string" && /^[A-Z]{1,4}-[0-9]{3,6}$/.test(data.code) && data.code.length === 8 ? data.code : null;
}
