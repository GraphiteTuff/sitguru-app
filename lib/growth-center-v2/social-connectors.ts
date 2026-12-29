import { supabaseAdmin } from "@/lib/supabase/admin";
import { OFFICIAL_META_ENTITY_ID } from "@/lib/meta/social-analytics";
import { OFFICIAL_TIKTOK_ENTITY_ID } from "@/lib/tiktok/social-analytics";
import { OFFICIAL_X_ENTITY_ID, STAGING_X_ENTITY_ID } from "@/lib/x/social-analytics";
import { OFFICIAL_LINKEDIN_ENTITY_ID, OFFICIAL_YOUTUBE_ENTITY_ID, youtubeConfigured } from "@/lib/social-intelligence/company-analytics";
import type { SocialConnectorStatus } from "./types";

const PLATFORMS = [
  { platform: "facebook" as const, label: "Facebook" },
  { platform: "instagram" as const, label: "Instagram" },
  { platform: "tiktok" as const, label: "TikTok" },
  { platform: "youtube" as const, label: "YouTube" },
  { platform: "x" as const, label: "X" },
  { platform: "linkedin" as const, label: "LinkedIn" },
];

type AnyRow = Record<string, unknown>;
const MAX_META_AGE_MS = 36 * 60 * 60 * 1000; // daily 06:00 UTC scheduled run + grace

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
function count(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

/**
 * Growth Center's official Meta follower source is a dedicated row named
 * brand_meta_official, never a legacy seed or a summed AI persona total.
 * If stale or unavailable, we display "unavailable" instead of made-up values.
 */
export async function loadSocialConnectorStatus(): Promise<SocialConnectorStatus[]> {
  let connectionRows: AnyRow[] = [];
  try {
    const { data, error } = await supabaseAdmin
      .from("growth_social_connections")
      .select("platform,status,account_label,token_expires_at,last_synced_at,error_message,metadata")
      .limit(20);
    if (!error && Array.isArray(data)) connectionRows = data as AnyRow[];
  } catch {
    connectionRows = [];
  }

  let metricRows: AnyRow[] = [];
  try {
    // 'handle' is not part of the canonical social_platform_metrics migration.
    const { data, error } = await supabaseAdmin
      .from("social_platform_metrics")
      .select("entity_id,platform,current_followers,baseline_followers,updated_at")
      .in("entity_id", [OFFICIAL_META_ENTITY_ID, OFFICIAL_TIKTOK_ENTITY_ID, OFFICIAL_X_ENTITY_ID, STAGING_X_ENTITY_ID, OFFICIAL_LINKEDIN_ENTITY_ID, OFFICIAL_YOUTUBE_ENTITY_ID, "brand"])
      .limit(100);
    if (!error && Array.isArray(data)) metricRows = data as AnyRow[];
  } catch {
    metricRows = [];
  }

  return PLATFORMS.map((item): SocialConnectorStatus => {
    if (item.platform === "facebook" || item.platform === "instagram") {
      const verified = metricRows.find(
        (row) =>
          text(row.entity_id) === OFFICIAL_META_ENTITY_ID &&
          text(row.platform) === item.platform,
      );
      const lastSyncedAt = text(verified?.updated_at) || null;
      const syncDate = lastSyncedAt ? Date.parse(lastSyncedAt) : NaN;
      const age = Date.now() - syncDate;
      const fresh = Boolean(
        verified &&
        Number.isFinite(age) &&
        age >= -5 * 60 * 1000 &&
        age <= MAX_META_AGE_MS,
      );
      const followers = fresh ? count(verified?.current_followers) : null;
      const baselineFollowers = fresh ? count(verified?.baseline_followers) : null;
      const available = fresh && followers != null;
      return {
        platform: item.platform,
        label: item.label,
        status: !verified ? "not_configured" : available ? "connected" : "error",
        accountLabel: item.platform === "facebook" ? "SitGuru" : "@sitgurupetcare",
        lastSyncedAt,
        followers: available ? followers : null,
        baselineFollowers: available ? baselineFollowers : null,
        setupHint: !verified
          ? "Official Meta API sync is not active; historic seeded totals are excluded."
          : !available
            ? "Official Meta data is stale or invalid. Check the protected sync and token expiration."
            : "Verified Meta Graph API follower count, captured at the time shown.",
      };
    }

    if (item.platform === "tiktok") {
      const connection = connectionRows.find((row) => text(row.platform) === "tiktok");
      const metadata = connection?.metadata as { environment?: unknown } | null | undefined;
      const isProductionAuthorization = metadata?.environment === "production";
      const verified = metricRows.find(
        (row) => text(row.entity_id) === OFFICIAL_TIKTOK_ENTITY_ID && text(row.platform) === "tiktok",
      );
      const lastSyncedAt = isProductionAuthorization ? text(verified?.updated_at) || null : null;
      const age = lastSyncedAt ? Date.now() - Date.parse(lastSyncedAt) : NaN;
      const fresh = Boolean(
        verified && Number.isFinite(age) && age >= -5 * 60 * 1000 && age <= MAX_META_AGE_MS,
      );
      const followers = fresh && isProductionAuthorization ? count(verified?.current_followers) : null;
      const baselineFollowers = fresh && isProductionAuthorization ? count(verified?.baseline_followers) : null;
      const available = followers != null;
      return {
        platform: "tiktok",
        label: "TikTok",
        status: !isProductionAuthorization || !verified ? "not_configured" : available ? "connected" : "error",
        accountLabel: isProductionAuthorization ? "@sitguruofficial" : null,
        lastSyncedAt,
        followers: available ? followers : null,
        baselineFollowers: available ? baselineFollowers : null,
        setupHint: !isProductionAuthorization
          ? "TikTok sandbox is for testing only; public follower KPIs require approved production OAuth."
          : !available
            ? "TikTok API is not yet synchronized or the last verified snapshot is stale."
            : "Official TikTok API statistics, captured at the time shown.",
      };
    }

    if (item.platform === "x") {
      const connection = connectionRows.find((row) => text(row.platform) === "x");
      const metadata = connection?.metadata as { environment?: unknown } | null | undefined;
      const staging = process.env.SITGURU_ISOLATED_STAGING === "true" && process.env.X_OAUTH_MODE === "staging";
      const expectedMode = staging ? "staging" : "production";
      const authorized = metadata?.environment === expectedMode;
      const entityId = staging ? STAGING_X_ENTITY_ID : OFFICIAL_X_ENTITY_ID;
      const verified = metricRows.find(
        (row) => text(row.entity_id) === entityId && text(row.platform) === "x",
      );
      const lastSyncedAt = authorized ? text(verified?.updated_at) || null : null;
      const age = lastSyncedAt ? Date.now() - Date.parse(lastSyncedAt) : NaN;
      const fresh = Boolean(verified && Number.isFinite(age) && age >= -5 * 60 * 1000 && age <= MAX_META_AGE_MS);
      const followers = fresh && authorized ? count(verified?.current_followers) : null;
      const baselineFollowers = fresh && authorized ? count(verified?.baseline_followers) : null;
      const available = text(connection?.status) === "connected" && followers != null;
      return {
        platform: "x",
        label: "X",
        status: !authorized || !verified ? "not_configured" : available ? "connected" : "error",
        accountLabel: authorized ? (staging ? "@SitGuruOfficial (staging)" : "@SitGuruOfficial") : null,
        lastSyncedAt,
        followers: available ? followers : null,
        baselineFollowers: available ? baselineFollowers : null,
        setupHint: !authorized
          ? "Official X OAuth is not authorized here. Isolated staging data is never production data."
          : !available
            ? "X follower data is stale or unavailable. A founder-approved, billable API sync is required."
            : staging
              ? "Verified X account snapshot in isolated staging; not included in public production KPIs."
              : "Verified official X API follower count, captured at the time shown.",
      };
    }

    if (item.platform === "linkedin") {
      const connection = connectionRows.find((row) => text(row.platform) === "linkedin");
      const metadata = connection?.metadata as { environment?: unknown; organization_id?: unknown } | null | undefined;
      const expiryAt = text(connection?.token_expires_at);
      const expiry = Date.parse(expiryAt);
      const valid = text(connection?.status) === "connected" &&
        metadata?.environment === "production" &&
        metadata.organization_id === "146968607" &&
        Number.isFinite(expiry) && expiry > Date.now() + 5 * 60 * 1000;
      const expired = text(connection?.status) === "connected" && Number.isFinite(expiry) && expiry <= Date.now() + 5 * 60 * 1000;
      const verified = metricRows.find(row => text(row.entity_id) === OFFICIAL_LINKEDIN_ENTITY_ID && text(row.platform) === "linkedin");
      const age = Date.now() - Date.parse(text(verified?.updated_at));
      const fresh = valid && process.env.LINKEDIN_ANALYTICS_SYNC_ENABLED === "true" && Number.isFinite(age) && age >= -5 * 60 * 1000 && age <= MAX_META_AGE_MS;
      const followers = fresh ? count(verified?.current_followers) : null;
      return {
        platform: "linkedin",
        label: "LinkedIn",
        status: valid ? "connected" : expired ? "error" : "not_configured",
        accountLabel: "SitGuru · Company Page 146968607",
        lastSyncedAt: fresh ? text(verified?.updated_at) || null : valid ? text(connection?.last_synced_at) || null : null,
        followers,
        baselineFollowers: followers !== null ? count(verified?.baseline_followers) : null,
        setupHint: valid
          ? followers !== null ? "Verified official LinkedIn follower count." : "Company Page authorized for posts; organic reporting awaits approved API access and founder reauthorization."
          : expired
            ? "LinkedIn OAuth authorization expired. The founder must reconnect the Company Page."
            : "Connect a LinkedIn developer app approved for Community Management API and authorize SitGuru's Company Page.",
      };
    }

    if (item.platform === "youtube") {
      const configured = youtubeConfigured();
      const verified = metricRows.find(row => text(row.entity_id) === OFFICIAL_YOUTUBE_ENTITY_ID && text(row.platform) === "youtube");
      const age = Date.now() - Date.parse(text(verified?.updated_at));
      const fresh = configured && Number.isFinite(age) && age >= -5 * 60 * 1000 && age <= MAX_META_AGE_MS;
      const followers = fresh ? count(verified?.current_followers) : null;
      return { platform: "youtube", label: "YouTube", status: followers !== null ? "connected" : configured && verified ? "error" : "not_configured",
        accountLabel: "@SitGuruOfficial", lastSyncedAt: fresh ? text(verified?.updated_at) : null, followers,
        baselineFollowers: followers !== null ? count(verified?.baseline_followers) : null,
        setupHint: followers !== null ? "Verified public YouTube subscriber count, rounded by YouTube." : "Official public subscriber statistics await configured Data API and a successful refresh." };
    }
    // Other platforms are not connected to official APIs in this phase.
    // Historical seed rows are explicitly excluded from verified follower KPIs.
    const conn = connectionRows.find(
      (row) => text(row.platform).toLowerCase() === item.platform,
    );
    const manual = metricRows.some(
      (row) =>
        text(row.entity_id) === "brand" &&
        text(row.platform) === item.platform,
    );
    const connectionStatus = text(conn?.status).toLowerCase();
    const status: SocialConnectorStatus["status"] =
      connectionStatus === "error"
        ? "error"
        : manual || connectionStatus === "manual"
          ? "manual"
          : "not_configured";

    return {
      platform: item.platform,
      label: item.label,
      status,
      accountLabel: text(conn?.account_label) || null,
      lastSyncedAt: text(conn?.last_synced_at) || null,
      followers: null,
      baselineFollowers: null,
      setupHint: "Official API not verified. Seeded and manual follower values are excluded.",
    };
  });
}
