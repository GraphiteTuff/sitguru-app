import type { SocialConnectorStatus } from "@/lib/growth-center-v2/types";
import type { AutoSyncEntry } from "./sync-all-policy";

export const SOCIAL_CHANNELS = ["facebook", "instagram", "tiktok", "x", "youtube", "linkedin"] as const;
export type SocialChannel = (typeof SOCIAL_CHANNELS)[number];
export const SOCIAL_LABELS: Record<SocialChannel, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  x: "X",
  youtube: "YouTube",
  linkedin: "LinkedIn",
};
export type ImpactCounts = {
  pageViews: number;
  linkClicks: number;
  signupEvents: number;
  bookingEvents: number;
  paidBookings: number | null;
  netRevenueCents: number | null;
};
export type PostMetrics = {
  impressions?: number | null;
  uniqueImpressions?: number | null;
  providerClicks?: number | null;
  engagementRate?: number | null;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  follows: number | null;
  hookRate: number | null;
  averageWatchSeconds: number | null;
  capturedAt: string | null;
  source: string | null;
};
export type SocialPost = {
  id: string;
  channel: SocialChannel;
  title: string;
  publishedUrl: string;
  thumbnailUrl: string | null;
  publishedAt: string | null;
  campaignSlug: string;
  trackingKey: string;
  studioContentId: string | null;
  metrics: PostMetrics;
  impact: ImpactCounts;
  daily: Array<{ date: string; views: number | null }>;
};
export type MetaPublishedSync = {
  platform: "facebook" | "instagram";
  status: "never" | "attempted" | "success" | "error";
  importedPosts: number;
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
};

export type SocialIntelligenceSnapshot = {
  capturedAt: string;
  rangeLabel: string;
  preset: string;
  platform: string;
  audience: string;
  campaign: string;
  total: ImpactCounts;
  prior: ImpactCounts;
  postViews: number | null;
  postEngagements: number | null;
  postMetricsAt: string | null;
  sourceCoverage: {
    eventsLoaded: number;
    truncated: boolean;
    matchedPostEvents: number;
    bookingAttributionComplete: boolean;
  };
  daily: Array<{ date: string; pageViews: number; linkClicks: number; signupEvents: number; bookingEvents: number }>;
  channels: Array<{ channel: SocialChannel; impact: ImpactCounts; followers: number | null; status: SocialConnectorStatus["status"]; lastSyncedAt: string | null }>;
  campaigns: Array<{ slug: string; label: string; channel: string; impact: ImpactCounts }>;
  posts: SocialPost[];
  /** Published official imports or Content Studio links within the selected period,
   * scoped to the current viewer; independent of the selected platform filter. */
  publishedChannelCounts: Record<SocialChannel, number>;
  connections: SocialConnectorStatus[];
  metaSync: MetaPublishedSync[];
  autoSync: AutoSyncEntry[];
  notices: string[];
};
