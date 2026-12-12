import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveRequestUser, mobileCorsHeaders, optionsWithMobileCors } from "@/lib/supabase/request-auth";
import { allocateShortMemberCode } from "@/lib/referrals/allocate-short-code";
import { getPrimaryMemberCode } from "@/lib/referrals/identity-directory";

export const dynamic = "force-dynamic";
const fields = "id,user_id,role,referral_code,referral_link,total_invites,completed_referrals,pending_rewards,earned_rewards,paid_rewards,available_credit";

export function OPTIONS(request: NextRequest) {
  return optionsWithMobileCors(request);
}
export async function POST(request: NextRequest) {
  const headers = { ...mobileCorsHeaders(request), "Cache-Control": "no-store" };
  const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });
  const resolved = await resolveRequestUser(request);
  if (!resolved) return reply({ error: "Sign in required." }, 401);
  const userId = resolved.user.id;
  try {
    const profile = await supabaseAdmin.from("profiles").select("role,first_name,full_name,referral_code").eq("id", userId).maybeSingle();
    if (profile.error) throw profile.error;
    const role = String(profile.data?.role || "").toLowerCase();
    const readExisting = () => supabaseAdmin.from("referral_profiles").select(fields).eq("user_id", userId).maybeSingle();
    const existing = await readExisting();
    if (existing.error) throw existing.error;
    const primaryCode = await getPrimaryMemberCode(userId);
    const withShareIdentity = <T extends { referral_code: string; referral_link: string | null }>(row: T): T => primaryCode
      ? { ...row, referral_code: primaryCode, referral_link: "https://www.sitguru.com/signup?ref=" + encodeURIComponent(primaryCode) + "&type=customer&source=pawperks" }
      : row;
    if (existing.data) return reply({ referral: withShareIdentity(existing.data) });
    // PetPerks invite sharing is available from both Pet Parent and Guru portals.
    if (!["customer", "pet_parent", "pet_owner", "guru", "ambassador", "both"].includes(role)) return reply({ error: "Member account required." }, 403);

    const preferred = await supabaseAdmin.from("pawperks_account_referral_codes")
      .select("code,user_id").eq("user_id", userId).eq("status", "active").in("owner_type", ["customer", "pet_parent"])
      .order("is_default", { ascending: false }).limit(1).maybeSingle();
    if (preferred.error) throw preferred.error;
    const name = profile.data?.first_name || profile.data?.full_name || "";
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = primaryCode || (attempt === 0 && preferred.data?.code?.length === 8
        ? preferred.data.code : await allocateShortMemberCode(name));
      const created = await supabaseAdmin.from("referral_profiles").insert({
        user_id: userId, role: "customer", referral_code: code,
        referral_link: "https://www.sitguru.com/signup?ref=" + encodeURIComponent(code) + "&type=customer",
      }).select(fields).single();
      if (!created.error && created.data) return reply({ referral: withShareIdentity(created.data) });
      if (created.error?.code !== "23505") throw created.error;
      const recovered = await readExisting();
      if (recovered.error) throw recovered.error;
      if (recovered.data) return reply({ referral: withShareIdentity(recovered.data) });
    }
    return reply({ error: "Referral code creation temporarily unavailable." }, 503);
  } catch (error) {
    console.warn("[referrals/me/account] unavailable", error);
    return reply({ error: "Referral code temporarily unavailable." }, 503);
  }
}
