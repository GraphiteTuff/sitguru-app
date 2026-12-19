import type { Metadata } from "next";
import HomePageClient from "./_home-page";

const previewImage = {
  url: "https://www.sitguru.com/social-preview-brand-v1.png",
  width: 512,
  height: 512,
  type: "image/png",
  alt: "SitGuru logo — black dog and white cat on a green background",
};

const title = "SitGuru | Your Free Pet Care Marketplace";
const description =
  "Find local pet care, connect with independent pet professionals, and join our growing community. Free to join!";

// Homepage link previews only. Other routes retain their existing metadata.
export const metadata: Metadata = {
  openGraph: {
    title,
    description,
    url: "https://www.sitguru.com",
    siteName: "SitGuru",
    images: [previewImage],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary",
    title,
    description,
    images: [previewImage],
  },
};

export default HomePageClient;
