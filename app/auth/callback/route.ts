import { mayRequireRegistration, registrationCompletionPath } from "@/lib/auth/registration-policy";
import { normalizeRegistrationName, hasFirstAndLastName } from "@/lib/gurus/display-name";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { mergeOwnedRoles } from "@/lib/dashboard/role-switch";
import { shouldProvisionRolesOnCallback } from "@/lib/auth/signup-identity";
import { claimPublisherSignup } from "@/lib/affiliates/signup-attribution";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AccountIntent = "pet_parent" | "guru" | "ambassador" | "both";
type ProvisionResponse = {
  ok?: boolean;
  error?: string;
  message?: string;
  intent?: string;
  profileRole?: string | null;
  roles?: string[];
  referralCode?: string | null;
  workspaceReady?: boolean;
  requiresEmailVerification?: boolean;
  appliedReferral?: { status?: string };
};

type TrackingContext = {
  program: string;
  source: string;
  platform: string;
  campaign: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
};

const fallbackRoutes = {
  admin: "/admin",
  customerProfile: "/customer/dashboard",
  guruProfile: "/guru/dashboard",
  ambassadorDashboard: "/ambassador/dashboard",
  resetPassword: "/reset-password",
  signup: "/signup",
  login: "/login",
};

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeRole(value: unknown) {
  return cleanText(value).toLowerCase().replace(/[\s-]+/g, "_");
}

function normalizeCallbackIntent(value: unknown): AccountIntent | null {
  const normalized = normalizeRole(value);

  if (
    ["customer", "pet_parent", "petparent", "pet_owner", "parent"].includes(
      normalized,
    )
  ) {
    return "pet_parent";
  }

  if (
    [
      "guru",
      "future_guru",
      "provider",
      "sitter",
      "walker",
      "pet_guru",
    ].includes(normalized)
  ) {
    return "guru";
  }

  if (
    [
      "ambassador",
      "partner",
      "community_ambassador",
      "student_ambassador",
    ].includes(normalized)
  ) {
    return "ambassador";
  }

  if (
    [
      "both",
      "customer_guru",
      "pet_parent_and_guru",
      "pet_owner_and_guru",
    ].includes(normalized)
  ) {
    return "both";
  }

  return null;
}

function getProfileRoleFromIntent(intent: AccountIntent) {
  if (intent === "pet_parent") return "customer";
  return intent;
}

function isAdminRole(value: unknown) {
  return [
    "admin",
    "owner",
    "super_admin",
    "super_user",
    "superuser",
    "founder",
    "ceo",
    "founder_ceo",
    "co_founder",
  ].includes(normalizeRole(value));
}

function isGuruRole(value: unknown) {
  return [
    "guru",
    "future_guru",
    "provider",
    "sitter",
    "walker",
    "caretaker",
    "pet_care_guru",
    "both",
  ].includes(normalizeRole(value));
}

function isAmbassadorRole(value: unknown) {
  return [
    "ambassador",
    "ambassadors",
    "partner",
    "community_ambassador",
    "student_ambassador",
    "representative",
    "rep",
  ].includes(normalizeRole(value));
}

function isCustomerRole(value: unknown) {
  return [
    "customer",
    "pet_parent",
    "pet_owner",
    "parent",
    "client",
    "both",
  ].includes(normalizeRole(value));
}

function getIntentRedirectPath(intent: AccountIntent) {
  if (intent === "guru" || intent === "both") {
    return fallbackRoutes.guruProfile;
  }

  if (intent === "ambassador") {
    return fallbackRoutes.ambassadorDashboard;
  }

  return fallbackRoutes.customerProfile;
}

function isGrowthManagerRole(value: unknown) {
  const role = normalizeRole(value);
  return role === "social_community_manager" || role === "social_growth_manager";
}

function getRoleRedirectPath(role: unknown, accountType?: unknown) {
  if (isGrowthManagerRole(role) || isGrowthManagerRole(accountType)) {
    return "/admin/growth";
  }

  if (isAdminRole(role) || isAdminRole(accountType)) {
    return fallbackRoutes.admin;
  }

  if (isGuruRole(role) || isGuruRole(accountType)) {
    return fallbackRoutes.guruProfile;
  }

  if (isAmbassadorRole(role) || isAmbassadorRole(accountType)) {
    return fallbackRoutes.ambassadorDashboard;
  }

  if (isCustomerRole(role) || isCustomerRole(accountType)) {
    return fallbackRoutes.customerProfile;
  }

  return null;
}

function getSafeNextPath(nextParam: string | null, type: string | null) {
  if (type === "recovery") return fallbackRoutes.resetPassword;
  if (!nextParam) return null;

  try {
    const decodedNext = decodeURIComponent(nextParam);

    if (!decodedNext.startsWith("/") || decodedNext.startsWith("//")) {
      return null;
    }

    return decodedNext;
  } catch {
    return null;
  }
}

function getMetadataString(
  metadata: Record<string, unknown>,
  keys: string[],
) {
  for (const key of keys) {
    const value = cleanText(metadata[key]);
    if (value) return value;
  }

  return "";
}

function getTrackingContext(
  requestUrl: URL,
  metadata: Record<string, unknown>,
): TrackingContext {
  const query = requestUrl.searchParams;

  const source =
    cleanText(query.get("source")) ||
    cleanText(query.get("utm_source")) ||
    getMetadataString(metadata, ["referral_source", "signup_source", "source"]) ||
    "sitguru_auth_callback";

  return {
    program:
      cleanText(query.get("program")) ||
      getMetadataString(metadata, [
        "ambassador_program",
        "program",
        "candidate_path",
      ]),
    source,
    platform:
      cleanText(query.get("platform")) ||
      getMetadataString(metadata, ["referral_platform", "platform"]),
    campaign:
      cleanText(query.get("campaign")) ||
      getMetadataString(metadata, ["referral_campaign", "campaign"]),
    utmSource:
      cleanText(query.get("utm_source")) ||
      getMetadataString(metadata, ["utm_source"]),
    utmMedium:
      cleanText(query.get("utm_medium")) ||
      cleanText(query.get("medium")) ||
      getMetadataString(metadata, ["utm_medium"]),
    utmCampaign:
      cleanText(query.get("utm_campaign")) ||
      getMetadataString(metadata, ["utm_campaign"]),
    utmContent: cleanText(query.get("utm_content")) || getMetadataString(metadata, ["utm_content"]),
  };
}

function getIncomingAmbassadorCode(
  requestUrl: URL,
  metadata: Record<string, unknown>,
) {
  return (
    cleanText(requestUrl.searchParams.get("ambassador_referral_code")) ||
    cleanText(requestUrl.searchParams.get("ref")) ||
    cleanText(requestUrl.searchParams.get("referral_code")) ||
    cleanText(requestUrl.searchParams.get("code_ref")) ||
    getMetadataString(metadata, [
      "ambassador_referral_code",
      "referral_code",
      "invite_code",
    ])
  )
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
}

function buildFullName(
  metadata: Record<string, unknown>,
  _email: string,
) {
  const directName = getMetadataString(metadata, [
    "full_name",
    "name",
    "display_name",
  ]);

  if (hasFirstAndLastName(directName)) return normalizeRegistrationName(directName);

  const firstName = getMetadataString(metadata, ["first_name", "given_name"]);
  const lastName = getMetadataString(metadata, ["last_name", "family_name"]);
  const combinedName = [firstName, lastName].filter(Boolean).join(" ").trim();

  if (hasFirstAndLastName(combinedName)) return normalizeRegistrationName(combinedName);

  return "";
}

async function getDatabaseRedirectPath(userId: string) {
  const supabaseAdmin = createSupabaseAdminClient();

  const { data: roleRows, error: roleError } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);

  if (roleError) {
    console.error("Auth callback role lookup failed:", roleError.message);
  }

  const roles = (roleRows || []).map((row) => row.role).filter(Boolean);

  if (roles.some(isAdminRole)) return fallbackRoutes.admin;
  if (roles.some(isGuruRole)) return fallbackRoutes.guruProfile;
  if (roles.some(isAmbassadorRole)) return fallbackRoutes.ambassadorDashboard;
  if (roles.some(isCustomerRole)) return fallbackRoutes.customerProfile;

  const [guruResult, ambassadorResult, profileResult] = await Promise.all([
    supabaseAdmin
      .from("gurus")
      .select("id")
      .eq("user_id", userId)
      .limit(1),
    supabaseAdmin
      .from("ambassadors")
      .select("id, dashboard_enabled, login_enabled, status")
      .eq("user_id", userId)
      .limit(1),
    supabaseAdmin
      .from("profiles")
      .select("role, account_type")
      .eq("id", userId)
      .maybeSingle(),
  ]);

  if (guruResult.error) {
    console.error("Auth callback Guru lookup failed:", guruResult.error.message);
  }

  if (ambassadorResult.error) {
    console.error(
      "Auth callback Ambassador lookup failed:",
      ambassadorResult.error.message,
    );
  }

  if (profileResult.error) {
    console.error(
      "Auth callback profile lookup failed:",
      profileResult.error.message,
    );
  }

  if (guruResult.data?.length) return fallbackRoutes.guruProfile;

  const ambassador = ambassadorResult.data?.[0];
  if (
    ambassador?.id &&
    ambassador.dashboard_enabled !== false &&
    ambassador.login_enabled !== false &&
    !["archived", "inactive", "suspended"].includes(
      normalizeRole(ambassador.status),
    )
  ) {
    return fallbackRoutes.ambassadorDashboard;
  }

  return getRoleRedirectPath(
    profileResult.data?.role,
    profileResult.data?.account_type,
  );
}

async function updateAuthMetadata({
  userId,
  existingMetadata,
  intent,
  tracking,
  ambassadorReferralCode,
  fullName,
  zipCode,
}: {
  userId: string;
  existingMetadata: Record<string, unknown>;
  intent: AccountIntent;
  tracking: TrackingContext;
  ambassadorReferralCode: string;
  fullName?: string;
  zipCode?: string;
}) {
  const supabaseAdmin = createSupabaseAdminClient();
  const profileRole =
    cleanText(existingMetadata.role) || getProfileRoleFromIntent(intent);
  const authorizedRoles = mergeOwnedRoles(
    existingMetadata.authorizedRoles || existingMetadata.authorized_roles,
    intent,
  );
  const nameParts = cleanText(fullName).split(/\s+/).filter(Boolean);

  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...existingMetadata,
      role: profileRole,
      account_type: profileRole,
      signup_role: profileRole,
      account_intent: intent,
      authorizedRoles,
      authorized_roles: authorizedRoles,
      signup_status: "auth_callback_verified",
      signup_source: tracking.source,
      ambassador_program: tracking.program || null,
      ambassador_referral_code: ambassadorReferralCode || null,
      referral_source: tracking.source || null,
      referral_platform: tracking.platform || null,
      referral_campaign: tracking.campaign || null,
      utm_source: tracking.utmSource || null,
      utm_medium: tracking.utmMedium || null,
      utm_campaign: tracking.utmCampaign || null,
      utm_content: tracking.utmContent || null,
      ...(fullName
        ? {
            full_name: fullName,
            first_name: nameParts[0] || existingMetadata.first_name || null,
            last_name: nameParts.slice(1).join(" ") || existingMetadata.last_name || null,
          }
        : {}),
      ...(zipCode
        ? {
            zip_code: zipCode,
            postal_code: zipCode,
            service_zip: zipCode,
          }
        : {}),
    },
  });

  if (error) {
    throw new Error(`SitGuru could not save signup details: ${error.message}`);
  }
}

async function callProvisioningRoute({
  requestUrl,
  accessToken,
  userId,
  intent,
  fullName,
  email,
  phone,
  zipCode,
  serviceArea,
  ambassadorReferralCode,
  tracking,
}: {
  requestUrl: URL;
  accessToken: string;
  userId: string;
  intent: AccountIntent;
  fullName: string;
  email: string;
  phone: string;
  zipCode: string;
  serviceArea: string;
  ambassadorReferralCode: string;
  tracking: TrackingContext;
}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(
    new URL("/api/auth/provision-signup", requestUrl.origin),
    {
      method: "POST",
      headers,
      cache: "no-store",
      body: JSON.stringify({
        userId,
        intent,
        fullName,
        email: email || undefined,
        phone: phone || undefined,
        zipCode,
        serviceArea,
        ambassadorReferralCode: ambassadorReferralCode || undefined,
        source: tracking.source,
        referralPlatform: tracking.platform,
        referralCampaign: tracking.campaign,
        utmSource: tracking.utmSource,
        utmMedium: tracking.utmMedium,
        utmCampaign: tracking.utmCampaign,
        utmContent: tracking.utmContent,
      }),
    },
  );

  const result = (await response.json().catch(() => null)) as
    | ProvisionResponse
    | null;

  if (!response.ok || !result?.ok) {
    throw new Error(
      result?.error ||
        result?.message ||
        "SitGuru could not finish setting up your workspace.",
    );
  }

  if (intent === "ambassador" && result.workspaceReady !== true) {
    throw new Error("SitGuru could not verify the Ambassador workspace.");
  }

  return result;
}

async function enrichCanonicalReferralEvent({
  userId,
  ambassadorReferralCode,
  tracking,
  program,
}: {
  userId: string;
  ambassadorReferralCode: string;
  tracking: TrackingContext;
  program: string;
}) {
  if (!ambassadorReferralCode) return;

  const supabaseAdmin = createSupabaseAdminClient();

  const { data: codeRow, error: codeError } = await supabaseAdmin
    .from("pawperks_account_referral_codes")
    .select("id")
    .eq("code_normalized", ambassadorReferralCode.toLowerCase())
    .maybeSingle();

  if (codeError || !codeRow?.id) {
    if (codeError) {
      console.warn(
        "Auth callback referral-code enrichment skipped:",
        codeError.message,
      );
    }
    return;
  }

  const { data: eventRow, error: eventError } = await supabaseAdmin
    .from("pawperks_referral_events")
    .select("id, metadata")
    .eq("referral_code_id", codeRow.id)
    .eq("referred_account_id", userId)
    .eq("event_type", "signup_completed")
    .order("event_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (eventError || !eventRow?.id) {
    if (eventError) {
      console.warn(
        "Auth callback referral-event enrichment skipped:",
        eventError.message,
      );
    }
    return;
  }

  const existingMetadata =
    eventRow.metadata &&
    typeof eventRow.metadata === "object" &&
    !Array.isArray(eventRow.metadata)
      ? (eventRow.metadata as Record<string, unknown>)
      : {};

  const { error: updateError } = await supabaseAdmin
    .from("pawperks_referral_events")
    .update({
      event_source: tracking.source,
      request_path: "/auth/callback",
      metadata: {
        ...existingMetadata,
        program: program || null,
        source: tracking.source || null,
        platform: tracking.platform || null,
        campaign: tracking.campaign || null,
        utm_source: tracking.utmSource || null,
        utm_medium: tracking.utmMedium || null,
        utm_campaign: tracking.utmCampaign || null,
        utm_content: tracking.utmContent || null,
        callback_enriched_at: new Date().toISOString(),
      },
    })
    .eq("id", eventRow.id);

  if (updateError) {
    console.warn(
      "Auth callback referral-event enrichment failed:",
      updateError.message,
    );
  }
}

function buildSignupErrorUrl({
  requestUrl,
  intent,
  message,
}: {
  requestUrl: URL;
  intent: AccountIntent;
  message: string;
}) {
  const errorUrl = new URL(fallbackRoutes.signup, requestUrl.origin);
  errorUrl.searchParams.set("role", intent);
  errorUrl.searchParams.set("auth_error", message);
  return errorUrl;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const type = requestUrl.searchParams.get("type");
  const nextParam = requestUrl.searchParams.get("next");
  const urlIntent = normalizeCallbackIntent(
    requestUrl.searchParams.get("intent"),
  );

  const supabase = await createClient();
  let accessToken = "";

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      const errorUrl = new URL(fallbackRoutes.signup, requestUrl.origin);
      errorUrl.searchParams.set("auth_error", error.message);
      return NextResponse.redirect(errorUrl);
    }

    accessToken = data.session?.access_token || "";
  } else {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    accessToken = session?.access_token || "";
  }

  if (type === "recovery") {
    return NextResponse.redirect(
      new URL(fallbackRoutes.resetPassword, requestUrl.origin),
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.id) {
    const signupUrl = new URL(fallbackRoutes.signup, requestUrl.origin);
    signupUrl.searchParams.set(
      "auth_error",
      "SitGuru could not verify your account session. Please try again.",
    );
    return NextResponse.redirect(signupUrl);
  }

  // Creator-only accounts do not need a Pet Parent or Guru role.
  if (nextParam === "/reads/creators/studio") {
    const { creatorAccess } = await import("@/lib/creators/server");
    const creator = await creatorAccess().catch(() => null);
    if (creator) return NextResponse.redirect(new URL("/reads/creators/studio", requestUrl.origin));
  }

  const metadata =
    user.user_metadata && typeof user.user_metadata === "object"
      ? (user.user_metadata as Record<string, unknown>)
      : {};
  const metadataRole = getMetadataString(metadata, ["role", "signup_role"]);
  const metadataAccountType = getMetadataString(metadata, ["account_type"]);
  const metadataRedirect = getRoleRedirectPath(
    metadataRole,
    metadataAccountType,
  );
  const existingDatabaseRedirect = await getDatabaseRedirectPath(user.id);
  const hasExistingSitGuruAccess = Boolean(
    metadataRedirect || existingDatabaseRedirect,
  );
  const metadataIntent = normalizeCallbackIntent(
    getMetadataString(metadata, ["account_intent", "signup_intent"]),
  );
  const explicitIntent = shouldProvisionRolesOnCallback({
    hasExistingAccount: hasExistingSitGuruAccess,
    urlRequestedRole: Boolean(urlIntent),
  })
    ? urlIntent || metadataIntent
    : null;

  if (!explicitIntent && !hasExistingSitGuruAccess) {
    const email = cleanText(user.email).toLowerCase();
    await supabase.auth.signOut();

    const signupUrl = new URL(fallbackRoutes.signup, requestUrl.origin);
    signupUrl.searchParams.set("role", "pet_parent");
    signupUrl.searchParams.set("mode", "phone");
    signupUrl.searchParams.set(
      "auth_error",
      "We couldn’t find an existing SitGuru account. Create a Pet Parent account to continue — add your name and ZIP, then Google or Apple will work.",
    );
    if (email) signupUrl.searchParams.set("email", email);
    const safeNext = getSafeNextPath(nextParam, type);
    if (safeNext) signupUrl.searchParams.set("next", safeNext);
    return NextResponse.redirect(signupUrl);
  }

  if (explicitIntent) {
    const email = cleanText(user.email).toLowerCase();
    const phone = cleanText(user.phone) || getMetadataString(metadata, ["phone"]);
    const fullName = normalizeRegistrationName(
      cleanText(
        requestUrl.searchParams.get("full_name") ||
          requestUrl.searchParams.get("name"),
      ) || buildFullName(metadata, email),
    );
    if (!hasFirstAndLastName(fullName)) {
      return NextResponse.redirect(buildSignupErrorUrl({
        requestUrl, intent: explicitIntent, message: "Please enter your real first and last name.",
      }));
    }
    const zipCode =
      cleanText(
        requestUrl.searchParams.get("zip_code") ||
          requestUrl.searchParams.get("zip"),
      ) || getMetadataString(metadata, ["zip_code", "postal_code", "service_zip"]);
    const serviceArea =
      getMetadataString(metadata, [
        "service_area",
        "community_area",
        "outreach_area",
      ]) || zipCode;
    const tracking = getTrackingContext(requestUrl, metadata);
    const ambassadorReferralCode = getIncomingAmbassadorCode(
      requestUrl,
      metadata,
    );

    try {
      await updateAuthMetadata({
        userId: user.id,
        existingMetadata: metadata,
        intent: explicitIntent,
        tracking,
        ambassadorReferralCode,
        fullName,
        zipCode,
      });

      const provisioning = await callProvisioningRoute({
        requestUrl,
        accessToken,
        userId: user.id,
        intent: explicitIntent,
        fullName,
        email,
        phone,
        zipCode,
        serviceArea,
        ambassadorReferralCode,
        tracking,
      });

      if ((explicitIntent === "pet_parent" || explicitIntent === "both") && provisioning.appliedReferral?.status === "none") {
        await claimPublisherSignup(user.id);
      }

      await enrichCanonicalReferralEvent({
        userId: user.id,
        ambassadorReferralCode,
        tracking,
        program: tracking.program,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "SitGuru could not finish setting up your workspace.";

      console.error("AUTH CALLBACK PROVISION ERROR:", error);

      return NextResponse.redirect(
        buildSignupErrorUrl({
          requestUrl,
          intent: explicitIntent,
          message,
        }),
      );
    }
  }

  const safeNextPath = getSafeNextPath(nextParam, type);
  if (mayRequireRegistration(user.created_at)) {
    const { data: pending, error } = await createSupabaseAdminClient().rpc("sitguru_registration_pending_for", { p_user_id: user.id });
    if (error || pending === true) {
      return NextResponse.redirect(new URL(registrationCompletionPath(safeNextPath ||
        (explicitIntent ? getIntentRedirectPath(explicitIntent) : existingDatabaseRedirect || metadataRedirect || fallbackRoutes.customerProfile)), requestUrl.origin));
    }
  }


  if (explicitIntent) {
    return NextResponse.redirect(
      new URL(
        safeNextPath || getIntentRedirectPath(explicitIntent),
        requestUrl.origin,
      ),
    );
  }

  const refreshedDatabaseRedirect = await getDatabaseRedirectPath(user.id);
  if (refreshedDatabaseRedirect === fallbackRoutes.customerProfile && !getIncomingAmbassadorCode(requestUrl, metadata)) {
    await claimPublisherSignup(user.id);
  }

  return NextResponse.redirect(
    new URL(
      safeNextPath ||
        refreshedDatabaseRedirect ||
        metadataRedirect ||
        fallbackRoutes.customerProfile,
      requestUrl.origin,
    ),
  );
}