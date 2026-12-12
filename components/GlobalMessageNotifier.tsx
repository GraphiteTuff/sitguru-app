"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Volume2, X } from "lucide-react";
import {
  canPlayPageSound,
  setAmbientAudioSession,
} from "@/lib/media/ambient-audio-session";

type MessageAlert = {
  id: string;
  conversationId: string;
  senderName: string;
  senderRole: string;
  preview: string;
  createdAt: string;
  href: string;
};

type AlertResponse = {
  userId?: string;
  alerts?: MessageAlert[];
  unreadCount?: number;
};

const POLL_INTERVAL_MS = 12000;
const STORAGE_KEY = "sitguru-last-message-alert-id";
const CHANNEL_NAME = "sitguru-message-alerts";

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getSafeRoleLabel(role: string) {
  const normalized = role.trim().toLowerCase();

  if (
    normalized === "admin" ||
    normalized === "super_admin" ||
    normalized === "super-admin"
  ) {
    return "SitGuru Admin";
  }

  if (normalized === "guru" || normalized === "provider" || normalized === "sitter") {
    return "Guru";
  }

  if (
    normalized === "customer" ||
    normalized === "pet_parent" ||
    normalized === "pet-parent" ||
    normalized === "pet parent" ||
    normalized === "client"
  ) {
    return "Pet Parent";
  }

  if (
    normalized.includes("growth") ||
    normalized.includes("social_community") ||
    normalized === "manager"
  ) {
    return "Growth Manager";
  }

  if (normalized === "ambassador" || normalized === "partner") {
    return "Ambassador";
  }

  if (normalized === "intern") {
    return "Intern";
  }

  return "SitGuru User";
}

/** Modern “You’ve Got Mail” — short two-note chime, never blocks the toast. */
function playYouveGotMailChime() {
  try {
    if (!canPlayPageSound()) return;

    setAmbientAudioSession();

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();
    const now = audioContext.currentTime;

    const ding = (freq: number, start: number, dur: number, peak: number) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + dur + 0.02);
    };

    ding(880, now, 0.22, 0.07);
    ding(1175, now + 0.16, 0.28, 0.09);
  } catch {
    // Audio should never block the message alert.
  }
}

export default function GlobalMessageNotifier() {
  const pathname = usePathname();
  const [userId, setUserId] = useState<string | null>(null);
  const [activeAlert, setActiveAlert] = useState<MessageAlert | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isHidden, setIsHidden] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const originalTitleRef = useRef<string>("");
  const lastAlertIdRef = useRef<string>("");
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const activeUserRef = useRef<string | null>(null);
  const currentThreadRef = useRef("");
  const fetchSequenceRef = useRef(0);
  currentThreadRef.current = pathname.startsWith("/messages/") || pathname.startsWith("/admin/messages/") ? pathname.split("/").pop() || "" : "";

  const visibleAlert = activeAlert && !isHidden && activeAlert.conversationId !== currentThreadRef.current ? activeAlert : null;

  const titlePrefix = useMemo(() => {
    if (unreadCount <= 0) return "";
    return `(${unreadCount}) `;
  }, [unreadCount]);

  const publishAlertAcrossTabs = useCallback((alert: MessageAlert) => {
    try {
      broadcastRef.current?.postMessage({
        type: "sitguru-new-message-alert",
        alert,
        userId: activeUserRef.current,
      });
    } catch {
      // Cross-tab sync should never block the local notification.
    }
  }, []);

  const showAlert = useCallback(
    (alert: MessageAlert, options?: { fromBroadcast?: boolean }) => {
      if (!alert?.id || !activeUserRef.current) return;
      if (lastAlertIdRef.current === alert.id) return;

      lastAlertIdRef.current = alert.id;
      try { window.localStorage.setItem(`${STORAGE_KEY}:${activeUserRef.current}`, alert.id); } catch { /* Private browsing may block storage. */ }
      if (alert.conversationId === currentThreadRef.current) return;

      setActiveAlert(alert);
      setIsHidden(false);

      if (soundEnabled && !options?.fromBroadcast) {
        playYouveGotMailChime();
      }

      if (!options?.fromBroadcast) {
        publishAlertAcrossTabs(alert);
      }

      if (!options?.fromBroadcast && document.hidden && "Notification" in window && Notification.permission === "granted") {
        try {
          new Notification("You've Got Mail", {
            body: `${alert.senderName}: ${alert.preview}`,
            icon: "/images/sitguru-message-avatar.jpg",
            tag: `sitguru-mail-${alert.conversationId || alert.id}`,
          });
        } catch {
          // Native browser notifications are optional.
        }
      }
    },
    [publishAlertAcrossTabs, soundEnabled],
  );

  const fetchAlerts = useCallback(async () => {
    if (!activeUserRef.current) return;
    const requestUser = activeUserRef.current;
    const sequence = ++fetchSequenceRef.current;
    return fetch("/api/messages/unread-alerts", {
        method: "GET",
        cache: "no-store",
      }).then(async (response) => {

      if (!response.ok) return;

      const data = (await response.json()) as AlertResponse;
      if (requestUser !== activeUserRef.current || sequence !== fetchSequenceRef.current || data.userId !== requestUser) return;
      const nextUnreadCount = Number(data.unreadCount || 0);

      setUnreadCount(Number.isFinite(nextUnreadCount) ? nextUnreadCount : 0);

      const alerts = Array.isArray(data.alerts) ? data.alerts : [];
      const newestAlert = alerts[0];

      if (!newestAlert?.id) return;

      let storedLastAlertId = "";
      try { storedLastAlertId = cleanText(window.localStorage.getItem(`${STORAGE_KEY}:${requestUser}`)); } catch { /* Storage is optional. */ }

      if (newestAlert.id !== storedLastAlertId) {
        showAlert(newestAlert);
      }
    }).catch(() => {
      // Silent fail so the app never crashes if the API is unavailable.
    });
  }, [showAlert]);

  useEffect(() => {
    let alive = true;
    const syncUser = (id: string | null) => {
      if (!alive || activeUserRef.current === id) return;
      activeUserRef.current = id;
      fetchSequenceRef.current++;
      lastAlertIdRef.current = "";
      setActiveAlert(null);
      setUnreadCount(0);
      setUserId(id);
      if (id) {
        try { lastAlertIdRef.current = cleanText(window.localStorage.getItem(`${STORAGE_KEY}:${id}`)); } catch { /* Storage is optional. */ }
      }
    };
    originalTitleRef.current = document.title;
    void supabase.auth.getUser().then(({data}) => syncUser(data.user?.id || null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => syncUser(session?.user?.id || null));
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!userId) return;
    const refresh = () => { void fetchAlerts(); };
    refresh();
    const channel = supabase.channel(`sitguru-message-alerts:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `recipient_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, refresh)
      .subscribe();
    const interval = window.setInterval(refresh, POLL_INTERVAL_MS);
    window.addEventListener("focus", refresh);
    window.addEventListener("sitguru:messages-refresh", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("sitguru:messages-refresh", refresh);
      document.removeEventListener("visibilitychange", refresh);
      void supabase.removeChannel(channel);
    };
  }, [fetchAlerts, userId]);

  useEffect(() => {
    if (!originalTitleRef.current) {
      originalTitleRef.current = document.title;
    }

    const cleanOriginalTitle = originalTitleRef.current.replace(/^\(\d+\)\s+/, "");

    if (titlePrefix) {
      document.title = `${titlePrefix}${cleanOriginalTitle}`;
    } else {
      document.title = cleanOriginalTitle;
    }
  }, [titlePrefix]);

  useEffect(() => {
    try {
      if (!userId) return;
      const channel = new BroadcastChannel(`${CHANNEL_NAME}:${userId}`);
      broadcastRef.current = channel;

      channel.onmessage = (event) => {
        const payload = event.data as {
          type?: string;
          alert?: MessageAlert;
          userId?: string;
        };

        if (payload?.type === "sitguru-new-message-alert" && payload.userId === activeUserRef.current && payload.alert) {
          showAlert(payload.alert, { fromBroadcast: true });
        }
      };

      return () => {
        channel.close();
        broadcastRef.current = null;
      };
    } catch {
      return undefined;
    }
  }, [showAlert, userId]);

  async function requestBrowserNotifications() {
    if (!("Notification" in window)) return;

    try {
      if (Notification.permission === "default") {
        await Notification.requestPermission();
      }
    } catch {
      // Browser notification permission is optional.
    }
  }

  if (!visibleAlert) return null;

  return (
    <div className="fixed left-3 right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[9999] mx-auto max-w-md sm:left-auto sm:right-5 sm:top-5">
      <div className="overflow-hidden rounded-[26px] border border-sky-200/80 bg-white shadow-2xl shadow-slate-950/15">
        <div className="flex items-start gap-3 bg-gradient-to-r from-[#EFF6FF] via-white to-[#F0FDF4] px-4 py-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-sm">
            <MessageCircle size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#2563EB]">
              You&apos;ve Got Mail
            </p>

            <h3 className="mt-1 truncate text-base font-black text-[#0F2744]">
              {visibleAlert.senderName || "SitGuru Message"}
            </h3>

            <p className="mt-1 text-xs font-bold text-slate-500">
              {getSafeRoleLabel(visibleAlert.senderRole)} · Incoming message
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsHidden(true)}
            className="rounded-full p-2 text-slate-500 transition hover:bg-white hover:text-slate-900"
            aria-label="Dismiss message alert"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-4 py-4">
          <p className="line-clamp-3 text-sm font-semibold leading-6 text-slate-700">
            {visibleAlert.preview || "You have a new SitGuru message."}
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
            <Link
              href={visibleAlert.href || `/messages/${visibleAlert.conversationId}`}
              onClick={() => setIsHidden(true)}
              className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#2563EB] px-5 py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#1D4ED8]"
            >
              Open Message
            </Link>

            <button
              type="button"
              onClick={() => {
                setSoundEnabled((current) => !current);
                void requestBrowserNotifications();
              }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-[#0F2744] transition hover:bg-[#EEF2F6]"
            >
              <Volume2 size={16} />
              {soundEnabled ? "Chime On" : "Chime Off"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}