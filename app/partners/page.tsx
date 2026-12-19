import { publicPageMetadata } from "@/lib/seo/site-seo";
import type { Metadata } from "next";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";
import PartnersLandingPage from "@/components/partners/PartnersLandingPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicPageMetadata(
  "/partners",
  "Pet Care Partner Network",
  "Explore SitGuru’s free partner network for pet care professionals, animal organizations, creators and community partners. Learn how to work together.",
);

export default async function PartnerNetworkPage() {
  const controls = await getAffiliatePublisherControls();
  return <PartnersLandingPage showAffiliateEnrollment={controls.public_visibility && controls.public_enrollment} />;
}
