"use client";

import { useState } from "react";
import { Camera, ExternalLink, MessageSquareText, Music2, RefreshCw, Video } from "lucide-react";
import type { SocialConnectorStatus } from "@/lib/growth-center-v2/types";
import type { MetaPublishedSync, SocialChannel, SocialPost } from "@/lib/social-intelligence/types";
import { channelConnectionPresentation, type AutoSyncEntry } from "@/lib/social-intelligence/sync-all-policy";
import ChannelStatusPill, { CHANNEL_CONNECTION_STYLES } from "./ChannelStatusPill";
import { youtubeImportPresentation } from "@/lib/social-intelligence/youtube-presentation";

const CHANNELS = [
  { id: "facebook", label: "Facebook", icon: MessageSquareText, tint: "border-[#DBEAFE] bg-[#EFF6FF]", iconTone: "bg-[#2563EB]", chip: "bg-[#2563EB]" },
  { id: "instagram", label: "Instagram", icon: Camera, tint: "border-[#F5D0FE] bg-[#FDF4FF]", iconTone: "bg-[#9333EA]", chip: "bg-[#9333EA]" },
  { id: "tiktok", label: "TikTok", icon: Music2, tint: "border-[#D7F5EE] bg-[#F0FDFA]", iconTone: "bg-[#102D38]", chip: "bg-[#102D38]" },
  { id: "x", label: "X", icon: null, tint: "border-slate-200 bg-[#F8FAFC]", iconTone: "bg-[#111827]", chip: "bg-[#111827]" },
  { id: "youtube", label: "YouTube", icon: Video, tint: "border-[#FECACA] bg-[#FFF5F5]", iconTone: "bg-[#DC2626]", chip: "bg-[#DC2626]" },
  { id: "linkedin", label: "LinkedIn", icon: null, tint: "border-[#BFDBFE] bg-[#EFF6FF]", iconTone: "bg-[#0A66C2]", chip: "bg-[#0A66C2]" },
] as const;

function compact(value: number | null) {
  return value == null ? "—" : value.toLocaleString("en-US");
}

function postStatus(
  channel: SocialChannel,
  sync: MetaPublishedSync[],
  connections: SocialConnectorStatus[],
  count: number,
  autoSync: AutoSyncEntry[],
): { text: string; tone: "good" | "warning" | "neutral"; detail: string } {
  if (channel === "facebook" || channel === "instagram") {
    const state = sync.find((entry) => entry.platform === channel);
    if (state?.status === "success") return {
      text: "Meta imported", tone: "good", detail: "Official Meta posts imported. Counts are limited to the selected period.",
    };
    if (state?.status === "error") return {
      text: "Import needs access", tone: "warning",
      detail: "A recent Meta post import failed. Follower access does not guarantee Page or media post permissions.",
    };
    return {
      text: state?.status === "attempted" ? "Import attempted" : "Awaiting import",
      tone: "neutral", detail: "Use Sync Meta posts when official post permissions are available.",
    };
  }

  const auto = autoSync.find((entry) => entry.platform === channel);
  if (channel === "youtube") return youtubeImportPresentation(auto, count);
  if (channel === "x" && auto?.status === "error") return {
    text: "Import needs review", tone: "warning", detail: auto.note,
  };
  if (channel === "x" && auto?.status === "synced" && auto.posts !== null) return {
    text: "X imported", tone: "good", detail: "Official posts and available engagement metrics imported. Up to 10 recent original posts refreshed daily; counts reflect the selected period.",
  };
  if (channel === "x" && auto?.status === "partial") return {
    text: "Partial X sync", tone: "warning", detail: auto.note,
  };
  if (channel === "tiktok" && auto?.status === "sandbox_only") return {
    text: "Sandbox only", tone: "warning",
    detail: "The official @sitguruofficial account is linked in testing mode. Production API approval and video.list are required to import its real published videos.",
  };
  if (channel === "tiktok" && auto?.status === "needs_connection") return {
    text: "Connect production", tone: "warning",
    detail: "Reconnect the official TikTok account using approved production OAuth; sandbox statistics do not appear as production KPIs.",
  };
  const connector = connections.find((entry) => entry.platform === channel);
  if (count > 0) return {
    text: "Posts cataloged", tone: "good",
    detail: "Published SitGuru content is recorded. Individual provider metrics appear only when verified.",
  };
  if (channel === "linkedin" && connector?.status === "connected") return {
    text: "Page authorized", tone: "good",
    detail: "SitGuru LinkedIn Company Page is authorized. Use Sync LinkedIn to import official posts; performance insights require additional approved API data.",
  };
  if (connector?.status === "connected") return {
    text: "Account metrics live", tone: "neutral",
    detail: "Account-level connection is available, but no published posts are cataloged for this period.",
  };
  if (connector?.status === "error") return {
    text: "Connection needs review", tone: "warning",
    detail: "Connection data is unavailable or stale. Post importing is not verified.",
  };
  if (channel === "linkedin") return {
    text: "Connect LinkedIn", tone: "neutral",
    detail: "LinkedIn Company Page authorization and approved Community Management API access are required for official imports.",
  };
  if (connector?.status === "manual") return {
    text: "Manual reporting", tone: "neutral",
    detail: "Only manually recorded activity is available. Post-level provider import is not verified.",
  };
  return {
    text: "Post import unavailable", tone: "neutral",
    detail: "This channel stays visible. Verified published links will appear when they are recorded.",
  };
}

export default function MetaPublishedContentPanel({
  posts, sync, connections, autoSync, publishedChannelCounts, selectedPlatform,
  canRefresh, canManageLinkedIn, refreshing, feedback, onRefresh, onSelectPlatform, onOpen,
}: {
  posts: SocialPost[];
  sync: MetaPublishedSync[];
  connections: SocialConnectorStatus[];
  autoSync: AutoSyncEntry[];
  publishedChannelCounts: Record<SocialChannel, number>;
  selectedPlatform: string;
  canRefresh: boolean;
  canManageLinkedIn: boolean;
  refreshing: boolean;
  feedback: string | null;
  onRefresh: () => void;
  onSelectPlatform: (platform: SocialChannel | "all") => void;
  onOpen: (id: string) => void;
}) {
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const linkedInConnected = connections.some((entry) => entry.platform === "linkedin" && entry.status === "connected");
  const tikTokSync = autoSync.find((item) => item.platform === "tiktok");
  const latest = [...posts]
    .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""))
    .slice(0, 9);
  const channelById = (channel: SocialChannel) =>
    CHANNELS.find((definition) => definition.id === channel) || CHANNELS[0];

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-[#DBEAFE] bg-white shadow-[0_10px_32px_rgba(15,39,68,0.07)]"
      aria-label="Published content across all official SitGuru social channels">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DBEAFE] bg-gradient-to-r from-[#EFF6FF] via-white to-[#FDF2F8] px-4 py-4 sm:px-5">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#2563EB]">SitGuru Social Studio · Official social channels</p>
          <h2 className="mt-1 text-xl font-black text-[#0F2744] sm:text-2xl">Recently published across SitGuru social media</h2>
          <p className="mt-1 max-w-3xl text-xs font-medium leading-5 text-slate-600">
            Facebook, Instagram, TikTok, X, YouTube and LinkedIn in one view. See imported official posts and published Content Studio links,
            with each channel&apos;s actual connection and post-data status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canRefresh ? (
            <button type="button" onClick={onRefresh} disabled={refreshing}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-wait disabled:opacity-60">
              <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
              {refreshing ? "Checking all six socials…" : "Sync All Socials"}
            </button>
          ) : null}
          {canManageLinkedIn && (!linkedInConnected || connections.find(entry => entry.platform === "linkedin")?.followers == null) ? (
            <a href="/api/integrations/linkedin/start"
              className="inline-flex min-h-11 items-center rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs font-black text-[#0A66C2] transition hover:bg-[#DBEAFE]">
              {linkedInConnected ? "Authorize LinkedIn analytics" : "Connect LinkedIn"}
            </a>
          ) : null}
          {canManageLinkedIn && (tikTokSync?.status === "sandbox_only" || tikTokSync?.status === "needs_connection") ? (
            <a href="https://developers.tiktok.com/" target="_blank" rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-[#0F2744] transition hover:bg-slate-50">
              TikTok production setup <ExternalLink size={14} aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
      {!linkedInConnected && canManageLinkedIn ? (
        <div className="border-b border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs font-semibold leading-5 text-[#0F2744] sm:px-5">
          <strong>LinkedIn API authorization pending:</strong> SitGuru&apos;s Company Page and OAuth redirect are configured.
          The submitted Community Management API application must be approved and the organization-read scope granted before
          you select Connect LinkedIn. Automatic checks will mark LinkedIn as awaiting approval instead of inventing metrics.
          <a href="https://www.linkedin.com/developers/apps" target="_blank" rel="noopener noreferrer"
            className="ml-2 font-black text-[#0A66C2] underline underline-offset-2">Open LinkedIn Developer Portal</a>
        </div>
      ) : null}
      <p className="border-b border-slate-100 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-slate-600 sm:px-5">
        Automatically checks all six networks hourly. Only authorized, available provider data is imported.
        TikTok sandbox data is excluded; X uses a separate founder-approved daily usage budget when enabled. Shared refreshes never spend X credits.
      </p>
      <div className="grid gap-2 border-b border-slate-100 bg-white p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 sm:px-5">
        {CHANNELS.map((platform) => {
          const channel = platform.id;
          const count = publishedChannelCounts[channel] ?? 0;
          const status = postStatus(channel, sync, connections, count, autoSync);
          const lastCheck = autoSync.find((item) => item.platform === channel);
          const connector = connections.find((item) => item.platform === channel);
          const connection = channelConnectionPresentation(connector?.status || "not_configured", lastCheck?.status, connector?.approvalPending);
          // Each published-content pill describes import status, not just account authorization.
          const tone = status.tone === "good" ? "green" : connection.tone === "red" || lastCheck?.status === "error" || status.text === "Import needs access" || status.text === "Import needs review" ? "red" : "amber";
          const style = CHANNEL_CONNECTION_STYLES[tone];
          const importUnavailable = channel === "youtube"
            ? youtubeImportPresentation(lastCheck, count).importUnavailable
            : count === 0 && channel !== "facebook" && channel !== "instagram" && status.text !== "Posts cataloged" && status.text !== "X imported";
          const Icon = platform.icon;
          const selected = selectedPlatform === channel;
          return (
            <button type="button" key={channel} onClick={() => onSelectPlatform(selected ? "all" : channel)}
              aria-pressed={selected}
              aria-label={platform.label + ": " + (importUnavailable ? "post import not yet available" : count + " published posts in selected period") + ". " + status.text + ". Filter to " + platform.label}
              className={[
                "flex min-w-0 flex-col items-start gap-2 rounded-xl border p-3 text-left transition hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]",
                style.card, style.interactive, selected ? "ring-2 ring-[#2563EB]" : "",
              ].join(" ")}>
              <div className="flex w-full min-w-0 items-center gap-2.5">
                <div className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white " + platform.iconTone}>
                  {Icon ? <Icon size={19} aria-hidden="true" /> : <span className="text-sm font-black" aria-hidden="true">{channel === "linkedin" ? "in" : "𝕏"}</span>}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-[#0F2744]">{platform.label}</p>
                  <p className="text-xs font-semibold text-slate-600">
                    {importUnavailable ? (channel === "youtube" ? "— videos not imported" : "— posts not imported") : count + " " + (channel === "youtube" ? (count === 1 ? "video" : "videos") : (count === 1 ? "post" : "posts")) + " in period"}
                  </p>
                </div>
              </div>
              <ChannelStatusPill tone={tone} label={status.text} />
              <p className="text-[11px] leading-4 text-slate-600">{status.detail}</p>
              {lastCheck?.checkedAt ? (
                <p className="text-[10px] font-semibold leading-4 text-slate-500">
                  Auto-check: {lastCheck.status.replaceAll("_", " ")}
                  {lastCheck.lastSuccessAt ? " · Last verified: " + lastCheck.lastSuccessAt.slice(0, 16).replace("T", " ") + " UTC" : ""}
                </p>
              ) : null}
              <span className="mt-auto text-xs font-black text-[#2563EB]">{selected ? "Show all networks" : "View channel posts"}</span>
            </button>
          );
        })}
      </div>
      {feedback ? (
        <p role="status" className="mx-4 mt-4 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3 text-xs font-semibold text-[#0F2744] sm:mx-5">
          {feedback}
        </p>
      ) : null}
      {latest.length ? (
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3 sm:p-5">
          {latest.map((post) => {
            const platform = channelById(post.channel);
            const Icon = platform.icon;
            return (
              <article key={post.id} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_6px_20px_rgba(15,39,68,0.045)]">
                <div className={"relative h-32 overflow-hidden bg-gradient-to-br from-white to-slate-100 " + platform.tint}>
                  {post.thumbnailUrl?.startsWith("https://") ? (
                    <img src={post.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer"
                      className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      {Icon ? <Icon className="text-[#0F2744]" size={38} aria-hidden="true" /> : <span className="text-4xl font-black" aria-hidden="true">{post.channel === "linkedin" ? "in" : "𝕏"}</span>}
                    </div>
                  )}
                  <span className={"absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-black text-white shadow-sm " + platform.chip}>
                    {platform.label}
                  </span>
                </div>
                <div className="space-y-3 p-4">
                  <h3 className="line-clamp-2 min-h-10 text-sm font-black text-[#0F2744]">{post.title}</h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString("en-US", {
                      month: "short", day: "numeric", year: "numeric",
                    }) : "Date unavailable"}
                  </p>
                  <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-xs font-bold text-[#0F2744]">
                    <span className="inline-flex items-center gap-1"><Video size={13} aria-hidden="true" /> {(post.channel === "linkedin" || post.channel === "x") ? compact(post.metrics.impressions ?? null) + " impressions" : compact(post.metrics.views) + " views"}</span>
                    <span>{compact(post.metrics.likes)} likes</span>
                    <span>{compact(post.metrics.comments)} comments</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button"
                      onClick={() => setExpandedPostId((current) => current === post.id ? null : post.id)}
                      aria-expanded={expandedPostId === post.id}
                      aria-controls={"sitguru-post-insights-" + post.id}
                      className="inline-flex min-h-10 items-center rounded-xl border border-[#D1EADD] bg-[#F0FDF4] px-3 py-2 text-xs font-black text-[#0D5C3A] hover:bg-[#DCFCE7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D5C3A]">
                      {expandedPostId === post.id ? "Hide insights" : "View insights"}
                    </button>
                    {post.publishedUrl.startsWith("https://") ? (
                      <a href={post.publishedUrl} target="_blank" rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-[#EEF2F6] px-3 py-2 text-xs font-bold text-[#0F2744] hover:bg-[#DBEAFE]">
                        Open post <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                  {expandedPostId === post.id ? (
                    <section id={"sitguru-post-insights-" + post.id}
                      aria-label={platform.label + " post insights"}
                      className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                      <div>
                        <p className="text-xs font-black text-[#0F2744]">Verified post insights</p>
                        <p className="mt-1 text-[11px] leading-4 text-slate-600">
                          {post.metrics.capturedAt
                            ? "Provider snapshot: " + new Date(post.metrics.capturedAt).toLocaleString("en-US")
                            : "No provider metrics have been captured for this post yet."}
                        </p>
                      </div>
                      <dl className="grid grid-cols-2 gap-2">
                        {([
                          ...(post.channel === "x" ? [["Impressions", post.metrics.impressions ?? null]] as const : [["Views", post.metrics.views]] as const),
                          ...(post.channel === "linkedin" ? [["Impressions", post.metrics.impressions ?? null], ["Unique impressions", post.metrics.uniqueImpressions ?? null], ["LinkedIn clicks", post.metrics.providerClicks ?? null]] as const : []),
                          ["Reach", post.metrics.reach],
                          ["Likes", post.metrics.likes],
                          [post.channel === "x" ? "Replies" : "Comments", post.metrics.comments],
                          [post.channel === "x" ? "Reposts" : "Shares", post.metrics.shares],
                          [post.channel === "x" ? "Bookmarks" : "Saves", post.metrics.saves],
                          ["Follows", post.metrics.follows],
                        ] as const).map(([label, value]) => (
                          <div key={label} className="rounded-lg border border-emerald-100 bg-white px-2.5 py-2">
                            <dt className="text-[11px] font-semibold text-slate-600">{label}</dt>
                            <dd className="text-sm font-black tabular-nums text-[#0F2744]">
                              {value === null ? "Unavailable" : value.toLocaleString("en-US")}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <p className="text-[11px] leading-4 text-slate-600">
                        Unavailable means the connected provider did not supply a verified value. It does not mean zero.
                        Views and reach are different metrics, and platform numbers are not SitGuru bookings.
                      </p>
                      <button type="button" onClick={() => onOpen(post.id)}
                        className="inline-flex min-h-10 items-center rounded-lg border border-[#CFE5D7] bg-white px-3 py-2 text-xs font-black text-[#0D5C3A] hover:bg-[#DCFCE7]">
                        Open detailed report <ExternalLink size={13} className="ml-1" aria-hidden="true" />
                      </button>
                    </section>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="p-5 sm:p-7">
          <p className="text-sm font-black text-[#0F2744]">No published posts cataloged for these filters yet.</p>
          <p className="mt-1 text-sm text-slate-600">
            Select All networks or choose 365 days to explore older posts. Sync All Socials checks authorized providers; X is refreshed independently under its approved daily budget when enabled.
          </p>
        </div>
      )}
      <p className="border-t border-slate-100 bg-[#F8FAFC] px-4 py-3 text-xs font-medium leading-5 text-slate-600 sm:px-5">
        YouTube Data API imports public videos, subscriber counts, views, likes and comments when available. Private analytics such as watch time require separate authorization. Meta sync covers Facebook and Instagram; X impressions, likes, replies, reposts and bookmarks appear only after a verified daily import. TikTok production video access and LinkedIn organization analytics require authorized provider access. A dash means a metric is unavailable. Content authorship is attributed only when linked to an approved SitGuru Content Studio record.
      </p>
    </section>
  );
}
