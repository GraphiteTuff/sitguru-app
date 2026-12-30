"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarDays,
  CircleHelp,
  ChevronDown,
  FileCheck2,
  Megaphone,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Flag,
  FolderOpen,
  GraduationCap,
  Home,
  LayoutDashboard,
  LineChart,
  MessageCircle,
  PawPrint,
  PenLine,
  Settings,
  Sparkles,
  Wrench,
} from "lucide-react";
import { PortalDeskProfileLive } from "@/components/portal/PortalDeskProfile";
import { useDeskMessageAlert } from "@/hooks/useDeskMessageAlert";
import DeskSearch from "@/components/portal/DeskSearch";
import WebappBottomNav from "@/components/portal/WebappBottomNav";
import {
  INTERN_PORTAL_BRAND,
  INTERN_STUDENT_NAV_GROUPS,
  studentNavGroupItems,
  internPortalNavActive,
  isInternPortalChromePath,
} from "@/lib/internship/intern-portal-nav";
import { INTERN_BANNER, DESK_LOGO, DESK_UI } from "@/lib/portal/desk-ui";
import { isNamedInternDashboardPath } from "@/lib/internship/named-dashboard";
import { withInternView } from "@/lib/internship/intern-view-links";
import DeskChatDock from "@/components/messaging/DeskChatDock";

const ICONS = {
  "Social Studio": BarChart3,
  Home,
  "Intern Portal": LayoutDashboard,
  "My Work": ClipboardList,
  "Create Content": PenLine,
  "Reads & Media": BookOpen,
  "Community Studio": PawPrint,
  "Guru Match & Share": PawPrint,
  "My Assignments": ClipboardList,
  "My Milestones": Flag,
  "My Hours": Clock3,
  "My Check-Ins": ClipboardCheck,
  Messages: MessageCircle,
  "Live Results": LineChart,
  Calendar: CalendarDays,
  "Pack Relationship Center": Briefcase,
  "Pack Follow-Ups": PawPrint,
  "My Metrics & Insights": BarChart3,
  "Social Intelligence": BarChart3,
  "Business Growth Report": Sparkles,
  "Intern Toolkit": Wrench,
  "Campus Growth": GraduationCap,
  "My Referral QR": PawPrint,
  Training: GraduationCap,
  "Learning Center": BookOpen,
  Resources: FolderOpen,
  Help: CircleHelp,
  "Success Center": CircleHelp,
  "My Grades": FileCheck2,
  Announcements: Megaphone,
  "My Files": FolderOpen,
  "Portfolio overview": GraduationCap,
  "Final Project": Flag,
} as const;

export default function InternPortalShell({
  children,
  assigned = false,
  onboarded = false,
  unreadMessages = 0,
  unreadAnnouncements = 0,
  profileTitle = "Social Media & Content Intern",
  schoolLogoUrl = "",
  localVerification = false,
  skipNamedHome = false,
  namedHomePath,
  namedPreviewId,
  beforeChildren,
}: {
  children: React.ReactNode;
  assigned?: boolean;
  onboarded?: boolean;
  unreadMessages?: number;
  unreadAnnouncements?: number;
  profileTitle?: string;
  schoolLogoUrl?: string;
  /** Render existing chrome in the guarded /dev fixture; never changes authentication. */
  localVerification?: boolean;
  skipNamedHome?: boolean;
  namedHomePath?: string;
  namedPreviewId?: string;
  beforeChildren?: React.ReactNode;
}) {
  const currentPathname = usePathname() || "/intern";
  const pathname = process.env.NODE_ENV === "development" && localVerification ? "/intern" : currentPathname;
  const isMessengerPage = pathname === "/intern/messages" || pathname.startsWith("/intern/messages/");
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ? `?${searchParams.toString()}` : "";
  const skip = skipNamedHome && isNamedInternDashboardPath(currentPathname);
  const viewId = namedHomePath ? namedPreviewId || "" : String(searchParams?.get("view") || "").trim();
  const hrefFor = (href: string) => href === "/intern" && namedHomePath ? namedHomePath : withInternView(href, viewId);
  const messageAlert = useDeskMessageAlert(hrefFor("/intern/messages"), !skip && assigned && onboarded && !localVerification, unreadMessages);
  if (skip) return <>{children}</>;

  if (!isInternPortalChromePath(pathname)) {
    return <>{beforeChildren}{children}</>;
  }

  const showFullChrome = assigned && onboarded;

  return (
    <div className={`min-h-dvh ${DESK_UI.pageBg} text-[#0F2744]`}>
      <div className="mx-auto flex min-h-dvh max-w-[1600px]">
        {showFullChrome ? (
          <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-emerald-950/10 bg-white xl:flex">
            <div className="border-b border-slate-100 px-4 py-5">
              <Link href={hrefFor("/intern")} className="block" aria-label="SitGuru Intern Portal">
                <Image
                  src={DESK_LOGO}
                  alt="SitGuru. Trusted Pet Care Simplified."
                  width={420}
                  height={150}
                  unoptimized
                  className="h-14 w-full object-contain object-left mix-blend-multiply"
                  priority
                />
              </Link>
            </div>
            <nav
              aria-label="Intern Portal"
              className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4"
            >
              {INTERN_STUDENT_NAV_GROUPS.map((group) => {
                const items = studentNavGroupItems(group);
                const groupActive = items.some(item => internPortalNavActive(pathname, search, item));
                const tone = {
                  emerald: "bg-emerald-100 text-emerald-800",
                  violet: "bg-violet-100 text-violet-800",
                  sky: "bg-sky-100 text-sky-800",
                  orange: "bg-orange-100 text-orange-800",
                  teal: "bg-teal-100 text-teal-800",
                  pink: "bg-pink-100 text-pink-800",
                  slate: "bg-slate-100 text-slate-800",
                }[group.tone];
                const GroupIcon = ICONS[items[0]?.label as keyof typeof ICONS] || Home;
                const renderItem = (item: (typeof items)[number], single = false) => {
                  const Icon = ICONS[item.label as keyof typeof ICONS] || Home;
                  const active = internPortalNavActive(pathname, search, item);
                  return (
                    <Link
                      key={item.id}
                      href={item.id === "messages" ? messageAlert.href : hrefFor(item.href)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${active ? "bg-[#10583f] !text-white" : DESK_UI.sidebarIdle}`}
                    >
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${single && !active ? tone : ""}`}><Icon size={17} aria-hidden="true" /></span>
                      <span className="flex-1">{single ? group.label : item.label}</span>
                      {item.id === "announcements" && unreadAnnouncements > 0 ? <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-900">{unreadAnnouncements > 9 ? "9+" : unreadAnnouncements}</span> : null}
                      {item.id === "messages" && messageAlert.count > 0 ? (
                        <span className="rounded-full bg-[#F05A4A] px-2 py-0.5 text-xs font-bold !text-white">{messageAlert.count > 9 ? "9+" : messageAlert.count}</span>
                      ) : null}
                    </Link>
                  );
                };
                if (items.length === 1) return renderItem(items[0], true);
                return (
                  <details key={`${group.label}-${pathname}`} open={groupActive || undefined} className="group rounded-xl">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-2 text-sm font-bold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-700 [&::-webkit-details-marker]:hidden">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}><GroupIcon size={17} aria-hidden="true" /></span>
                      <span className="flex-1">{group.label}</span>
                      <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <div className="ml-4 border-l border-slate-200 pl-1">{items.map(item => renderItem(item))}</div>
                  </details>
                );
              })}
            </nav>
            <div className="space-y-3 p-4">
              <Link
                href={hrefFor("/intern/settings")}
                className={`flex min-h-10 items-center gap-3 rounded-2xl px-3 text-sm font-semibold ${
                  pathname === "/intern/settings" || pathname.startsWith("/intern/settings/")
                    ? DESK_UI.sidebarActive
                    : DESK_UI.sidebarIdle
                }`}
              >
                <Settings size={17} />
                Settings
              </Link>
              <div className="overflow-hidden rounded-2xl bg-[#EFF6FF]">
                <div className="relative flex h-24 items-center justify-center bg-white">
                  {schoolLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={schoolLogoUrl}
                      alt="School logo"
                      className="max-h-20 max-w-[85%] object-contain mix-blend-multiply"
                    />
                  ) : (
                    <Image
                      src={INTERN_BANNER}
                      alt=""
                      fill
                      className="object-cover object-center"
                      sizes="220px"
                    />
                  )}
                </div>
                <p className="flex items-start gap-2 px-3 py-3 text-xs font-semibold leading-5 text-[#0F2744]">
                  <PawPrint size={14} className="mt-0.5 shrink-0 text-[#2563EB]" />
                  {INTERN_PORTAL_BRAND.sidebarFooter}
                </p>
              </div>
            </div>
          </aside>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          {showFullChrome ? (
            <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/95 backdrop-blur">
              <div className={`flex items-center gap-3 px-3 sm:px-5 lg:px-6 ${isMessengerPage ? "min-h-12 py-0.5 md:min-h-[4.75rem] md:py-2" : "min-h-[4.75rem] py-2"}`}>
                <Link href={hrefFor("/intern")} className="flex min-h-11 min-w-0 items-center gap-2 xl:hidden">
                  <Image src="/images/sitguru-2027-mark.webp" alt="SitGuru" width={32} height={32} unoptimized className="h-8 w-8 shrink-0 object-contain" />
                  <span className="truncate text-sm font-black text-[#0F2744]">{INTERN_PORTAL_BRAND.title}</span>
                </Link>

                <DeskSearch
                  audience="intern"
                  placeholder="Search assignments, resources, or help..."
                />

                <PortalDeskProfileLive
                  title={profileTitle}
                  notifications={messageAlert.count}
                  notificationsHref={messageAlert.href}
                compact={isMessengerPage}
                />
              </div>
            </header>
          ) : null}

          <main className={`min-w-0 flex-1 px-3 pb-28 sm:px-5 lg:px-6 xl:pb-8 xl:pr-22 ${isMessengerPage ? "pt-1 lg:pt-3" : "py-4 lg:py-6"}`}>{beforeChildren}{children}</main>
          {showFullChrome ? <DeskChatDock mode="intern" aboveBottomNav hideMobileLauncher={isMessengerPage} /> : null}

          {showFullChrome ? (
            <WebappBottomNav
              label="Intern navigation"
              items={[
                { label: "Home", href: hrefFor("/intern"), icon: Home, match: (path) => path === "/intern" || path === "/intern/" || isNamedInternDashboardPath(path) },
                { label: "Work", href: hrefFor("/intern/assignments"), icon: Briefcase, match: (path) => path.startsWith("/intern/assignments") || path.startsWith("/intern/work") },
                { label: "Messages", href: messageAlert.href, icon: MessageCircle, match: (path) => path.startsWith("/intern/messages") },
                { label: "Hours", href: hrefFor("/intern/time"), icon: Clock3, match: (path) => path.startsWith("/intern/time") },
              ]}
              more={[...INTERN_STUDENT_NAV_GROUPS.flatMap(group => studentNavGroupItems(group).filter(item => !["home", "assignments", "messages", "hours"].includes(item.id)).map(item => ({ label: item.label, href: hrefFor(item.href), group: group.label }))), { label: "Settings", href: hrefFor("/intern/settings"), group: "Account" }]}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
