import type { Metadata } from "next";
import PartnerInquiryPage from "@/components/partners/PartnerInquiryPage";

export const metadata: Metadata = {
  title: "Partnership Inquiry | SitGuru",
  description: "Tell SitGuru about your organization and your partnership, affiliate, or ambassador goals.",
};

export default async function PartnerApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string | string[]; source?: string | string[] }>;
}) {
  const { intent, source } = await searchParams;
  return (
    <PartnerInquiryPage
      intent={typeof intent === "string" ? intent : undefined}
      source={typeof source === "string" && /^[a-z0-9_]{1,60}$/.test(source) ? source : undefined}
    />
  );
}
