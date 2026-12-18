import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { SITGURU_OFFICIAL_SOCIAL_LINKS } from "@/lib/chat/sitguru-social";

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
  metadataBase: new URL("https://www.sitguru.com"),
  title: {
    default: "SitGuru | Trusted Pet Care. Simplified.",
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
  openGraph: {
    title: "SitGuru | Your Pet Care Marketplace",
    description:
      "Find local pet care, connect with independent pet professionals, and join our growing community. Free to join!",
    url: "https://www.sitguru.com",
    siteName: "SitGuru",
    images: [
      {
        url: "/social-preview-v6.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "SitGuru: Join the Pack. Free to join. A friendly yellow Labrador and tabby-and-white cat relaxing at home, with a Follow us invitation and Facebook, Instagram, TikTok, YouTube, X and LinkedIn icons.",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SitGuru | Your Pet Care Marketplace",
    description:
      "Find local pet care, connect with independent pet professionals, and join our growing community. Free to join!",
    images: ["/social-preview-v6.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "SitGuru",
  alternateName: ["Sit Guru", "SitGuru Pet Care"],
  url: "https://www.sitguru.com",
  logo: "https://www.sitguru.com/apple-touch-icon.png",
  sameAs: SITGURU_OFFICIAL_SOCIAL_LINKS.map((social) => social.href),
  description:
    "SitGuru helps Pet Parents find trusted local Gurus for walks, sitting, boarding, training, and more.",
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "SitGuru",
  alternateName: ["Sit Guru", "SitGuru Pet Care"],
  url: "https://www.sitguru.com",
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

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema),
          }}
        />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteSchema),
          }}
        />

        <AmbientAudioSession />
        <PawPulseProvider>
          <GlobalTapPawFeedback />
          <HomepagePodcastPlayer><RouteShell>{children}</RouteShell></HomepagePodcastPlayer>
        </PawPulseProvider>
        <AmbassadorReferralCapture />
        <GoogleOneTapHost />
        <CrispWidget />
      </body>
    </html>
  );
}