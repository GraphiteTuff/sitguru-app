/**
 * One truthful refresh policy for all six official SitGuru channels.
 * Unsupported APIs never become fabricated data, and X's metered API
 * is deliberately excluded from the shared button and scheduled cron.
 */
import { SOCIAL_CHANNELS, type SocialChannel } from "./types";

export const OFFICIAL_NETWORKS: readonly SocialChannel[] = SOCIAL_CHANNELS;
export type AutoSyncStatus =
  | "synced" | "recent" | "partial" | "needs_connection"
  | "needs_approval" | "sandbox_only" | "manual_paid"
  | "not_available" | "disabled" | "error";
export type AutoSyncEntry = {
  platform: SocialChannel;
  status: AutoSyncStatus;
  posts: number | null;
  metricSnapshots: number | null;
  note: string;
  checkedAt: string | null;
  lastSuccessAt: string | null;
};
export type AutoSyncReadiness = {
  metaEnabled: boolean;
  tiktokEnabled: boolean;
  tiktokEnvironment: string | null;
  tiktokConnected: boolean;
  tiktokScopes: string[];
  linkedinEnabled: boolean;
  linkedinConnected: boolean;
  youtubeConfigured?: boolean;
};
export type AutoSyncEligibility = { action: "sync" | "skip"; status: AutoSyncStatus; note: string };

export function eligibilityFor(
  platform: SocialChannel,
  state: AutoSyncReadiness,
): AutoSyncEligibility {
  if (platform === "facebook" || platform === "instagram") {
    return state.metaEnabled
      ? { action: "sync", status: "synced", note: "Meta posts and permitted insights are eligible for automatic importing." }
      : { action: "skip", status: "disabled", note: "Meta automatic import is not enabled." };
  }
  if (platform === "tiktok") {
    if (!state.tiktokEnabled) return { action: "skip", status: "disabled", note: "TikTok automatic sync is disabled." };
    if (state.tiktokEnvironment !== "production") return {
      action: "skip", status: "sandbox_only",
      note: "TikTok is sandbox-authorized, not production-authorized. Approve production OAuth and video.list to import @sitguruofficial videos.",
    };
    if (!state.tiktokConnected) return { action: "skip", status: "needs_connection", note: "Connect the official @sitguruofficial account in production." };
    if (!state.tiktokScopes.includes("user.info.stats")) return {
      action: "skip", status: "needs_approval", note: "TikTok must authorize account statistics before automatic syncing.",
    };
    return { action: "sync", status: "synced", note: "TikTok production account is eligible; videos additionally require video.list." };
  }
  if (platform === "linkedin") {
    if (!state.linkedinEnabled || !state.linkedinConnected) return {
      action: "skip", status: "needs_approval",
      note: "Await LinkedIn Community Management API access and founder authorization for SitGuru Company Page 146968607.",
    };
    return { action: "sync", status: "synced", note: "Official SitGuru LinkedIn Company Page is authorized for read-only post import." };
  }
  if (platform === "x") return {
    action: "skip", status: "manual_paid",
    note: "X uses a billable API. Automatic X requests are disabled until the founder authorizes a usage budget.",
  };
  return state.youtubeConfigured
    ? { action: "sync", status: "synced", note: "Pinned YouTube public channel is eligible for Data API import." }
    : { action: "skip", status: "needs_connection", note: "YouTube requires the official channel ID and a restricted Data API key. No metrics are estimated." };
}

export function shouldThrottleSync(
  lastAttemptAt: string | null | undefined,
  now = Date.now(),
  cooldownMs = 3 * 60 * 1000,
): boolean {
  const parsed = lastAttemptAt ? Date.parse(lastAttemptAt) : NaN;
  return Number.isFinite(parsed) && parsed <= now && now - parsed < cooldownMs;
}

/** Account connection colors are distinct from post-import and analytics availability. */
export function channelConnectionPresentation(
  status: "connected" | "manual" | "not_configured" | "error",
  syncStatus?: AutoSyncStatus,
  approvalPending = false,
): { tone: "green" | "amber" | "red"; label: string } {
  if (status === "connected") return { tone: "green", label: "Connected" };
  // Stale/failed official data needs attention; never mislabel it as ready.
  if (status === "error") return { tone: "red", label: "Connection error" };
  if (approvalPending || syncStatus === "needs_approval" || syncStatus === "sandbox_only") {
    return { tone: "amber", label: "Pending approval" };
  }
  if (status === "manual") return { tone: "amber", label: "Pending verification" };
  return { tone: "red", label: "Not connected" };
}
