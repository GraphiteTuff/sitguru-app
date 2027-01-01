import { CommandCenterNav } from "@/components/creators/CommandCenterNav";
import PartnerProposalWorkspace from "@/components/admin/growth/PartnerProposalWorkspace";
import GrowthPlaybookPanel from "@/components/admin/growth/GrowthPlaybookPanel";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { GrowthPromoteScreen } from "@/components/admin/growth/GrowthWorkplacePages";

export const dynamic = "force-dynamic";

export default async function ManagerPromotePage({ searchParams }: { searchParams?: Promise<{ partnerOk?: string; partnerError?: string }> }) {
  const access = await requireGrowthWorkplace("manager");
  if (!access.ok) return access.ui;
  return <div className="min-w-0 space-y-5"><CommandCenterNav items={[{label:"Creator Network",href:"/manager/creators"},{label:"Partner growth",href:"/manager/partners"}]}/><PartnerProposalWorkspace mode="manager" searchParams={searchParams} /><GrowthPlaybookPanel mode="manager" /><GrowthPromoteScreen workplace={access} kind="partner" /></div>;
}
