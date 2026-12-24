import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import ManagerMessagesHome from "@/components/manager/ManagerMessagesHome";
import { loadViewedIntern, withInternView } from "@/lib/internship/intern-portal-view";
import { loadStaffInbox } from "@/lib/messaging/staff-data";

export const dynamic = "force-dynamic";

export default async function InternMessagesPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const params = searchParams ? await searchParams : {};
  const notice = Array.isArray(params.ok) ? params.ok[0] : params.ok || "";
  const error = Array.isArray(params.error) ? params.error[0] : params.error || "";
  const initialConversationId = Array.isArray(params.c) ? params.c[0] : params.c || "";
  const initialRecipientId = Array.isArray(params.to) ? params.to[0] : params.to || "";
  const viewed = await loadViewedIntern(params);
  const inboxUserId = viewed.preview ? viewed.intern?.userId || "" : access.actor.id;
  if (viewed.preview && !inboxUserId) {
    return (
      <p className="rounded-2xl bg-white p-5 text-sm font-semibold text-slate-700">
        This intern has not signed in yet, so their SitGuru messages are not available.
      </p>
    );
  }
  const inbox = await loadStaffInbox(inboxUserId, false, "intern");
  const viewId = viewed.preview ? viewed.viewId : "";

  return (
    <ManagerMessagesHome
      me={inbox.me}
      conversations={inbox.conversations}
      showAdminRecord={false}
      returnTo={withInternView("/intern/messages", viewId)}
      notice={error || notice || null}
      noticeError={Boolean(error)}
      audience="intern"
      preview={viewed.preview}
      initialConversationId={initialConversationId}
      initialRecipientId={initialRecipientId}
    />
  );
}
