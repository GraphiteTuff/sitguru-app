import type { Metadata } from "next";
import PartnerInquiryPage from "@/components/partners/PartnerInquiryPage";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";

export const metadata: Metadata = {
  title: "Partnership Inquiry | SitGuru",
  description: "Tell SitGuru about your organization and how you’d like to work together.",
};

export default async function PartnerApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string | string[]; source?: string | string[]; ref?: string | string[] }>;
}) {
  const [{ intent, source, ref }, controls] = await Promise.all([searchParams, getAffiliatePublisherControls()]);
  return (
    <PartnerInquiryPage
      showAffiliateEnrollment={controls.public_visibility && controls.public_enrollment}
      intent={typeof intent === "string" ? intent : undefined}
      source={typeof source === "string" && /^[a-z0-9_]{1,60}$/.test(source) ? source : undefined}
      referralCode={typeof ref === "string" ? ref.trim().slice(0, 64) : undefined}
    />
  );
}
