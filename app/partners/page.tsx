import type { Metadata } from "next";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";
import PartnersLandingPage from "@/components/partners/PartnersLandingPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Partner with SitGuru | SitGuru Partner Network",
  description:
    "Explore SitGuru’s partner programs or send an inquiry about working together.",
  alternates: {
    canonical: "/partners",
  },
};

export default async function PartnerNetworkPage() {
  const controls = await getAffiliatePublisherControls();
  return <PartnersLandingPage showAffiliateEnrollment={controls.public_visibility && controls.public_enrollment} />;
}
