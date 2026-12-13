"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AiSearchVisitTracker from "@/components/analytics/AiSearchVisitTracker";
import GlobalMessageNotifier from "@/components/GlobalMessageNotifier";
import { useHomepagePodcast } from "@/components/reads/HomepagePodcastPlayer";
import FloatingActionStack from "@/components/FloatingActionStack";
import HomepageChatBubble from "@/components/messaging/HomepageChatBubble";
import GuruLiveUpdatesBridge from "@/components/gurus/GuruLiveUpdatesBridge";
import AIScoutCompanion from "@/components/officers/AIScoutCompanion";
import CustomerBottomNav from "@/components/customer/CustomerBottomNav";
import { getBotConfig } from "@/lib/companions/bot-config";
import {
  CUSTOMER_BOTTOM_NAV_CONTENT_PAD,
  isPetParentBottomNavPath,
} from "@/lib/customer/pet-parent-chrome";
import {
  isGuruWorkspacePath,
  isPublicGuruOnboardingPath,
  isPublicGuruProfilePath,
} from "@/lib/companions/scout-routes";

export default function RouteShell({ children }: { children: ReactNode }) {
  const { episode } = useHomepagePodcast();
  const pathname = usePathname();

  // Persistent portal layouts can retain the previous page's scroll position.
  // Reset only when the page path changes; filter/query updates, hash links
  // and dedicated messaging panes keep their own scroll behavior.
  useLayoutEffect(() => {
    if (!pathname || /(?:^|\/)(?:messages|messenger)(?:\/|$)/.test(pathname)) return;
    const resetPageScroll = () => {
      if (window.location.hash) return;
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      // Reset page-level scroll containers without disturbing nested lists,
      // sidebars, modal scroll positions, or chat history.
      document.querySelectorAll<HTMLElement>(".site-main, [data-admin-page-content='true']").forEach((container) => {
        if (container.scrollTop !== 0) {
          container.scrollTo({ top: 0, behavior: "instant" });
        }
      });
    };
    resetPageScroll();
    // Run once more after the router's layout/scroll restoration has settled.
    const frame = window.requestAnimationFrame(resetPageScroll);
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) resetPageScroll();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [pathname]);

  const isHomePage = pathname === "/";

  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminMessagesPage = pathname === "/admin/messages" || pathname.startsWith("/admin/messages/");

  const isPasswordResetPage =
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/auth/recover" ||
    pathname.startsWith("/auth/recover/");

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/sign-up" ||
    pathname === "/customer/login" ||
    pathname === "/guru/login" ||
    pathname === "/guru/signup" ||
    pathname === "/admin/login" ||
    pathname === "/ambassador/login" ||
    pathname === "/provider/login" ||
    pathname === "/phone-login" ||
    pathname.startsWith("/auth/") ||
    isPasswordResetPage;

  const isPublicSearchPage =
    pathname === "/search" ||
    pathname.startsWith("/search/") ||
    pathname === "/find-care" ||
    pathname.startsWith("/find-care/") ||
    pathname === "/pet-gurus" ||
    pathname.startsWith("/pet-gurus/");

  const isPublicGuruProfilePage = isPublicGuruProfilePath(pathname);

  const isPublicShortGuruProfilePage =
    pathname.startsWith("/g/") ||
    pathname.startsWith("/sitter/") ||
    pathname.startsWith("/p/") ||
    pathname.startsWith("/r/");

  const isPublicPage =
    isPublicSearchPage ||
    isPublicGuruProfilePage ||
    isPublicShortGuruProfilePage;

  const isInternPrintPage = pathname === "/intern/onboarding/print";

  const isInternPrivatePage =
    pathname === "/intern" || pathname.startsWith("/intern/");

  const isManagerPrivatePage =
    pathname === "/manager" || pathname.startsWith("/manager/");

  const isDevMockupPage =
    pathname === "/dev" || pathname.startsWith("/dev/");

  const isGuruPrivatePage =
    !isPublicPage &&
    !isAuthPage &&
    !isInternPrivatePage &&
    !isManagerPrivatePage &&
    (isGuruWorkspacePath(pathname) ||
      (pathname.startsWith("/guru/") &&
        !isPublicGuruOnboardingPath(pathname) &&
        pathname !== "/guru/login" &&
        pathname !== "/guru/signup"));

  // Public marketing Ambassadors pages use the global SitGuru Header.
  // Private /ambassador/* workspace keeps its own dashboard chrome (no public Header).
  const isPublicAmbassadorMarketingPage =
    pathname === "/ambassadors" ||
    pathname.startsWith("/ambassadors/") ||
    pathname === "/programs/ambassadors" ||
    pathname.startsWith("/programs/ambassadors/");

  const isAmbassadorPrivatePage =
    pathname === "/ambassador" ||
    (pathname.startsWith("/ambassador/") &&
      pathname !== "/ambassador/login" &&
      !pathname.startsWith("/ambassador/login/"));

  const isCustomerDashboardPage =
    pathname === "/customer/dashboard" ||
    pathname.startsWith("/customer/dashboard/");

  const isCustomerPawPerksPage =
    pathname === "/customer/pawperks" ||
    pathname.startsWith("/customer/pawperks/") ||
    pathname === "/customer/dashboard/pawperks" ||
    pathname.startsWith("/customer/dashboard/pawperks/");

  const isCustomerAccountPage =
    pathname === "/customer" ||
    (pathname.startsWith("/customer/") && pathname !== "/customer/login");

  const isCustomerMessagesPage =
    pathname === "/messages" || pathname.startsWith("/messages/");

  const isMemberThreadPage = /^\/messages\/[^/]+\/?$/.test(pathname) && pathname !== "/messages/admin" && pathname !== "/messages/new";

  const isCustomerPetsPage =
    pathname === "/pets" || pathname.startsWith("/pets/");

  const isCustomerBookingsPage =
    pathname === "/bookings" || pathname.startsWith("/bookings/");

  const isCustomerPrivatePage =
    !isPublicPage &&
    (isCustomerAccountPage ||
      isCustomerDashboardPage ||
      isCustomerPawPerksPage ||
      isCustomerMessagesPage ||
      isCustomerPetsPage ||
      isCustomerBookingsPage);

  const isPetParentCompanionPage =
    isCustomerPrivatePage ||
    pathname === "/parent" ||
    pathname.startsWith("/parent/");

  const shouldShowGlobalMessageNotifier = !isAuthPage;

  const bot = getBotConfig({ mode: "auto", currentPath: pathname });

  // Rogue = Pet Parent companion (home, public browse, customer account).
  // Scout / Taco mount via AIScoutCompanion on Guru + Ambassador surfaces.
  const shouldShowRogueChat =
    !isAuthPage &&
    !isAdminPage &&
    !isGuruPrivatePage &&
    !isAmbassadorPrivatePage &&
    !isPublicAmbassadorMarketingPage &&
    !isPublicGuruOnboardingPath(pathname) &&
    pathname !== "/become-a-guru" &&
    !pathname.startsWith("/become-a-guru/") &&
    !isInternPrivatePage &&
    !isManagerPrivatePage &&
    !isDevMockupPage &&
    (isHomePage || isPublicPage || isPetParentCompanionPage);

  const shouldShowScoutOrTaco =
    !isAuthPage &&
    !isAdminPage &&
    !shouldShowRogueChat &&
    bot.shouldRender &&
    (bot.variant === "scout" || bot.variant === "taco");

  const shouldShowCustomerBottomNav = !isMemberThreadPage && isPetParentBottomNavPath(pathname);
  // /customer/* already pads via customer/layout — pad sibling routes only.
  const needsBottomNavSpacer =
    shouldShowCustomerBottomNav &&
    !(pathname === "/customer" || pathname?.startsWith("/customer/"));

  const videoDetail = /^\/reads\/(podcasts|videos)\/[^/]+\/?$/.test(pathname);
  const floatingControls = videoDetail || episode || isCustomerMessagesPage ? null : shouldShowRogueChat ? (
    <FloatingActionStack aboveBottomNav={shouldShowCustomerBottomNav}>
      <HomepageChatBubble />
    </FloatingActionStack>
  ) : shouldShowScoutOrTaco ? (
    <AIScoutCompanion mode="auto" currentPath={pathname} />
  ) : null;

  if (isAdminPage) {
    return (
      <>
        <main className={`admin-theme site-main ${isAdminMessagesPage ? "min-h-dvh" : "min-h-screen"}`}>{children}</main>
        {shouldShowGlobalMessageNotifier && !isAdminMessagesPage ? <GlobalMessageNotifier /> : null}
        {floatingControls}
      </>
    );
  }

  if (isAuthPage) {
    return (
      <>
        {pathname === "/signup" ? <AiSearchVisitTracker /> : null}
        <main className="site-main min-h-screen">{children}</main>
        {floatingControls}
      </>
    );
  }

  if (isDevMockupPage || isManagerPrivatePage) {
    return (
      <>
        <main className="site-main min-h-screen">{children}</main>
        {shouldShowGlobalMessageNotifier ? <GlobalMessageNotifier /> : null}
        {floatingControls}
      </>
    );
  }

  if (
    isGuruPrivatePage ||
    isCustomerPrivatePage ||
    isAmbassadorPrivatePage ||
    isInternPrivatePage
  ) {
    return (
      <>
        <div className="site-main min-h-screen bg-white">{children}</div>
        {needsBottomNavSpacer ? (
          <div
            className="pointer-events-none md:hidden"
            style={{ height: CUSTOMER_BOTTOM_NAV_CONTENT_PAD }}
            aria-hidden
            data-customer-bottom-nav-spacer
          />
        ) : null}
        {isInternPrintPage || isCustomerMessagesPage ? null : <Footer />}
        {shouldShowGlobalMessageNotifier ? <GlobalMessageNotifier /> : null}
        {floatingControls}
        {shouldShowCustomerBottomNav ? <CustomerBottomNav /> : null}
      </>
    );
  }

  return (
    <>
      <AiSearchVisitTracker />
      <Header />
      <main className="site-main min-h-[70vh]">{children}</main>
      {needsBottomNavSpacer ? (
        <div
          className="pointer-events-none md:hidden"
          style={{ height: CUSTOMER_BOTTOM_NAV_CONTENT_PAD }}
          aria-hidden
          data-customer-bottom-nav-spacer
        />
      ) : null}
      <Footer />
      {shouldShowGlobalMessageNotifier ? <GlobalMessageNotifier /> : null}
      {/* Browser-safe Realtime: Guru status / pricing / photo → search + profiles */}
      <GuruLiveUpdatesBridge />
      {floatingControls}
      {shouldShowCustomerBottomNav ? <CustomerBottomNav /> : null}
    </>
  );
}
