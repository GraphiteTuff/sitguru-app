import type { Metadata } from "next";
import { sitguruSocialPreview } from "@/lib/seo/social-preview";
import HomePageClient from "./_home-page";

export const metadata: Metadata = sitguruSocialPreview(
  "https://www.sitguru.com",
  "Find local pet care, connect with independent pet professionals, and join our growing community. Free to join!",
);

export default function HomePage() {
  return <HomePageClient />;
}
