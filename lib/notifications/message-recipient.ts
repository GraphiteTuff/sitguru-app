import "server-only";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendExpoPushToUser } from "@/lib/notifications/expo-push";
import { staffMessageRecipientHref } from "@/lib/messaging/staff-recipient-href";

type MessageNotificationInput = {
  userId: string;
  senderId: string;
  conversationId: string;
  messageText: string;
  messageId?: string;
  senderName?: string;
  recipientName?: string;
  createdAt: string;
  href?: string;
  source: string;
  staffContext?: boolean;
};


type Delivery = { notificationCreated: boolean; emailSent: boolean };
function escapeHtml(value: string) {
  const entities: Record<string, string> = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
  return value.replace(/[&<>"']/g, char => entities[char] || char);
}

async function sendMessengerEmail(input: MessageNotificationInput, href: string) {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(input.userId);
  const email = data.user?.email?.trim();
  if (error || !email || !data.user?.email_confirmed_at) return false;
  const url = new URL(href, "https://www.sitguru.com");
  if (url.origin !== "https://www.sitguru.com") return false;
  const sender = input.senderName?.trim() || "SitGuru";
  const recipient = input.recipientName?.trim() || "there";
  const result = await new Resend(key).emails.send({
    from: process.env.SITGURU_SUPPORT_FROM?.trim() || process.env.RESEND_FROM_EMAIL?.trim() || "SitGuru <support@sitguru.com>",
    to: [email],
    replyTo: process.env.RESEND_REPLY_TO_EMAIL?.trim() || "support@sitguru.com",
    subject: "You have a new message on SitGuru",
    html: `<div style="background:#f0f7f4;padding:24px;font-family:Arial,sans-serif;color:#173c2b"><div style="max-width:560px;margin:auto;border:1px solid #dcebe2;border-radius:20px;overflow:hidden;background:white"><div style="background:#0d5c3a;color:white;padding:24px"><div style="font-size:24px;font-weight:bold">SitGuru</div><div style="margin-top:6px;font-size:13px">Trusted Pet Care. Simplified.</div></div><div style="padding:24px"><h1 style="margin:0 0 20px;font-size:24px">You've got a new message!</h1><p style="font-size:16px;line-height:1.6">Hi ${escapeHtml(recipient)},</p><p style="font-size:16px;line-height:1.6">You have a new message from <strong>${escapeHtml(sender)}</strong> in SitGuru Messenger.</p><p style="margin:24px 0"><a href="${escapeHtml(url.href)}" style="display:inline-block;background:#0d5c3a;color:white;border-radius:12px;padding:15px 24px;font-weight:bold;text-decoration:none">Open SitGuru Messenger</a></p><p style="font-size:14px;line-height:1.6;color:#526b5e">For your privacy, sign in to read and reply securely.</p><p>Thank you for being part of the Pack!<br>The SitGuru Team</p></div></div></div>`,
    text: `Hi ${recipient},\n\nYou have a new message from ${sender} in SitGuru Messenger.\n\nOpen SitGuru Messenger: ${url.href}\n\nSign in to read and reply securely.\n\nThe SitGuru Team`,
  }, input.messageId ? { idempotencyKey: `messenger/${input.messageId}/${input.userId}` } : undefined);
  if (result.error) console.error("Messenger email rejected:", result.error.name);
  return Boolean(result.data?.id);
}

/** A persisted message's intended recipient only. The database normally inserts
 * the bell notification; this also covers older threads missing a participant. */
export async function notifyMessageRecipient(input: MessageNotificationInput): Promise<Delivery> {
  if (!input.userId || input.userId === input.senderId || !input.conversationId) return { notificationCreated: false, emailSent: false };

  const conversationHref = `/messages/${encodeURIComponent(input.conversationId)}`;
  const adminHref = `/admin/messages?c=${encodeURIComponent(input.conversationId)}`;
  const legacyAdminHref = `/admin/messages/${encodeURIComponent(input.conversationId)}`;
  const requestedHref = input.href?.startsWith("/") && !input.href.startsWith("//") ? input.href : conversationHref;
  // Explicit team-context alerts must open the recipient’s authorized workspace.
  let href = requestedHref;
  if (input.staffContext) {
    try { href = await staffMessageRecipientHref(input.userId, input.conversationId); }
    catch { console.warn("Unable to resolve team inbox link; using conversation link."); }
  }
  const body = input.messageText || "You have a new SitGuru message.";

  // An insert trigger already delivers bell notifications for participants.
  // Reuse its row when available rather than creating a second alert.
  const ensureBell = async () => {
    const { data, error } = await supabaseAdmin.from("notifications")
      .select("id,href")
      .eq("user_id", input.userId)
      .eq("type", "message")
      .in("href", Array.from(new Set([conversationHref, adminHref, legacyAdminHref, href])))
      .eq("body", body)
      .gte("created_at", input.createdAt)
      .limit(1);
    if (!error && data?.length) {
      if (data[0].href !== href) await supabaseAdmin.from("notifications").update({ href, link: href }).eq("id", data[0].id).eq("user_id", input.userId);
      return true;
    }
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
  const [bell, push, email] = await Promise.allSettled([
    ensureBell(),
    sendExpoPushToUser({
      userId: input.userId,
      title: "New SitGuru Message",
      body: "You have a new message in SitGuru.",
      href: `/conversation?id=${encodeURIComponent(input.conversationId)}`,
      channelId: "sitguru-messages",
      data: { type: "message", conversationId: input.conversationId, source: input.source },
    }),
    sendMessengerEmail(input, href),
  ]);
  if (push.status === "rejected") console.error("Message mobile push failed:", push.reason);
  if (bell.status === "rejected") console.error("Message bell notification failed:", bell.reason);
  if (email.status === "rejected" || !email.value) console.warn("Messenger email was not accepted for delivery");
  return { notificationCreated: bell.status === "fulfilled" && bell.value, emailSent: email.status === "fulfilled" && email.value };
}
