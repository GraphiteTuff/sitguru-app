/** Ava-facing Manager Portal — not Intern Portal, not Admin HQ identity. */

import { MANAGER_ROUTES } from "@/lib/admin/growth/manager-routes";

export const MANAGER_PORTAL_BRAND = {
  kicker: "Social Media & Community Growth Manager",
  title: "My Manager Portal",
  deskTitle: "Manager's Desk",
  growthTitle: "Growth Home",
  homePath: MANAGER_ROUTES.home,
  deskPath: MANAGER_ROUTES.desk,
  growthPath: MANAGER_ROUTES.growth,
  campaignsPath: MANAGER_ROUTES.campaigns,
  teamPath: MANAGER_ROUTES.team,
  assignmentsPath: MANAGER_ROUTES.assignments,
  checkInsPath: MANAGER_ROUTES.checkIns,
  milestonesPath: MANAGER_ROUTES.milestones,
  messagesPath: MANAGER_ROUTES.messages,
  resultsPath: MANAGER_ROUTES.results,
  calendarPath: MANAGER_ROUTES.calendar,
  metricsPath: MANAGER_ROUTES.metrics,
  reportsPath: MANAGER_ROUTES.reports,
  toolkitPath: MANAGER_ROUTES.toolkit,
  trainingPath: MANAGER_ROUTES.training,
  resourcesPath: MANAGER_ROUTES.resources,
  helpPath: MANAGER_ROUTES.help,
  settingsPath: MANAGER_ROUTES.settings,
  adminGrowthPath: "/admin/growth",
  tagline: "People grow. Pets bring us together.",
  heroLine: "Same people. Happier pets. Bigger impact.",
} as const;

/**
 * Desktop sidebar — light chrome + SitGuru green active.
 * Peers intern menu where Ava needs the same one-click surfaces.
 */
export const MANAGER_PORTAL_SIDEBAR = [
  { href: MANAGER_ROUTES.home, label: "Overview", match: "exact" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.growth, label: "Growth Home", match: "growth-home" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.insights, label: "Insights", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.growthIntelligence, label: "Growth Intelligence", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.creators, label: "Creator Network", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.campusGrowth, label: "Campus Growth", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.marketDensity, label: "Market Density", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.myTime, label: "My Weekly Hours", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.payments, label: "My Payments", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.messages, label: "Messaging", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.announcements, label: "Announcements", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.results, label: "Live Results", match: "prefix" as const, group: "My Manager Portal" },
  { href: "/manager/pack-crm", label: "Pack Relationship Center", match: "prefix" as const, group: "My Manager Portal" },
  { href: "/manager/pack-followups", label: "Pack Follow-Ups", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.calendar, label: "Calendar", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.metrics, label: "Metrics", match: "prefix" as const, group: "My Manager Portal" },
  { href: "/manager/metrics?view=social-intelligence", label: "Social Intelligence", match: "exact" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.aiSearchIntelligence, label: "AI Search Intelligence", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.reports, label: "Business Growth Report", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.toolkit, label: "Manager Toolkit", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.training, label: "Training", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.resources, label: "Resources", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.help, label: "Help", match: "prefix" as const, group: "My Manager Portal" },
  { href: "/manager/intern-help", label: "Intern Success Center", match: "prefix" as const, group: "My Manager Portal" },
  { href: MANAGER_ROUTES.weeklyWork, label: "My Weekly Work", match: "prefix" as const, group: "My Growth Work" },
  { href: "/social-studio", label: "Social Studio", match: "prefix" as const, group: "My Growth Work" },
  { href: MANAGER_ROUTES.campaignsContent, label: "Content Studio", match: "prefix" as const, group: "My Growth Work" },
  { href: MANAGER_ROUTES.reads, label: "Reads & Media", match: "prefix" as const, group: "My Growth Work" },
  { href: MANAGER_ROUTES.communityStudio, label: "Community Studio", match: "prefix" as const, group: "My Growth Work" },
  { href: "/manager/community-studio/guru-match", label: "Guru Match & Share", match: "prefix" as const, group: "My Growth Work" },
  { href: "/manager/affiliates", label: "Affiliate & Publisher Program", match: "prefix" as const, group: "My Growth Work" },
  { href: MANAGER_ROUTES.outreach, label: "Community Outreach", match: "prefix" as const, group: "My Growth Work" },
  { href: MANAGER_ROUTES.surveys, label: "Polls & Surveys", match: "prefix" as const, group: "My Growth Work" },
  { href: MANAGER_ROUTES.conversions, label: "Growth & Conversions", match: "prefix" as const, group: "My Growth Work" },
  { href: MANAGER_ROUTES.team, label: "My Team", match: "prefix" as const, group: "Team Management" },
  { href: "/intern/manage", label: "Intern Team", match: "prefix" as const, group: "Team Management" },
  { href: "/manager/intern-hours", label: "Intern Hours & Approvals", match: "prefix" as const, group: "Team Management" },
  { href: MANAGER_ROUTES.assignments, label: "Assignments", match: "prefix" as const, group: "Team Management" },
  { href: MANAGER_ROUTES.checkIns, label: "Check-Ins", match: "prefix" as const, group: "Team Management" },
  { href: MANAGER_ROUTES.milestones, label: "Milestones", match: "prefix" as const, group: "Team Management" },
] as const;

/** Compact top/mobile nav. */
export const MANAGER_PORTAL_NAV = [
  { href: MANAGER_ROUTES.desk, label: "Desk" },
  { href: MANAGER_ROUTES.growth, label: "Growth" },
  { href: MANAGER_ROUTES.insights, label: "Insights" },
  { href: MANAGER_ROUTES.messages, label: "Messages" },
  { href: MANAGER_ROUTES.team, label: "Team" },
  { href: MANAGER_ROUTES.results, label: "Results" },
  { href: MANAGER_ROUTES.myTime, label: "My Time" },
] as const;

export const MANAGER_GROWTH_PREFIXES = [
  "/manager/growth",
  "/manager/insights",
  "/manager/growth-intelligence",
  "/manager/ai-search-intelligence",
  "/manager/campaigns",
  "/manager/events",
  "/manager/analytics",
  "/manager/intelligence",
  "/manager/content",
  "/manager/media",
  "/manager/create",
  "/manager/reads",
  "/manager/creators",
  "/manager/gurus",
  "/manager/partners",
  "/manager/affiliates",
  "/manager/results",
  "/manager/metrics",
] as const;

export function isManagerGrowthPath(pathname: string) {
  return MANAGER_GROWTH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isManagerGrowthHomePath(pathname: string) {
  return pathname === "/manager/growth" || pathname.startsWith("/manager/growth/");
}
