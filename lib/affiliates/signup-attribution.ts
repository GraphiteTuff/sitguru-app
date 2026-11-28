import "server-only";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";

const production = process.env.NODE_ENV === "production";
export const publisherClaimCookie = production ? "__Host-sg-publisher-visit" : "sg-publisher-visit";

export function hashPublisherClaim(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function claimPublisherSignup(userId: string) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(publisherClaimCookie)?.value;
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
    const { data, error } = await supabaseAdmin.rpc("claim_affiliate_publisher_signup", {
      actor: userId,
      claim_hash: hashPublisherClaim(token),
    });
    if (error) {
      console.warn("[publisher signup] could not record attribution", error.code);
      return false;
    }
    if (data !== true) return false;
    cookieStore.set(publisherClaimCookie, "", {
      path: "/", secure: production, sameSite: "lax", httpOnly: true, maxAge: 0,
    });
    return true;
  } catch {
    console.warn("[publisher signup] attribution unavailable");
    return false;
  }
}

export async function hasPublisherSignupAttribution(userId: string) {
  const { data, error } = await supabaseAdmin.from("referral_conversions")
    .select("id").eq("referred_user_id", userId).not("publisher_click_id", "is", null)
    .limit(1).maybeSingle();
  if (error) {
    console.warn("[publisher signup] could not read attribution", error.code);
    return false;
  }
  return Boolean(data);
}
