import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendExpoPushToUser } from "@/lib/notifications/expo-push";

type MessageNotificationInput = {
  userId: string;
  senderId: string;
  conversationId: string;
  messageText: string;
  createdAt: string;
  href?: string;
  source: string;
};

/** A persisted message's intended recipient only. The database normally inserts
 * the bell notification; this also covers older threads missing a participant. */
export async function notifyMessageRecipient(input: MessageNotificationInput): Promise<boolean> {
  if (!input.userId || input.userId === input.senderId || !input.conversationId) return false;

  const conversationHref = `/messages/${encodeURIComponent(input.conversationId)}`;
  const adminHref = `/admin/messages?c=${encodeURIComponent(input.conversationId)}`;
  const legacyAdminHref = `/admin/messages/${encodeURIComponent(input.conversationId)}`;
  const href = input.href || conversationHref;
  const body = input.messageText || "You have a new SitGuru message.";

  // An insert trigger already delivers bell notifications for participants.
  // Reuse its row when available rather than creating a second alert.
  const ensureBell = async () => {
    const { data, error } = await supabaseAdmin.from("notifications")
      .select("id")
      .eq("user_id", input.userId)
      .eq("type", "message")
      .in("href", Array.from(new Set([conversationHref, adminHref, legacyAdminHref, href])))
      .eq("body", body)
      .gte("created_at", input.createdAt)
      .limit(1);
    if (!error && data?.length) return true;
    if (error) console.warn("Message notification lookup failed:", error.message);

    const { error: insertError } = await supabaseAdmin.from("notifications").insert({
      user_id: input.userId,
      title: "New SitGuru Message",
      body: body.slice(0, 160),
      type: "message",
      href,
      link: href,
      is_read: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (insertError) console.error("Message notification insert failed:", insertError.message);
    return !insertError;
  };

  // A phone lock-screen should announce the message, not display its private body.
  // Await delivery attempts in serverless handlers; do not let a push outage fail a saved message.
  const [bell, push] = await Promise.allSettled([
    ensureBell(),
    sendExpoPushToUser({
      userId: input.userId,
      title: "New SitGuru Message",
      body: "You have a new message in SitGuru.",
      href: `/conversation?id=${encodeURIComponent(input.conversationId)}`,
      channelId: "sitguru-messages",
      data: { type: "message", conversationId: input.conversationId, source: input.source },
    }),
  ]);
  if (push.status === "rejected") console.error("Message mobile push failed:", push.reason);
  if (bell.status === "rejected") console.error("Message bell notification failed:", bell.reason);
  return bell.status === "fulfilled" && bell.value;
}
