"use client";

import { useBrowserSnapshot } from "@/hooks/useBrowserSnapshot";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, MessageCircle, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SOUND_METADATA_KEY, cacheMessengerSound, getMessengerSound, playMessengerSound } from "@/lib/notifications/messenger-sounds";

type RealtimeMessagePayload = {
  id?: string | null;
  conversation_id?: string | null;
  sender_id?: string | null;
  recipient_id?: string | null;
  sender_role?: string | null;
  sender_role_snapshot?: string | null;
  sender_name_snapshot?: string | null;
  sender_email_snapshot?: string | null;
  content?: string | null;
  body?: string | null;
  message_type?: string | null;
  topic?: string | null;
  created_at?: string | null;
};

type AdminMessageRealtimeNotifierProps = {
  currentUserId: string;
  latestMessageId?: string | null;
  initialUnreadCount?: number;
  selectedConversationId?: string;
};

function normalizeText(value?: string | null) {
  return String(value || "").trim();
}

function normalizeRole(value?: string | null) {
  const clean = normalizeText(value).toLowerCase();

  if (!clean) return "";
  if (clean === "pet_parent" || clean === "pet parent" || clean === "client") {
    return "customer";
  }
  if (clean.includes("admin") || clean === "founder" || clean === "owner") {
    return "admin";
  }
  if (clean.includes("visitor") || clean.includes("homepage")) return "visitor";

  return clean;
}

function getSenderLabel(message: RealtimeMessagePayload) {
  const role = normalizeRole(message.sender_role || message.sender_role_snapshot);
  const snapshotName = normalizeText(message.sender_name_snapshot);
  const emailName = normalizeText(message.sender_email_snapshot).split("@")[0];

  if (role === "visitor") return snapshotName || emailName || "Homepage Visitor";
  if (role === "ambassador") return snapshotName || emailName || "Ambassador";
  if (role === "guru") return snapshotName || emailName || "Guru";
  if (role === "customer") return snapshotName || emailName || "Pet Parent";
  if (role === "admin") return snapshotName || emailName || "SitGuru Admin";

  return snapshotName || emailName || "SitGuru Message";
}

function getMessageText(message: RealtimeMessagePayload) {
  return normalizeText(message.content) || normalizeText(message.body) || "New SitGuru message";
}

function isHomepageMessenger(message: RealtimeMessagePayload) {
  const search = [message.message_type, message.topic]
    .map((item) => normalizeText(item).toLowerCase())
    .join(" ");

  return search.includes("homepage_messenger") || search.includes("homepage");
}

export default function AdminMessageRealtimeNotifier({
  currentUserId,
  latestMessageId,
  initialUnreadCount = 0,
  selectedConversationId,
}: AdminMessageRealtimeNotifierProps) {
  const router = useRouter();
  const [alertMessage, setAlertMessage] = useState<RealtimeMessagePayload | null>(null);
  const [connected, setConnected] = useState(false);
  const browserPermission = useBrowserSnapshot(
    () => typeof Notification !== "undefined" && Notification.permission === "granted",
    false,
  );
  const canRequestBrowserAlerts = useBrowserSnapshot(
    () => typeof Notification !== "undefined" && Notification.permission === "default",
    false,
  );
  const [permissionOverride, setNotificationsEnabled] = useState<boolean | null>(null);
  const notificationsEnabled = permissionOverride ?? browserPermission;
  const seenMessageIdsRef = useRef(new Set<string>(latestMessageId ? [latestMessageId] : []));
  const lastRefreshRef = useRef(0);

  const alertHref = useMemo(() => {
    const conversationId = normalizeText(alertMessage?.conversation_id);
    return conversationId ? `/admin/messages/${encodeURIComponent(conversationId)}` : "/admin/messages";
  }, [alertMessage]);

  function sendBrowserNotification(message: RealtimeMessagePayload) {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted" || !document.hidden) return;

    const conversationId = normalizeText(message.conversation_id);

    // Some mobile browsers expose Notification but do not support its constructor.
    try {
    const notification = new Notification("New SitGuru Message", {
      body: "You have a new SitGuru message.",
      tag: conversationId || normalizeText(message.id) || "sitguru-message",
      icon: "/images/sitguru-message-avatar.jpg",
    });

    notification.onclick = () => {
      window.focus();
      if (conversationId) {
        window.location.href = `/admin/messages/${encodeURIComponent(conversationId)}`;
      }
    };
    } catch {
      // Realtime inbox updates still work when OS alerts are unavailable.
    }
  }

  function refreshAdminInboxSoon() {
    const now = Date.now();

    if (now - lastRefreshRef.current < 2500) return;

    lastRefreshRef.current = now;
    window.setTimeout(() => {
      router.refresh();
    }, 450);
  }

  async function enableBrowserNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    try {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === "granted");
    } catch {
      setNotificationsEnabled(false);
    }
  }



  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => { if (active && data.user?.id === currentUserId) cacheMessengerSound(currentUserId, data.user.user_metadata?.[SOUND_METADATA_KEY]); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (session?.user.id === currentUserId) cacheMessengerSound(currentUserId, session.user.user_metadata?.[SOUND_METADATA_KEY]); });
    const channel = supabase
      .channel("sitguru-admin-message-center-live")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const nextMessage = payload.new as RealtimeMessagePayload;
          const messageId = normalizeText(nextMessage.id);
          const senderId = normalizeText(nextMessage.sender_id);
          const senderRole = normalizeRole(nextMessage.sender_role || nextMessage.sender_role_snapshot);

          if (!messageId || seenMessageIdsRef.current.has(messageId)) return;

          seenMessageIdsRef.current.add(messageId);

          if (senderId && senderId === currentUserId) {
            refreshAdminInboxSoon();
            return;
          }

          if (senderRole === "admin" && nextMessage.recipient_id !== currentUserId) {
            refreshAdminInboxSoon();
            return;
          }

          setAlertMessage(nextMessage);
          void playMessengerSound(getMessengerSound(currentUserId));
          sendBrowserNotification(nextMessage);
          refreshAdminInboxSoon();
        },
      )
      .subscribe((status) => setConnected(status === "SUBSCRIBED"));

    return () => {
      active = false;
      subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  const visibleAlert = alertMessage && alertMessage.conversation_id !== selectedConversationId
    ? alertMessage
    : null;

  return (
    <div className="shrink-0 border-b border-slate-200 bg-[#F8FAFC]">
      <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-0.5 px-3 sm:min-h-10 sm:px-4 sm:py-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600" role="status">
          <span className={`h-2 w-2 shrink-0 rounded-full ${connected ? "bg-emerald-600" : "bg-slate-400"}`} />
          {connected ? "Live" : "Connecting"}
          {initialUnreadCount > 0 ? (
            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-emerald-800">{initialUnreadCount} unread</span>
          ) : null}
        </div>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {!notificationsEnabled && canRequestBrowserAlerts && permissionOverride === null ? (
            <button
              type="button"
              onClick={enableBrowserNotifications}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              aria-label="Enable browser message alerts"
            >
              <Bell size={14} />
              <span>Enable alerts</span>
            </button>
          ) : null}
          <Link href="/account/settings#messenger-sounds" className="hidden min-h-9 items-center rounded-lg px-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 sm:inline-flex">Sounds</Link>
          <Link href="/admin/messages?view=history" className="hidden min-h-9 items-center rounded-lg px-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 sm:inline-flex">
            History
          </Link>
        </div>
      </div>
      {visibleAlert ? (
        <div className="flex min-w-0 items-center gap-2 border-t border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:px-4" role="status">
          <MessageCircle size={18} className="shrink-0 text-emerald-700" />
          <Link href={alertHref} onClick={() => setAlertMessage(null)} className="min-w-0 flex-1 py-1">
            <p className="truncate text-xs font-bold text-emerald-900">{isHomepageMessenger(visibleAlert) ? "Visitor" : "New message"} · {getSenderLabel(visibleAlert)}</p>
            <p className="truncate text-xs text-slate-600">{getMessageText(visibleAlert)}</p>
          </Link>
          <Link href={alertHref} onClick={() => setAlertMessage(null)} className="shrink-0 rounded-lg px-2 py-2 text-xs font-bold text-emerald-800">Open</Link>
          <button type="button" onClick={() => setAlertMessage(null)} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-white" aria-label="Dismiss message alert">
            <X size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
