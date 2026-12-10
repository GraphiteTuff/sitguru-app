import ReadsStaffShell from "@/components/reads/staff/ReadsStaffShell";
import ReadingCommunityReview from "@/components/reads/staff/ReadingCommunityReview";
import {requireReadsPortal} from "@/lib/reads/portal-access";
export const dynamic="force-dynamic";
export default async function Page(){
 const access=await requireReadsPortal("manager");if(!access.ok)return access.ui;
 return <ReadsStaffShell role="manager" title="Reading Community" subtitle="Review shared books and magazines and track community engagement."><ReadingCommunityReview/></ReadsStaffShell>;
}
