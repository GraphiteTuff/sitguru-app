import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveAdminIdentityForUser } from "@/lib/admin/access";
import { canReadAdminMessages } from "@/lib/admin/messaging-access";
import { staffInboxPathForUser, messengerThreadHref } from "@/lib/messaging/staff-recipient-href";

export const dynamic = "force-dynamic";

type ProfileRow = {
  id: string;
  email?: string | null;
  full_name?: string | null;
  display_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  role?: string | null;
  user_role?: string | null;
  account_type?: string | null;
  type?: string | null;
};

type MessageRow = {
  id: string;
  conversation_id?: string | null;
  sender_id?: string | null;
  recipient_id?: string | null;
  recipient_role?: string | null;
  sender_role?: string | null;
  sender_role_snapshot?: string | null;
  sender_name_snapshot?: string | null;
  content?: string | null;
  body?: string | null;
  status?: string | null;
  read_at?: string | null;
  is_read?: boolean | null;
  is_deleted?: boolean | null;
  created_at?: string | null;
};

type ConversationParticipantRow = {
  conversation_id: string;
  user_id: string;
  role?: string | null;
  last_read_at?: string | null;
};

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeRole(role?: string | null) {
  const value = String(role || "").trim().toLowerCase();

  if (!value) return "";
  if (value === "provider" || value === "sitter") return "guru";

  if (
    value === "pet_parent" ||
    value === "pet-parent" ||
    value === "pet parent" ||
    value === "client" ||
    value === "pet_owner" ||
    value === "pet-owner"
  ) {
    return "customer";
  }

  if (
    value === "admin" ||
    value === "super_admin" ||
    value === "super-admin" ||
    value === "site_admin" ||
    value === "site-admin" ||
    value === "admin_user" ||
    value === "admin-user" ||
    value.includes("admin") ||
    value === "founder" ||
    value === "owner"
  ) {
    return "admin";
  }

  if (value === "partner" || value === "affiliate") {
    return "ambassador";
  }

  return value;
}

function getProfileRole(profile?: ProfileRow | null) {
  const normalized = normalizeRole(
    profile?.role || profile?.user_role || profile?.account_type || profile?.type,
  );

  if (normalized) return normalized;

  return "user";
}

function getProfileName(profile?: ProfileRow | null) {
  if (!profile) return "SitGuru User";

  const candidate =
    profile.full_name ||
    profile.display_name ||
    (profile.first_name && profile.last_name
      ? `${profile.first_name} ${profile.last_name}`
      : null) ||
    profile.first_name ||
    profile.last_name ||
    profile.email?.split("@")[0] ||
    "SitGuru User";

  return String(candidate).trim() || "SitGuru User";
}

function getMessageBody(message?: MessageRow | null) {
  if (!message) return "";

  return asString(message.content) || asString(message.body);
}

function getPreview(message?: MessageRow | null) {
  const body = getMessageBody(message)
    .replace(/\s+/g, " ")
    .trim();

  if (!body) return "You have a new SitGuru message.";

  return body.length > 160 ? `${body.slice(0, 157)}...` : body;
}

function isUnreadMessageForUser(
  message: MessageRow,
  currentUserId: string,
  lastReadAt?: string | null,
) {
  const status = asString(message.status).toLowerCase();

  if (!message.id) return false;
  if (message.is_deleted === true) return false;
  if (!message.conversation_id) return false;
  if (message.sender_id === currentUserId) return false;

  if (message.recipient_id && message.recipient_id !== currentUserId) {
    return false;
  }

  if (message.is_read === true || status === "read" || status === "archived") {
    return false;
  }

  if (message.read_at) return false;

  if (lastReadAt && message.created_at) {
    const created = new Date(message.created_at).getTime();
    const readAt = new Date(lastReadAt).getTime();
    if (Number.isFinite(created) && Number.isFinite(readAt) && created <= readAt) {
      return false;
    }
  }

  if (message.is_read === false) return true;

  return !message.read_at && status !== "read" && status !== "archived";
}

function getThreadHref({
  conversationId,
  currentUserRole,
}: {
  conversationId: string;
  currentUserRole: string;
}) {
  if (currentUserRole === "admin") {
    return `/admin/messages?c=${encodeURIComponent(conversationId)}`;
  }

  return `/messages/${encodeURIComponent(conversationId)}`;
}

async function safeRows<T>(query: PromiseLike<{ data: unknown; error: unknown }>) {
  try {
    const result = await query;

    if (result.error || !Array.isArray(result.data)) {
      return [] as T[];
    }

    return result.data as T[];
  } catch {
    return [] as T[];
  }
}

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        {
          alerts: [],
          unreadCount: 0,
        },
        { status: 200 },
      );
    }

    const currentProfileResult = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const currentProfile = (currentProfileResult.data || null) as ProfileRow | null;
    const identity = await resolveAdminIdentityForUser(user);
    const currentUserRole = getProfileRole(currentProfile);
    const canUseAdminInbox = canReadAdminMessages(identity);

    const participantRows = await safeRows<ConversationParticipantRow>(
      supabaseAdmin
        .from("conversation_participants")
        .select("conversation_id,user_id,role,last_read_at")
        .eq("user_id", user.id)
        .limit(1000),
    );

    const lastReadByConversation = new Map<string, string>();
    const participantConversationIds = participantRows
      .map((row) => {
        const conversationId = asString(row.conversation_id);
        const lastReadAt = asString(row.last_read_at);
        if (conversationId && lastReadAt) {
          lastReadByConversation.set(conversationId, lastReadAt);
        }
        return conversationId;
      })
      .filter(Boolean);

    // Explicitly addressed messages also belong to this authenticated user,
    // including older threads with missing conversation participant records.
    const messageColumns = "id,conversation_id,sender_id,recipient_id,sender_role,sender_role_snapshot,sender_name_snapshot,recipient_role,content,body,status,read_at,is_read,is_deleted,created_at";
    const incoming = () => supabaseAdmin.from("messages").select(messageColumns)
      .or("is_read.eq.false,is_read.is.null")
      .or("is_deleted.eq.false,is_deleted.is.null")
      .eq("visibility", "participant")
      .is("read_at", null)
      .or("status.is.null,status.not.in.(read,archived)")
      .order("created_at", { ascending: false });
    const [directMessages, participantMessages] = await Promise.all([
      safeRows<MessageRow>(incoming().eq("recipient_id", user.id).limit(200)),
      participantConversationIds.length
        ? safeRows<MessageRow>(incoming().in("conversation_id", participantConversationIds).is("recipient_id", null).limit(200))
        : Promise.resolve([] as MessageRow[]),
    ]);
    const recentMessages = Array.from(new Map(
      [...directMessages, ...participantMessages].map(message => [message.id, message]),
    ).values()).sort((a, b) => asString(b.created_at).localeCompare(asString(a.created_at)));

    const unreadMessages = recentMessages.filter((message) =>
      isUnreadMessageForUser(
        message,
        user.id,
        lastReadByConversation.get(asString(message.conversation_id)) || null,
      ),
    );

    const senderIds = Array.from(
      new Set(
        unreadMessages
          .map((message) => asString(message.sender_id))
          .filter(Boolean),
      ),
    );

    const senderProfiles =
      senderIds.length > 0
        ? await safeRows<ProfileRow>(
            supabaseAdmin.from("profiles").select("*").in("id", senderIds),
          )
        : [];

    const senderProfileMap = new Map<string, ProfileRow>();

    senderProfiles.forEach((profile) => {
      if (profile.id) {
        senderProfileMap.set(profile.id, profile);
      }
    });

    const alertConversationIds = [...new Set(unreadMessages.slice(0, 5).map(message => asString(message.conversation_id)).filter(Boolean))];
    const teamThreads = alertConversationIds.length ? await safeRows<{ id: string; conversation_type?: string | null }>(supabaseAdmin.from("conversations").select("id,conversation_type").in("id", alertConversationIds)) : [];
    const teamThreadIds = new Set(teamThreads.filter(thread => Boolean(thread.conversation_type) && thread.conversation_type !== "marketplace").map(thread => thread.id));
    const staffInbox = teamThreadIds.size > 0 ? await staffInboxPathForUser(user, identity) : null;
    const alerts = unreadMessages.slice(0, 5).map((message) => {
      const senderId = asString(message.sender_id);
      const senderProfile = senderProfileMap.get(senderId) || null;

      const senderName =
        asString(message.sender_name_snapshot) ||
        getProfileName(senderProfile) ||
        "SitGuru User";

      const senderRole =
        normalizeRole(message.sender_role || message.sender_role_snapshot) ||
        getProfileRole(senderProfile);

      const conversationId = asString(message.conversation_id);

      return {
        id: message.id,
        conversationId,
        senderName,
        senderRole,
        preview: getPreview(message),
        createdAt: asString(message.created_at),
        href: staffInbox && teamThreadIds.has(conversationId) ? messengerThreadHref(conversationId, staffInbox) : getThreadHref({
          conversationId,
          currentUserRole: canUseAdminInbox && (normalizeRole(message.recipient_role) === "admin" || participantRows.some(row => row.conversation_id === conversationId && normalizeRole(row.role) === "admin")) ? "admin" : currentUserRole === "admin" ? "user" : currentUserRole,
        }),
      };
    });

    return NextResponse.json({
      userId: user.id,
      alerts,
      unreadCount: unreadMessages.length,
    });
  } catch (error) {
    console.error("Unread message alerts error:", error);

    return NextResponse.json(
      {
        alerts: [],
        unreadCount: 0,
      },
      { status: 200 },
    );
  }
}