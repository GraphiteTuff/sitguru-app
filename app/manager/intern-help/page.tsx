import type { Metadata } from "next";
import InternSuccessFaqEditor from "@/components/manager/InternSuccessFaqEditor";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { listStaffInternHelpFaqRecords } from "@/lib/internship/intern-help-staff-store";

export const metadata: Metadata = {
  title: "Intern Success Center answers | SitGuru",
  description: "Add and edit Intern Success Center questions and answers.",
};

export const dynamic = "force-dynamic";

export default async function ManagerInternHelpPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("manager");
  if (!access.ok) return access.ui;
  const params = searchParams ? await searchParams : {};
  const notice = String((Array.isArray(params.ok) ? params.ok[0] : params.ok) || "");
  const error = String((Array.isArray(params.error) ? params.error[0] : params.error) || "");
  const records = await listStaffInternHelpFaqRecords();

  return (
    <InternSuccessFaqEditor
      records={records}
      notice={notice}
      error={error}
    />
  );
}
