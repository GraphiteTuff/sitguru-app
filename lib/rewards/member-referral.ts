import { supabase } from "@/lib/supabase";
import { resolvePetParentAvatarUrl } from "@/lib/pet-parent-avatar";

export type CustomerProfile = {
  full_name: string | null;
  first_name: string | null;
  email: string | null;
  avatar_url: string | null;
};

export type ReferralStats = {
  referral_code: string;
  referral_link: string;
  invited_count: number;
  completed_referrals: number;
  pending_rewards: number;
  available_credit: number;
  lifetime_credit: number;
};

type RawProfileRow = {
  full_name?: string | null;
  first_name?: string | null;
  avatar_url?: string | null;
  profile_photo_url?: string | null;
  photo_url?: string | null;
};

function getPublicSiteUrl() {
  const configuredSiteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_VERCEL_URL;

  if (configuredSiteUrl) {
    const normalizedUrl = configuredSiteUrl.startsWith("http")
      ? configuredSiteUrl
      : `https://${configuredSiteUrl}`;

    return normalizedUrl.replace(/\/$/, "");
  }

  if (typeof window !== "undefined") {
    const currentOrigin = window.location.origin;

    if (!currentOrigin.includes("localhost")) {
      return currentOrigin.replace(/\/$/, "");
    }
  }

  return "https://sitguru.com";
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export async function fetchCustomerProfile(userId: string, email: string | null) {
  const { data } = await supabase
    .from("profiles")
    .select("full_name, first_name, avatar_url, profile_photo_url, photo_url")
    .eq("id", userId)
    .maybeSingle();

  const row = (data as RawProfileRow | null) ?? null;

  return {
    full_name: readString(row?.full_name),
    first_name: readString(row?.first_name),
    email,
    avatar_url: resolvePetParentAvatarUrl(row) || null,
  };
}

export async function fetchReferralStats(
  userId: string,
  _profile: CustomerProfile | null,
): Promise<ReferralStats | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const response = await fetch("/api/referrals/me/account", {
      method: "POST", credentials: "include", cache: "no-store",
      headers: session?.access_token ? { Authorization: "Bearer " + session.access_token } : {},
    });
    if (!response.ok) return null;
    const body = await response.json();
    const row = body.referral;
    if (!row || row.user_id !== userId) return null;
    const referralCode = readString(row.referral_code);
    if (!referralCode) return null;
    return {
      referral_code: referralCode,
      referral_link: getPublicSiteUrl() + "/signup?ref=" + encodeURIComponent(referralCode),
      invited_count: readNumber(row.total_invites),
      completed_referrals: readNumber(row.completed_referrals),
      pending_rewards: readNumber(row.pending_rewards),
      available_credit: readNumber(row.available_credit),
      lifetime_credit: readNumber(row.earned_rewards),
    };
  } catch {
    return null;
  }
}
