/** Intern Portal chrome — light sidebar, one-click flat destinations. */

import { isNamedInternDashboardPath } from "@/lib/internship/named-dashboard";
import { INTERN_ROUTES } from "@/lib/internship/intern-routes";
import { INTERNSHIP_HELP_PATH, INTERNSHIP_GROWTH_PATH } from "@/lib/internship/intern-growth";

export const INTERN_PORTAL_BRAND = {
  title: "Intern Portal",
  tagline: "Happy Pets. Stronger Communities.",
  sidebarFooter: "Good work today makes a brighter tomorrow for pets.",
  heroLine: "Same people. Happier pets. Bigger impact.",
  impactLine: "Learn. Create. Make an impact. Happier pets. Brighter communities.",
  quickActionsLine: "Small steps create big change!",
} as const;

export const INTERN_PORTAL_SIDEBAR = [
  { id: "home", href: INTERN_ROUTES.home, label: "Home", match: "exact" as const },
  { id: "portal", href: INTERN_ROUTES.portal, label: "Intern Portal", match: "none" as const },
  { id: "work", href: INTERN_ROUTES.work, label: "My Work", match: "prefix" as const },
  { id: "social-studio", href: "/social-studio", label: "Social Studio", match: "prefix" as const },
  { id: "content", href: INTERN_ROUTES.content, label: "Create Content", match: "content" as const },
  { id: "reads", href: INTERN_ROUTES.reads, label: "Reads & Media", match: "prefix" as const },
  { id: "community", href: INTERN_ROUTES.communityStudio, label: "Community Studio", match: "prefix" as const },
  { id: "guruMatch", href: "/intern/community-studio/guru-match", label: "Guru Match & Share", match: "prefix" as const },
  {
    id: "assignments",
    href: INTERN_ROUTES.assignments,
    label: "My Assignments",
    match: "prefix" as const,
  },
  {
    id: "milestones",
    href: INTERN_ROUTES.milestones,
    label: "My Milestones",
    match: "prefix" as const,
  },
  { id: "hours", href: INTERN_ROUTES.hours, label: "My Hours", match: "hours" as const },
  {
    id: "checkins",
    href: INTERN_ROUTES.checkIns,
    label: "My Check-Ins",
    match: "prefix" as const,
  },
  {
    id: "messages",
    href: INTERN_ROUTES.messages,
    label: "Messages",
    match: "prefix" as const,
  },
  {
    id: "results",
    href: INTERN_ROUTES.results,
    label: "Live Results",
    match: "prefix" as const,
  },
  { id: "pack-crm", href: "/intern/pack-crm", label: "Pack Relationship Center", match: "prefix" as const },
  { id: "pack-followups", href: "/intern/pack-followups", label: "Pack Follow-Ups", match: "prefix" as const },
  {
    id: "calendar",
    href: INTERN_ROUTES.calendar,
    label: "Calendar",
    match: "prefix" as const,
  },
  {
    id: "metrics",
    href: INTERN_ROUTES.metrics,
    label: "Metrics",
    match: "prefix" as const,
  },
  {
    id: "insights",
    href: INTERN_ROUTES.insights,
    label: "Insights",
    match: "prefix" as const,
  },
  { id: "socialIntelligence", href: "/intern/social-intelligence", label: "Social Intelligence", match: "prefix" as const },
  {
    id: "growth",
    href: INTERN_ROUTES.growth,
    label: "Business Growth Report",
    match: "growth" as const,
  },
  {
    id: "toolkit",
    href: INTERN_ROUTES.toolkit,
    label: "Intern Toolkit",
    match: "prefix" as const,
  },
  {
    id: "campus",
    href: INTERN_ROUTES.campusGrowth,
    label: "Campus Growth",
    match: "prefix" as const,
  },
  {
    id: "referrals",
    href: INTERN_ROUTES.referrals,
    label: "My Referral QR",
    match: "prefix" as const,
  },
  {
    id: "training",
    href: INTERN_ROUTES.training,
    label: "Training",
    match: "prefix" as const,
  },
  {
    id: "resources",
    href: INTERN_ROUTES.resources,
    label: "Resources",
    match: "prefix" as const,
  },
  { id: "help", href: INTERN_ROUTES.help, label: "Success Center", match: "help" as const },
] as const;

export const INTERN_PORTAL_MOBILE_PRIMARY = [
  { id: "home", href: INTERN_ROUTES.home, label: "Home" },
  { id: "work", href: INTERN_ROUTES.work, label: "Work" },
  { id: "messages", href: INTERN_ROUTES.messages, label: "Messages" },
  { id: "hours", href: INTERN_ROUTES.hours, label: "Hours" },
  { id: "more", href: "#more", label: "More" },
] as const;

export const INTERN_PORTAL_MOBILE_MORE = [
  { href: "/social-studio", label: "Social Studio" },
  { href: INTERN_ROUTES.content, label: "Create Content" },
  { href: INTERN_ROUTES.communityStudio, label: "Community Studio" },
  { href: "/intern/community-studio/guru-match", label: "Guru Match & Share" },
  { href: INTERN_ROUTES.assignments, label: "My Assignments" },
  { href: INTERN_ROUTES.milestones, label: "My Milestones" },
  { href: INTERN_ROUTES.checkIns, label: "My Check-Ins" },
  { href: INTERN_ROUTES.messages, label: "Messages" },
  { href: INTERN_ROUTES.results, label: "Live Results" },
  { href: "/intern/pack-crm", label: "Pack Relationship Center" },
  { href: "/intern/pack-followups", label: "Pack Follow-Ups" },
  { href: INTERN_ROUTES.calendar, label: "Calendar" },
  { href: INTERN_ROUTES.metrics, label: "Metrics" },
  { href: "/intern/social-intelligence", label: "Social Intelligence" },
  { href: INTERN_ROUTES.insights, label: "Insights" },
  { href: INTERN_ROUTES.growth, label: "Growth Report" },
  { href: INTERN_ROUTES.toolkit, label: "Toolkit" },
  { href: INTERN_ROUTES.campusGrowth, label: "Campus Growth" },
  { href: INTERN_ROUTES.referrals, label: "My Referral QR" },
  { href: INTERN_ROUTES.training, label: "Training" },
  { href: INTERN_ROUTES.resources, label: "Resources" },
  { href: INTERN_ROUTES.help, label: "Success Center" },
  { href: INTERN_ROUTES.settings, label: "Settings" },
] as const;

export function isInternPortalChromePath(pathname: string) {
  if (pathname === "/intern/login" || pathname.startsWith("/intern/login/")) return false;
  if (pathname === "/intern/onboarding" || pathname.startsWith("/intern/onboarding/")) return false;
  if (pathname === "/intern/manage" || pathname.startsWith("/intern/manage/")) return false;
  if (pathname.endsWith("/print")) return false;
  return pathname === "/intern" || pathname.startsWith("/intern/");
}

export function internPortalNavActive(
  pathname: string,
  search: string,
  item: (typeof INTERN_STUDENT_DESTINATIONS)[number],
) {
  void search;
  if (item.match === "none") return false;
  if (item.match === "exact") {
    return pathname === "/intern" || pathname === "/intern/" || isNamedInternDashboardPath(pathname);
  }
  if (item.match === "content") {
    return (
      pathname === "/intern/content" ||
      (pathname.startsWith("/intern/content/") &&
        !pathname.startsWith("/intern/content/reads"))
    );
  }
  if (item.match === "growth") {
    return pathname === INTERNSHIP_GROWTH_PATH || pathname.startsWith(`${INTERNSHIP_GROWTH_PATH}/`);
  }
  if (item.match === "hours") {
    return pathname === "/intern/time" || pathname.startsWith("/intern/time/");
  }
  if (item.match === "help") {
    return pathname === INTERNSHIP_HELP_PATH || pathname.startsWith(`${INTERNSHIP_HELP_PATH}/`);
  }
  if (item.match === "prefix") {
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }
  return false;
}

/** Student-facing groups keep existing routes reachable, without a long undifferentiated menu. */
export const INTERN_STUDENT_NAV_GROUPS = [
  { label: "My Dashboard", tone: "emerald", ids: ["home"] },
  { label: "My Assignments", tone: "violet", ids: ["assignments", "work", "grades"] },
  { label: "My Schedule", tone: "sky", ids: ["calendar", "hours", "checkins", "milestones"] },
  { label: "Growth Studio", tone: "orange", ids: ["campus", "community", "guruMatch", "pack-crm", "pack-followups", "social-studio", "content", "reads", "referrals", "results", "metrics", "insights", "socialIntelligence", "growth"] },
  { label: "Learning Center", tone: "teal", ids: ["learning", "training", "resources", "toolkit", "announcements", "help"] },
  { label: "Messages", tone: "pink", ids: ["messages"] },
  { label: "My Portfolio", tone: "slate", ids: ["portfolio", "files", "final-project"] },
] as const;

const extraStudentDestinations = [
  { id: "portfolio", href: "/intern/portfolio", label: "Portfolio overview", match: "prefix" as const },
  { id: "learning", href: "/intern/learning", label: "Learning Center", match: "prefix" as const },
  { id: "grades", href: "/intern/grades", label: "My Grades", match: "prefix" as const },
  { id: "announcements", href: "/intern/announcements", label: "Announcements", match: "prefix" as const },
  { id: "files", href: "/intern/files", label: "My Files", match: "prefix" as const },
  { id: "final-project", href: "/intern/final-project", label: "Final Project", match: "prefix" as const },
] as const;

export const INTERN_STUDENT_DESTINATIONS = [...INTERN_PORTAL_SIDEBAR, ...extraStudentDestinations];

export function studentNavGroupItems(group: (typeof INTERN_STUDENT_NAV_GROUPS)[number]) {
  return group.ids.flatMap(id => INTERN_STUDENT_DESTINATIONS.filter(item => item.id === id));
}
