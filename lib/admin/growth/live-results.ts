import { supabaseAdmin } from "@/lib/supabase/admin";
import { loadSocialConnectorStatus } from "@/lib/growth-center-v2/social-connectors";
import { SOCIAL_SOURCES,readCampaignTag } from "@/lib/growth-center-v2/campaign-tracking";
import {
  getGrowthHomeStats,
  listGrowthContent,
  listUpcomingGrowthEvents,
} from "@/lib/admin/growth/data";
import { loadInternSafeKpiSnapshot } from "@/lib/internship/intern-kpi-snapshot";
import { isoDaysAgo, type KpiTrend } from "@/lib/sitguru/kpi-trend";

const SOCIAL_ORDER = [
  "facebook",
  "instagram",
  "tiktok",
  "x",
  "youtube",
  "linkedin",
] as const;
type LiveSocialPlatform=typeof SOCIAL_ORDER[number];

const SOCIAL_LABELS: Record<LiveSocialPlatform, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  x: "X",
  youtube: "YouTube",
  linkedin: "LinkedIn",
};

export type LiveResultsData = {
  capturedAt: string;
  marketLabel: string;
  reviewCount: number;
  upcomingEvents: number;
  laterPosts: number;
  reach: number;
  reachThisWeek: number;
  posts: number;
  postsThisWeek: number;
  people: Array<{
    label: string;
    value: number;
    badge: string;
    tone: KpiTrend["tone"];
    baseline: string;
    impact: string;
    weekly: readonly [number, number];
    color: string;
  }>;
  social: Array<{
    label: string;
    value: number;
    badge: string;
    tone: KpiTrend["tone"];
    weekly: readonly [number, number];
    color: string;
    verifiedFollowers: number | null;
    verifiedFollowerDelta: number | null;
    verifiedStatus: "connected" | "manual" | "not_configured" | "error";
    approvalPending?: boolean;
    verifiedAt: string | null;
    accountLabel: string | null;
  }>;
  content: Array<{ title: string; detail: string; mark: string }>;
  weeklyNew: {
    petParents: readonly [number, number];
    gurus: readonly [number, number];
    ambassadors: readonly [number, number];
  };
};

function emptySocialWeek() {
  return {
    facebook: [0, 0] as [number, number],
    instagram: [0, 0] as [number, number],
    tiktok: [0, 0] as [number, number],
    x: [0, 0] as [number, number],
    youtube: [0, 0] as [number, number],
    linkedin: [0, 0] as [number, number],
  };
}

async function socialWeekCounts() {
  const counts = emptySocialWeek();
  const priorStart = isoDaysAgo(14);
  const thisStart = isoDaysAgo(7);
  const nowIso = new Date().toISOString();
  try {
    const sourceFilter=SOCIAL_SOURCES.map(source=>"source.ilike."+source).join(",");
    for(let offset=0;offset<16000;offset+=1000){
      const {data,error}=await supabaseAdmin.from("growth_campaign_events")
        .select("id,source,created_at").in("event_type",["page_view","visit"])
        .or(sourceFilter).gte("created_at",priorStart).lt("created_at",nowIso)
        .order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+999);
      if(error||!data) return counts;
      for(const row of data){
        const platform=readCampaignTag(key=>key==="source"?row.source:"")?.source;
        if(!platform||!SOCIAL_ORDER.includes(platform as LiveSocialPlatform))continue;
        const created=String(row.created_at||"");
        counts[platform as LiveSocialPlatform][created>=thisStart?1:0]+=1;
      }
      if(data.length<1000)break;
    }
  } catch {
    return counts;
  }
  return counts;
}

function weekBadge(count: number) {
  return count > 0 ? `+${count.toLocaleString("en-US")} this week` : "0 this week";
}

function inWeek(iso: string | null, start: string, end: string) {
  return Boolean(iso && iso >= start && iso < end);
}

export async function loadLiveResults(): Promise<LiveResultsData> {
  const nowIso = new Date().toISOString();
  const thisStart = isoDaysAgo(7);
  const [snapshot, stats, content, upcoming, socialWeeks, socialConnections] = await Promise.all([
    loadInternSafeKpiSnapshot(),
    getGrowthHomeStats(),
    listGrowthContent(),
    listUpcomingGrowthEvents(40),
    socialWeekCounts(),
    loadSocialConnectorStatus(),
  ]);

  const postsThisWeek = content.filter((item) =>
    inWeek(item.createdAt, thisStart, nowIso),
  ).length;
  const laterPosts = content.filter(
    (item) => item.plannedDate && item.plannedDate >= nowIso.slice(0, 10),
  ).length;

  const reachThisWeek = SOCIAL_ORDER.reduce(
    (sum, platform) => sum + socialWeeks[platform][1],
    0,
  );

  const reach = SOCIAL_ORDER.reduce(
    (sum, platform) =>
      sum + snapshot.social[platform].visits + snapshot.social[platform].scans,
    0,
  );

  return {
    capturedAt: snapshot.capturedAt,
    marketLabel: snapshot.marketLabel,
    reviewCount: stats.pendingReview,
    upcomingEvents: upcoming.length,
    laterPosts,
    reach,
    reachThisWeek,
    posts: content.length,
    postsThisWeek,
    people: [
      {
        label: "Pet Parents",
        value: snapshot.people.petParents,
        badge: weekBadge(stats.petParents),
        tone: stats.petParents > 0 ? "up" : "flat",
        baseline: "All SitGuru accounts",
        impact: `${stats.petParents.toLocaleString("en-US")} new this week`,
        weekly: [stats.petParents - stats.trends.petParents.delta, stats.petParents],
        color: "#22C55E",
      },
      {
        label: "Gurus",
        value: snapshot.people.gurus,
        badge: weekBadge(stats.gurus),
        tone: stats.gurus > 0 ? "up" : "flat",
        baseline: `${snapshot.people.bookableGurus.toLocaleString("en-US")} can take bookings`,
        impact: `${stats.gurus.toLocaleString("en-US")} new this week`,
        weekly: [stats.gurus - stats.trends.gurus.delta, stats.gurus],
        color: "#3B82F6",
      },
      {
        label: "Ambassadors",
        value: snapshot.people.ambassadors,
        badge: weekBadge(stats.ambassadors),
        tone: stats.ambassadors > 0 ? "up" : "flat",
        baseline: "Active ambassadors",
        impact: `${stats.ambassadors.toLocaleString("en-US")} new this week`,
        weekly: [
          stats.ambassadors - stats.trends.ambassadors.delta,
          stats.ambassadors,
        ],
        color: "#A855F7",
      },
    ],
    social: SOCIAL_ORDER.map((platform) => {
      const connector = socialConnections.find((item) => item.platform === platform);
      const verified =
        connector?.status === "connected" && connector.followers != null;
      const followers = verified ? connector.followers : null;
      const baseline = verified ? connector.baselineFollowers : null;
      return {
        label: SOCIAL_LABELS[platform],
        // Same first-party social page-view ledger as Social Intelligence, rolling 14 days.
        value: socialWeeks[platform][0]+socialWeeks[platform][1],
        badge: weekBadge(socialWeeks[platform][1]),
        tone: socialWeeks[platform][1] > 0 ? "up" : "flat",
        weekly: socialWeeks[platform],
        color:
          platform === "facebook"
            ? "#2563EB"
            : platform === "instagram"
              ? "#EC4899"
              : platform === "youtube"
                ? "#DC2626"
                : platform === "linkedin" ? "#0A66C2" : "#0F2744",
        verifiedFollowers: followers,
        verifiedFollowerDelta:
          followers != null && baseline != null ? followers - baseline : null,
        verifiedStatus: connector?.status || "not_configured",
        approvalPending: connector?.approvalPending === true,
        verifiedAt: connector?.lastSyncedAt || null,
        accountLabel: connector?.accountLabel || null,
      };
    }),
    content: content.slice(0, 3).map((item) => ({
      title: item.title,
      detail: [item.platform, item.status, item.plannedDate]
        .filter(Boolean)
        .join(" · "),
      mark: item.platform.slice(0, 2).toUpperCase() || "SG",
    })),
    weeklyNew: {
      petParents: [
        stats.petParents - stats.trends.petParents.delta,
        stats.petParents,
      ],
      gurus: [stats.gurus - stats.trends.gurus.delta, stats.gurus],
      ambassadors: [
        stats.ambassadors - stats.trends.ambassadors.delta,
        stats.ambassadors,
      ],
    },
  };
}
