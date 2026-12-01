import type { Metadata } from "next";
import PartnersLandingPage from "@/components/partners/PartnersLandingPage";

export const metadata: Metadata = {
  title: "Partner with SitGuru | SitGuru Partner Network",
  description:
    "Explore SitGuru’s local, national, affiliate, and ambassador programs, or send an inquiry about working together.",
  alternates: {
    canonical: "/partners",
  },
};

export default function PartnerNetworkPage() {
  return <PartnersLandingPage />;
}
