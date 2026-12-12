"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/admin/access";
import { isGrowthOnlyRole } from "@/lib/admin/growth-paths";
import { canEditRequirements, internshipActorKind } from "@/lib/internship/manager-access";
import { canAccessConversation, canModerate, scanSensitive } from "@/lib/messaging/staff-policy";
import { rememberChat } from "@/lib/messaging/chat-archive";
import { chatDisplayName } from "@/lib/messaging/chat-display-name";
import {
  KNOWN_STAFF_CHAT_SEATS,
  staffAvatarFallback,
} from "@/lib/messaging/staff-avatars";
import { findInternByAccount } from "@/lib/internship/queries";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { notifyMessageRecipient } from "@/lib/notifications/message-recipient";
import { staffMessageRecipientHref } from "@/lib/messaging/staff-recipient-href";
import { loadChatPeople, type ChatAudience } from "@/lib/messaging/people-directory";
import type { ConversationType } from "@/lib/messaging/staff-policy";
import { createClient } from "@/lib/supabase/server";

function field(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

function bounce(path: string, kind: "ok" | "error", message: string): never {
  redirect(`${path}?${kind}=${encodeURIComponent(message)}`);
}

/** Manager Portal or Admin Growth messages — never arbitrary returnTo. */
function messagesHome(formData?: FormData) {
  const raw = formData ? field(formData, "returnTo") : "";
  if (raw === "/manager/messages" || raw.startsWith("/manager/messages?")) {
    return "/manager/messages";
  }
  if (raw === "/intern/messages" || raw.startsWith("/intern/messages?")) {
    return "/intern/messages";
  }
  return "/admin/growth/messages";
}

function refreshMessages(path: string) {
  revalidatePath("/admin/growth/messages");
  revalidatePath("/manager/messages");
  revalidatePath("/intern/messages");
  revalidatePath(path);
}

async function actor() {
  const admin = await getAdminIdentity();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const userId = admin?.id || user?.id || "";
  const intern = userId ? await findInternByAccount({ userId, email: user?.email }) : null;
  const kind = internshipActorKind({
    role: admin?.role,
    isSuperUser: admin?.isSuperUser,
    isIntern: Boolean(intern),
  });
  const founder = canEditRequirements(kind);
  const growth = Boolean(admin && (isGrowthOnlyRole(admin.role) || founder));
  const role = founder ? "founder" as const : growth ? "growth" as const : intern ? "intern" as const : "none" as const;
  return { userId, founder, growth, intern, role, kind };
}

export async function saveStaffMessage(input: {
  conversationId?: string;
  subject?: string;
  body?: string;
  visibility?: string;
  media?: { url: string; mimeType?: string; name?: string }[];
  recipientId?: string;
  audience?: string;
}) {
  const who = await actor();
  if (who.role === "none" || !who.userId) return { ok: false as const, error: "Sign in to send a SitGuru message." };
  const body = String(input.body || "").trim();
  const media = (input.media || []).filter((item) => String(item.url || "").startsWith("https://"));
  if (body.length < 1 && !media.length) return { ok: false as const, error: "Write a message or attach a file." };
  const sensitive = scanSensitive(body);
  if (sensitive.flag) return { ok: false as const, error: sensitive.message };
  const visibility = who.role === "intern" ? "participant" : input.visibility === "internal_note" ? "internal_note" : "participant";
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, first_name, last_name, full_name, avatar_url, profile_photo_url")
    .eq("id", who.userId)
    .maybeSingle();
  const knownSelf = KNOWN_STAFF_CHAT_SEATS.find((seat) => seat.id === who.userId);
  const firstName =
    knownSelf?.firstName ||
    chatDisplayName({
      firstName: profile?.first_name,
      lastName: profile?.last_name,
      fullName: profile?.full_name,
    });
  const avatarUrl = String(profile?.avatar_url || profile?.profile_photo_url || "");
  const preview = (body || (media[0]?.name ? `Attached ${media[0].name}` : "Attachment")).slice(0, 140);
  let conversationId = String(input.conversationId || "");
  let peerName = "";
  let peerAvatar = "";
  const recipientId = String(input.recipientId || "").trim();
  const requestedAudience = String(input.audience || "staff");
  if (recipientId === who.userId) return { ok: false as const, error: "Choose another recipient." };

  if (recipientId && !conversationId) {
    // Desk chat: Managers and Interns may click any listed person to SitGuru-chat.
    const { data: mine } = await supabaseAdmin.from("conversation_participants").select("conversation_id").eq("user_id", who.userId).limit(100);
    const mineIds = (mine || []).map((row) => String(row.conversation_id || "")).filter(Boolean);
    if (mineIds.length) {
      const { data: shared } = await supabaseAdmin
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", recipientId)
        .in("conversation_id", mineIds)
        .limit(1)
        .maybeSingle();
      if (shared?.conversation_id) conversationId = String(shared.conversation_id);
    }
    const { data: peer } = await supabaseAdmin
      .from("profiles")
      .select("id, first_name, last_name, full_name, email, avatar_url, profile_photo_url")
      .eq("id", recipientId)
      .maybeSingle();
    const knownPeer = KNOWN_STAFF_CHAT_SEATS.find((seat) => seat.id === recipientId);
    peerName =
      knownPeer?.firstName ||
      chatDisplayName({
        firstName: peer?.first_name,
        lastName: peer?.last_name,
        fullName: peer?.full_name,
        email: peer?.email,
      });
    peerAvatar =
      String(peer?.avatar_url || peer?.profile_photo_url || "").trim() ||
      staffAvatarFallback({ email: peer?.email, userId: recipientId });
  }

  // Resolve the actual membership on the server, including replies whose
  // composer sends a conversation ID without a recipient ID.
  let deliveryIds: string[] = [];
  if (conversationId) {
    const [{ data: existing, error: threadError }, { data: members, error: memberError }] = await Promise.all([
      supabaseAdmin.from("conversations").select("id,conversation_type,assigned_user_id,started_by_user_id,customer_id,guru_id").eq("id", conversationId).maybeSingle(),
      supabaseAdmin.from("conversation_participants").select("user_id").eq("conversation_id", conversationId),
    ]);
    if (threadError || memberError || !existing) return { ok: false as const, error: "That conversation is unavailable." };
    const participantIds = [...new Set([...(members || []).map(member => String(member.user_id || "")), String(existing.started_by_user_id || ""), String(existing.customer_id || ""), String(existing.guru_id || ""), String(existing.assigned_user_id || "")].filter(Boolean))];
    const involved = participantIds.includes(who.userId);
    const allowed = (who.founder || involved) && canAccessConversation({
      actor: who.role, actorId: who.userId,
      type: String(existing.conversation_type || "internal_direct") as ConversationType,
      participantIds,
      assignedUserId: String(existing.assigned_user_id || ""),
    });
    if (!allowed) return { ok: false as const, error: "That conversation is not yours." };
    deliveryIds = participantIds.filter(id => id !== who.userId);
    if (recipientId) {
      if (!deliveryIds.includes(recipientId)) return { ok: false as const, error: "That recipient is not part of this conversation." };
      deliveryIds = [recipientId];
    }
  }

  if (!conversationId) {
    const managerId = who.role === "intern"
      ? recipientId || who.intern?.managerUserId || null
      : recipientId || null;
    if (!managerId || managerId === who.userId) return { ok: false as const, error: "Choose a recipient first." };
    const audience = requestedAudience;
    const permittedAudiences: ChatAudience[] = who.role === "intern" ? ["staff", "admin"] : ["staff", "admin", "intern", "guru", "ambassador", "parent"];
    if (!permittedAudiences.includes(audience as ChatAudience)) return { ok: false as const, error: "That messaging audience is unavailable." };
    if (!(who.role === "intern" && managerId === who.intern?.managerUserId)) {
      // Use the same authorized directory as the composer. A caller cannot
      // substitute an arbitrary user ID to cause unsolicited notifications.
      const directory = await loadChatPeople({ audience: audience as ChatAudience, actorUserId: who.userId, actorKind: who.kind, query: peerName.toLowerCase() });
      if (!directory.some(person => person.id === managerId && person.canChat)) return { ok: false as const, error: "Choose a recipient from your SitGuru directory." };
    }
    deliveryIds = [managerId];
    const { data, error } = await supabaseAdmin
      .from("conversations")
      .insert({
        subject: String(input.subject || "").trim() || peerName || (who.role === "intern" ? "Note for my manager" : "SitGuru chat"),
        conversation_type:
          audience === "intern" || audience === "staff" || audience === "admin" || who.role === "intern"
            ? "internal_direct"
            : "community_direct",
        workflow_status: "open",
        started_by_user_id: who.userId,
        assigned_user_id: managerId,
        last_message_preview: preview,
        last_message_at: new Date().toISOString(),
        retention_class: "standard_internal",
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false as const, error: "The conversation could not be started." };
    conversationId = String(data.id);
    const { error: membershipError } = await supabaseAdmin.from("conversation_participants").insert([
      { conversation_id: conversationId, user_id: who.userId, role: who.role },
      ...(managerId ? [{ conversation_id: conversationId, user_id: managerId, role: audience || "growth" }] : []),
    ]);
    if (membershipError) return { ok: false as const, error: "The conversation participants could not be saved." };
  }

  const now = new Date().toISOString();
  const textBody = body || (media[0]?.name ? `Attached ${media[0].name}` : "Attachment");
  const { data: saved, error } = await supabaseAdmin.from("messages").insert({
    conversation_id: conversationId,
    sender_id: who.userId,
    recipient_id: deliveryIds.length === 1 ? deliveryIds[0] : null,
    content: textBody,
    body: textBody,
    visibility,
    media_urls: media.map((item) => item.url),
    media_mime_types: media.map((item) => item.mimeType || "application/octet-stream"),
    sender_name_snapshot: firstName,
    status: "unread",
    created_at: now,
  }).select("id").single();
  if (error || !saved?.id) return { ok: false as const, error: "The message could not be saved." };
  if (visibility === "participant") {
    const results = await Promise.allSettled(deliveryIds.map(async id => notifyMessageRecipient({
      userId: id, senderId: who.userId, messageId: String(saved.id), conversationId,
      messageText: textBody, senderName: firstName, recipientName: deliveryIds.length === 1 ? peerName : undefined,
      createdAt: now, href: await staffMessageRecipientHref(id, conversationId), source: "staff_message",
    })));
    if (results.some(result => result.status === "rejected")) console.warn("Some team message notification attempts failed");
  }
  const { data: thread } = await supabaseAdmin
    .from("conversations")
    .select("conversation_type,subject")
    .eq("id", conversationId)
    .maybeSingle();
  const liveAgent = String(thread?.conversation_type || "") === "live_agent";
  if (liveAgent && who.role !== "intern") {
    const { data: opener } = await supabaseAdmin
      .from("messages")
      .select("body,content,sender_id")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    const asked = String(opener?.body || opener?.content || thread?.subject || "").trim();
    if (asked && String(opener?.sender_id || "") !== who.userId) {
      void rememberChat({
        source: "live_agent",
        conversationId,
        actorUserId: who.userId,
        actorName: firstName,
        actorRole: "admin",
        question: asked,
        answer: textBody,
        compilable: true,
        preferAnswer: true,
      });
    }
  } else {
    void rememberChat({
      source: "staff",
      conversationId,
      actorUserId: who.userId,
      actorName: firstName,
      actorRole: who.role,
      question: String(input.subject || peerName || "").trim() || textBody,
      answer: textBody,
      compilable: false,
    });
  }
  await supabaseAdmin.from("conversations").update({
    last_message_preview: preview,
    last_message_at: now,
    updated_at: now,
  }).eq("id", conversationId);
  refreshMessages("/manager/messages");
  return {
    ok: true as const,
    conversationId,
    peerName,
    peerAvatar,
    message: {
      id: String(saved.id),
      author: firstName,
      avatarUrl,
      body: textBody,
      createdAt: now,
      internal: visibility === "internal_note",
      attachments: media.map((item) => ({ url: item.url, mimeType: item.mimeType || "", name: item.name || "Attachment" })),
    },
  };
}

export async function postStaffMessage(formData: FormData) {
  const home = messagesHome(formData);
  let media: { url: string; mimeType?: string; name?: string }[] = [];
  try {
    const parsed = JSON.parse(field(formData, "media") || "[]");
    if (Array.isArray(parsed)) media = parsed;
  } catch {
    media = [];
  }
  const saved = await saveStaffMessage({
    conversationId: field(formData, "conversationId"),
    subject: field(formData, "subject"),
    body: field(formData, "body"),
    visibility: field(formData, "visibility"),
    media,
  });
  if (!saved.ok) bounce(home, "error", saved.error);
  bounce(home, "ok", "Message sent.");
}

export async function resolveMessageReport(formData: FormData) {
  const who = await actor();
  if (!canModerate(who.role)) bounce("/admin/messages/moderation", "error", "Only the founder can review message reports.");
  const reportId = field(formData, "reportId");
  const action = field(formData, "action") || "resolve";
  await supabaseAdmin.from("message_reports").update({ status: "resolved" }).eq("id", reportId);
  await supabaseAdmin.from("messaging_moderation_events").insert({
    actor_id: who.userId,
    actor_role: "founder",
    action,
    report_id: reportId,
    note: field(formData, "note"),
  });
  revalidatePath("/admin/messages/moderation");
  bounce("/admin/messages/moderation", "ok", "Report updated. The original message was not rewritten.");
}

export async function assignConversation(formData: FormData) {
  const who = await actor();
  const home = messagesHome(formData);
  if (who.role === "none") bounce(home, "error", "You cannot assign this conversation.");
  const conversationId = field(formData, "conversationId");
  const assignee = field(formData, "assigneeId");
  await supabaseAdmin.from("conversations").update({
    assigned_user_id: assignee || null,
    assigned_by: who.userId,
    assigned_at: new Date().toISOString(),
    workflow_status: assignee ? "assigned" : "unassigned",
  }).eq("id", conversationId);
  refreshMessages(home);
  bounce(home, "ok", assignee ? "Conversation assigned." : "Conversation is unassigned.");
}

export async function saveMessagingPermission(formData: FormData) {
  const who = await actor();
  if (who.role === "none") bounce("/intern/manage", "error", "You cannot change messaging permissions.");
  const userId = field(formData, "userId");
  const level = field(formData, "level") || "none";
  const review = field(formData, "review") || "all";
  await supabaseAdmin.from("messaging_permissions").upsert({
    user_id: userId,
    permission_level: level,
    review_level: review,
    audiences: field(formData, "audiences"),
    updated_by: who.userId,
    updated_at: new Date().toISOString(),
  });
  revalidatePath("/intern/manage");
  bounce("/intern/manage", "ok", "Messaging permission saved.");
}

export async function reportMessage(formData: FormData) {
  const who = await actor();
  if (!who.userId) bounce(field(formData, "returnTo") || "/admin/messages", "error", "Sign in to report a message.");
  const route = who.role === "none" ? "founder" : "moderation_queue";
  await supabaseAdmin.from("message_reports").insert({
    message_id: field(formData, "messageId") || null,
    conversation_id: field(formData, "conversationId") || null,
    reporter_id: who.userId,
    reason: field(formData, "reason") || "Other",
    status: "open",
    route_to: field(formData, "targetIsManager") === "yes" ? "founder" : route,
  });
  bounce(field(formData, "returnTo") || "/admin/growth/messages", "ok", "Report sent to the founder review queue.");
}
