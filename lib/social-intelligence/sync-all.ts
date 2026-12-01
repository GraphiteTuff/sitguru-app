/**
 * SitGuru unified six-network sync. Server only; all results are provider-sourced.
 * The shared button and hourly Cron never call X's billable API.
 * TikTok sandbox metrics never enter production follower/post reporting.
 */
import { supabaseAdmin } from "@/lib/supabase/admin";
import { syncOfficialMetaPosts } from "./meta-post-sync";
import { syncProviderPosts } from "./provider-sync";
import { syncAuthorizedTikTok } from "@/lib/tiktok/social-analytics";
import {
  OFFICIAL_NETWORKS, eligibilityFor, shouldThrottleSync,
  type AutoSyncEntry, type AutoSyncReadiness,
} from "./sync-all-policy";
import type { SocialChannel } from "./types";

type Row = Record<string, unknown>;
const text = (value: unknown) => typeof value === "string" ? value : "";
const scopes = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
const count = (value: unknown): number | null =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;

export async function synchronizeAllSocials(mode: "manual" | "scheduled"): Promise<{
  checkedAt: string; mode: "manual" | "scheduled";
  results: AutoSyncEntry[]; errors: number; synced: number;
}> {
  const checkedAt = new Date().toISOString();
  const now = Date.now();
  const [storedCredentials, storedChecks] = await Promise.all([
    supabaseAdmin.from("growth_social_connections")
      .select("platform,status,metadata,scopes,token_ciphertext,token_expires_at")
      .in("platform", ["tiktok", "linkedin"]),
    supabaseAdmin.from("growth_social_auto_sync_status")
      .select("platform,status,posts,metric_snapshots,last_attempt_at,last_success_at"),
  ]);
  if (storedCredentials.error || storedChecks.error) {
    throw new Error("Social auto-sync authorization or operational status storage is unavailable.");
  }
  const credentials = (storedCredentials.data || []) as Row[];
  const priorRows = (storedChecks.data || []) as Row[];
  const credential = (platform: string) => credentials.find((row) => text(row.platform) === platform);
  const previous = (platform: string) => priorRows.find((row) => text(row.platform) === platform);
  const tiktok = credential("tiktok");
  const linkedin = credential("linkedin");
  const tiktokMeta = tiktok?.metadata as Row | undefined;
  const linkedinMeta = linkedin?.metadata as Row | undefined;
  const expectedTikTokOpenId = process.env.TIKTOK_EXPECTED_OPEN_ID?.trim() || "";
  const tiktokMode = text(tiktokMeta?.environment) === "sandbox"
    ? "sandbox" : process.env.TIKTOK_OAUTH_MODE || null;
  const ready: AutoSyncReadiness = {
    metaEnabled: process.env.META_SOCIAL_SYNC_ENABLED === "true",
    tiktokEnabled: process.env.TIKTOK_SOCIAL_SYNC_ENABLED === "true",
    tiktokEnvironment: tiktokMode,
    tiktokConnected: Boolean(
      expectedTikTokOpenId &&
      text(tiktok?.status) === "connected" &&
      text(tiktokMeta?.environment) === "production" &&
      text(tiktokMeta?.open_id) === expectedTikTokOpenId &&
      text(tiktok?.token_ciphertext)
    ),
    tiktokScopes: scopes(tiktok?.scopes),
    linkedinEnabled: process.env.LINKEDIN_SOCIAL_SYNC_ENABLED === "true",
    linkedinConnected: Boolean(
      text(linkedin?.status) === "connected" &&
      text(linkedinMeta?.environment) === "production" &&
      text(linkedinMeta?.organization_id) === "146968607" &&
      text(linkedin?.token_ciphertext)
    ),
  };

  const results = new Map<SocialChannel, AutoSyncEntry>();
  const attempted = new Set<SocialChannel>();
  const record = (platform: SocialChannel, status: AutoSyncEntry["status"], note: string,
    posts: number | null = null, metricSnapshots: number | null = null) => {
    const lastSuccessAt = status === "synced" || status === "partial"
      ? checkedAt : text(previous(platform)?.last_success_at) || null;
    results.set(platform, {
      platform, status, note, posts, metricSnapshots, checkedAt, lastSuccessAt,
    });
  };
  for (const platform of OFFICIAL_NETWORKS) {
    const eligibility = eligibilityFor(platform, ready);
    if (eligibility.action === "skip") {
      record(platform, eligibility.status, eligibility.note);
      continue;
    }
    const prior = previous(platform);
    const elapsed = shouldThrottleSync(text(prior?.last_attempt_at), now);
    if (elapsed && ["synced", "partial", "recent"].includes(text(prior?.status))) {
      record(platform, "recent", "Recently refreshed; retaining verified data and respecting API limits.",
        count(prior?.posts), count(prior?.metric_snapshots));
    } else {
      attempted.add(platform);
    }
  }

  const work: Promise<void>[] = [];
  if (attempted.has("facebook") || attempted.has("instagram")) {
    work.push((async () => {
      try {
        const data = await syncOfficialMetaPosts({ automated: mode === "scheduled" });
        for (const platform of ["facebook", "instagram"] as const) {
          if (!attempted.has(platform)) continue;
          const item = data.results.find((row) => row.platform === platform);
          if (!item) record(platform, "error", "Meta returned no verified post-import result.");
          else record(platform,
            item.status === "imported" ? "synced" : item.status === "recent" ? "recent" : "error",
            item.note, item.posts, null);
        }
      } catch {
        for (const platform of ["facebook", "instagram"] as const) {
          if (attempted.has(platform)) record(platform, "error",
            "Meta posts could not be refreshed. Existing verified posts remain available.");
        }
      }
    })());
  }
  if (attempted.has("tiktok")) {
    work.push((async () => {
      try {
        await syncAuthorizedTikTok();
        if (!ready.tiktokScopes.includes("video.list")) {
          record("tiktok", "partial",
            "Production TikTok account metrics refreshed. Add approved video.list permission and reconnect @sitguruofficial to import videos.");
          return;
        }
        try {
          const posts = await syncProviderPosts("tiktok");
          record("tiktok", posts.status === "imported" ? "synced" : "partial",
            posts.status === "imported" ? "Official @sitguruofficial account metrics and videos refreshed." : posts.note,
            posts.posts, posts.metricSnapshots);
        } catch {
          record("tiktok", "partial",
            "TikTok account metrics refreshed, but video importing could not complete. Verify Display API and video.list access.");
        }
      } catch {
        record("tiktok", "error",
          "TikTok production authorization or account statistics sync failed. Verify account permissions and reconnect.");
      }
    })());
  }
  if (attempted.has("linkedin")) {
    work.push((async () => {
      try {
        const imported = await syncProviderPosts("linkedin");
        record("linkedin", imported.status === "imported" ? "synced" : "error",
          imported.status === "imported"
            ? "Verified SitGuru LinkedIn Company Page posts imported; analytics require additional API access."
            : imported.note,
          imported.posts, imported.metricSnapshots);
      } catch {
        record("linkedin", "error",
          "LinkedIn post import failed. Check approved Community Management API scopes or reauthorize the Company Page.");
      }
    })());
  }

  await Promise.all(work);
  const ordered = OFFICIAL_NETWORKS.map((platform) => results.get(platform) ?? {
    platform, status: "error" as const, posts: null, metricSnapshots: null,
    checkedAt, lastSuccessAt: text(previous(platform)?.last_success_at) || null,
    note: "No verified provider response was returned.",
  });
  // Persist a safe record for all channels. No provider credential material or
  // raw third-party error bodies are stored here.
  const saved = await Promise.allSettled(ordered.map((item) =>
    supabaseAdmin.from("growth_social_auto_sync_status").upsert({
      platform: item.platform,
      status: item.status,
      posts: item.posts,
      metric_snapshots: item.metricSnapshots,
      note: item.note,
      last_attempt_at: attempted.has(item.platform)
        ? checkedAt : text(previous(item.platform)?.last_attempt_at) || null,
      last_success_at: item.lastSuccessAt,
      updated_at: checkedAt,
    }, { onConflict: "platform" })
  ));
  if (saved.some((entry) => entry.status === "rejected" ||
    (entry.status === "fulfilled" && entry.value.error))) {
    // Return only safe aggregate results; a missing status write is never a
    // reason to repeat API calls immediately.
    console.warn("One or more SitGuru social auto-sync status writes were unavailable.");
  }
  return {
    checkedAt, mode, results: ordered,
    errors: ordered.filter((item) => item.status === "error").length,
    synced: ordered.filter((item) => item.status === "synced" || item.status === "partial").length,
  };
}
