import type { Metadata } from "next";
import InternSuccessCenter from "@/components/internship/InternSuccessCenter";
import { requireInternHelpAccess } from "@/lib/internship/intern-help-access";
import { listPublishedInternHelpStaffFaqs } from "@/lib/internship/intern-help-staff-store";

export const metadata: Metadata = {
  title: "Intern Success Center",
  description:
    "Search intern questions, read the top 10 answers, and open SitGuru intern guides.",
};

export const dynamic = "force-dynamic";

export default async function InternHelpHomePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireInternHelpAccess();
  const params = searchParams ? await searchParams : {};
  const query = Array.isArray(params.q) ? params.q[0] : params.q || "";

  const staffFaqs = await listPublishedInternHelpStaffFaqs();

  return <InternSuccessCenter initialQuery={query.slice(0, 200)} staffFaqs={staffFaqs} />;
}
