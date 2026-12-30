import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { Suspense } from "react";
import CampaignLandingTracker from "@/components/analytics/CampaignLandingTracker";
import { SITE_CONFIG } from "@/lib/config/site";
import { sitguruSocialPreview } from "@/lib/seo/social-preview";

import "./globals.css";
import CrispWidget from "@/components/CrispWidget";
import RouteShell from "@/components/RouteShell";
import HomepagePodcastPlayer from "@/components/reads/HomepagePodcastPlayer";
import AmbientAudioSession from "@/components/AmbientAudioSession";
import AmbassadorReferralCapture from "@/components/ambassador/AmbassadorReferralCapture";
import GoogleOneTapHost from "@/components/auth/GoogleOneTapHost";
import { PawPulseProvider } from "@/components/pawpulse/PawPulseProvider";
import GlobalTapPawFeedback from "@/components/pawpulse/GlobalTapPawFeedback";

const plusJakartaSans = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  weight: "400 800",
  display: "swap",
  variable: "--font-plus-jakarta-sans",
  fallback: [
    "ui-sans-serif",
    "system-ui",
    "-apple-system",
    "BlinkMacSystemFont",
    "Segoe UI",
    "sans-serif",
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.productionOrigin),
  title: {
    default: "SitGuru | Your Free Pet Care Marketplace",
    template: "%s | SitGuru",
  },
  description:
    "SitGuru helps Pet Parents find trusted local Gurus for walks, sitting, boarding, training, and more.",
  applicationName: "SitGuru",
  keywords: [
    "SitGuru",
    "Sit Guru",
    "pet care",
    "pet sitting",
    "dog walking",
    "dog boarding",
    "pet boarding",
    "pet training",
    "local pet care",
    "Pet Parents",
    "Pet Gurus",
  ],
  verification: {
    other: {
      "msvalidate.01": "E2D4A6BA4828D74F5635B3779223975A",
      "business-profile-verification": "86kfsH-4IlD68phzSTCZdA5DgDQSZtfqeFzlHUrqPg4",
    },
  },
  icons: {
    icon: [{ url: "/favicon.ico", type: "image/x-icon" }],
    shortcut: [{ url: "/favicon.ico", type: "image/x-icon" }],
    apple: [
      {
        url: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  ...sitguruSocialPreview(
    SITE_CONFIG.productionOrigin,
    "Find local pet care, connect with independent pet professionals, and join our growing community. Free to join!",
  ),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body
        className={`${plusJakartaSans.className} site-shell min-h-screen bg-[#f8fcfd] text-slate-900 antialiased`}
      >
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-KVDPHX4W');
          `}
        </Script>

        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KVDPHX4W"
            height="0"
            width="0"
            title="Google Tag Manager"
            style={{
              display: "none",
              visibility: "hidden",
            }}
          />
        </noscript>

        <AmbientAudioSession />
        <PawPulseProvider>
          <GlobalTapPawFeedback />
          <HomepagePodcastPlayer><RouteShell>{children}</RouteShell></HomepagePodcastPlayer>
        </PawPulseProvider>
        <Suspense fallback={null}><CampaignLandingTracker /></Suspense>
        <AmbassadorReferralCapture />
        <GoogleOneTapHost />
        <CrispWidget />
      </body>
    </html>
  );
}