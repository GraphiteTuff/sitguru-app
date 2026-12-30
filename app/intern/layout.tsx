import { countUnreadAnnouncements } from "@/lib/announcements/server";
import ProgramStatusBanner from "@/components/internship/ProgramStatusBanner";
import { getProgramStatus } from "@/lib/internship/program-controls";
import { Suspense } from "react";
import GrowthWorkstreamSwitcher from "@/components/portal/GrowthWorkstreamSwitcher";
import InternPortalShell from "@/components/internship/InternPortalShell";
import WorkspaceLiveSyncMount from "@/components/realtime/WorkspaceLiveSyncMount";
import { internDocumentationModeEnabled } from "@/lib/internship/documentation-mode";
import { internOnboardingComplete } from "@/lib/internship/onboarding";
import { currentAssignedIntern } from "@/lib/admin/growth/workplace";
import { getInternOnboarding, getUniversity } from "@/lib/internship/queries";
import { staffCanAssistInternPortal } from "@/lib/internship/intern-portal-view";
import InternAssistBanner from "@/components/internship/InternAssistBanner";
import { countDeskUnread } from "@/lib/messaging/mark-conversation-read";
import { createClient } from "@/lib/supabase/server";

export default async function InternLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (internDocumentationModeEnabled()) {
    return (
      <>
        <WorkspaceLiveSyncMount />
        <Suspense fallback={<div className="min-h-dvh bg-[#F3F6F4]" />}>
          <InternPortalShell assigned onboarded beforeChildren={<><ProgramStatusBanner status="pre_launch" /><GrowthWorkstreamSwitcher role="intern" /></>}>
            {children}
          </InternPortalShell>
        </Suspense>
      </>
    );
  }

  const intern = await currentAssignedIntern();
  const staffAssist = await staffCanAssistInternPortal();
  const [ack, school, status] = await Promise.all([
    intern ? getInternOnboarding(intern.id) : null,
    intern?.universityId ? getUniversity(intern.universityId) : null,
    intern ? getProgramStatus(intern.cohortId) : null,
  ]);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [unreadMessages, unreadAnnouncements] = await Promise.all([user ? countDeskUnread(user.id) : 0, intern ? countUnreadAnnouncements(intern.id) : 0]);
  const assigned = Boolean(intern) || staffAssist;
  const onboarded = intern ? internOnboardingComplete(ack) : staffAssist;

  return (
    <>
      <WorkspaceLiveSyncMount />
      <Suspense fallback={<div className="min-h-dvh bg-[#F3F6F4]" />}>
        <InternPortalShell
          assigned={assigned}
          onboarded={onboarded}
          profileTitle={intern?.internshipTitle || "Intern Portal"}
          schoolLogoUrl={school?.logoUrl || ""}
          unreadMessages={unreadMessages}
          unreadAnnouncements={unreadAnnouncements}
          skipNamedHome
          beforeChildren={<>{intern ? <ProgramStatusBanner status={status} /> : null}<GrowthWorkstreamSwitcher role="intern" />{staffAssist ? <InternAssistBanner /> : null}</>}
        >
          {children}
        </InternPortalShell>
      </Suspense>
    </>
  );
}
