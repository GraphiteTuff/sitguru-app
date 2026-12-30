import { loadInbox } from "@/lib/announcements/server";
import { packFollowUpCalendarEvents } from "@/lib/pack-followups/calendar";
import { redirect } from "next/navigation";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { getAdminIdentity } from "@/lib/admin/access";
import { loadInternSectionWorkspace } from "@/lib/internship/intern-section-data";
import { buildInternAssignmentCalendar } from "@/lib/internship/intern-calendar";
import DeskCalendar from "@/components/portal/DeskCalendar";

export const dynamic = "force-dynamic";

/**
 * The assignment's existing due_on is the only calendar source of truth.
 * New work appears immediately after Ava publishes it; edits move the
 * calendar entry automatically without creating separate event records.
 */
export default async function InternCalendarPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const data = await loadInternSectionWorkspace(searchParams);
  if (!data) {
    const admin = await getAdminIdentity();
    if (admin?.canAccessAdmin) redirect("/admin/internship/portal");
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
        <h1 className="text-xl font-black text-slate-950">No intern calendar connected</h1>
        <p className="mt-2">Sign in with the SitGuru account linked to your internship to view your deadlines.</p>
      </div>
    );
  }
  const events = buildInternAssignmentCalendar({
    internId: data.workspace.intern.id,
    tasks: data.workspace.tasks,
  });
  const followUps=await packFollowUpCalendarEvents({actorId:data.preview ? data.workspace.intern.userId || access.actor.id : access.actor.id,audience:"intern"});
  const inbox=await loadInbox("intern",data.workspace.intern.id);
  const deadlines=inbox.items.flatMap(({announcement:a})=>a.due_at?[{id:`announcement-${a.id}`,date:new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(a.due_at)),title:a.title,kind:"assignment" as const,time:"",href:`/intern/announcements${data.preview?`?view=${data.workspace.intern.id}`:""}`}]:[]);
  return <DeskCalendar audience="intern" events={[...events,...followUps,...deadlines]} />;
}
