"use client";

/**
 * Pack-themed homepage floating SitGuru AI chat bubble.
 * Streams via Vercel AI SDK useChat → /api/chat/send.
 */

import MobilePopupDismiss from "@/components/portal/MobilePopupDismiss";
import { useBrowserSnapshot } from "@/hooks/useBrowserSnapshot";
import { useHasHydrated } from "@/hooks/useHasHydrated";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { useChat, type Message } from "ai/react";
import { usePathname } from "next/navigation";
import { SafeAssistantBubble } from "@/components/messaging/ChatBubbleErrorBoundary";
import {
  CompanionAssistantBubbleBody,
  COMPANION_ROGUE_PANEL_CLASS,
} from "@/components/messaging/CompanionAssistantBubbleBody";
import { type HomepageCtaContext } from "@/lib/chat/homepage-cta";
import {
  COMMUNITY_EVENT_FAQ_CHIPS,
  isCommunityCompanionPath,
} from "@/lib/ai/community-events-faqs";
import { readStoredCommunityEventCompanion } from "@/components/community/CommunityEventCompanionSeed";
import {
  SIMULATION_NAME_PROMPT,
  buildHomepageSimulationReply,
} from "@/lib/chat/homepage-simulation";
import {
  extractVisitorPreferredName,
  formatDisplayName,
  isConversationalGreeting,
  isReservedPreferredName,
  isWellbeingReply,
  sanitizePreferredName,
} from "@/lib/chat/homepage-name";
import {
  clearRogueOpeningGreetingSession,
  isRogueOpeningGreeting,
  pickRogueOpeningGreeting,
  pickRogueReturningGreeting,
  ROGUE_GREETING_PLACEHOLDER,
} from "@/lib/chat/rogue-greetings";
import {
  inferRogueUserTypeFromIntent,
  persistRogueUserType,
  readStoredRogueUserType,
  type RogueUserTypeLabel,
} from "@/lib/chat/rogue-user-type";
import {
  mergeCompanionIntentRole,
  primaryCompanionRole,
  stripDisallowedCompanionCtas,
  uniqueCompanionRoles,
  type CompanionViewerContext,
} from "@/lib/chat/companion-auth";
import { supabase } from "@/lib/supabase";
import {
  COMPANION_BENEFITS_USER_PROMPT,
  getCompanionBenefitsChip,
} from "@/lib/companions/companion-benefits";
import { resolveCompanionGrowthFaqAnswer } from "@/lib/ai/companion-growth-faqs";
import { useCompanionTypingReply } from "@/hooks/useCompanionTypingReply";
import { CompanionTypingBubble } from "@/components/messaging/CompanionTypingBubble";
import {
  OPEN_COMPANION_CHAT_EVENT,
  type OpenCompanionChatDetail,
} from "@/lib/companions/open-companion-chat";
import {
  getCareMatchingChipsForThread,
  hasMatchingIntakeMarker,
  joinRecentUserTexts,
  buildCareMatchingAsk,
  parseCareMatchingIntake,
} from "@/lib/chat/care-matching-intake";
import { looksLikeUsLocationReply } from "@/lib/gurus/guru-chat-snapshot";
import {
  clearCompanionIdentityStorage,
  COMPANION_CHAT_LEGACY_KEY,
  COMPANION_CHAT_STORAGE_KEY,
  COMPANION_NAME_STORAGE_KEY,
  COMPANION_SESSION_CLEARED_EVENT,
} from "@/lib/chat/clear-companion-session";
import { isCompactRogueLauncherPath } from "@/lib/customer/pet-parent-chrome";

const BRAND_GREEN = "#0D5C3A";
const STORAGE_KEY = COMPANION_CHAT_STORAGE_KEY;
const NAME_STORAGE_KEY = COMPANION_NAME_STORAGE_KEY;
const LEGACY_HISTORY_KEY = COMPANION_CHAT_LEGACY_KEY;
const ROGUE_AVATAR_SRC = "/images/rogue-avatar.png";
const ACTIVE_COMPANION = "rogue" as const;
const ROGUE_BENEFITS_CHIP = getCompanionBenefitsChip(ACTIVE_COMPANION);

/** Clean Title Case chip labels for the compact horizontal rail. */
const CARE_INTENT_CHIPS = [
  {
    label: "Drop-in Visits",
    content: "Looking for Drop-in Visits",
  },
  {
    label: "Dog Walks",
    content: "Looking for Dog Walks",
  },
  {
    label: "Overnight",
    content: "Looking for Overnight Stays",
  },
  {
    label: "Boarding",
    content: "Looking for Boarding",
  },
  {
    label: ROGUE_BENEFITS_CHIP.label,
    content: ROGUE_BENEFITS_CHIP.prompt,
  },
  {
    label: "SitGuru features",
    content: "What features does SitGuru offer?",
  },
  {
    label: "Follow us",
    content: "Where can I follow SitGuru on social media?",
  },
  {
    label: "Email updates",
    content: "How do I subscribe for email updates?",
  },
] as const;

const JOIN_PACK_CHIPS = [
  {
    label: "Sitter",
    content: "Want to register as a Sitter",
  },
  {
    label: "Dog Walker",
    content: "Want to register as a Dog Walker",
  },
  {
    label: "Trainer",
    content: "Want to register as a Trainer",
  },
] as const;

const AMBASSADOR_CHIPS = [
  {
    label: "Community",
    content: "Want to join as a Community Ambassador",
  },
  {
    label: "Student",
    content: "Want to join as a Student Ambassador",
  },
  {
    label: "Veteran",
    content: "Want to join as a Veteran Ambassador",
  },
] as const;

const COMMUNITY_INTENT_CHIPS = [
  ...COMMUNITY_EVENT_FAQ_CHIPS.map((chip) => ({
    label: chip.label,
    content: chip.question,
    tone: "community" as const,
  })),
  {
    label: ROGUE_BENEFITS_CHIP.label,
    content: ROGUE_BENEFITS_CHIP.prompt,
    tone: "community" as const,
  },
] as const;

type IntentChipTone = "care" | "provider" | "ambassador" | "community";

const ALL_INTENT_CHIPS: ReadonlyArray<{
  label: string;
  content: string;
  tone: IntentChipTone;
}> = [
  ...CARE_INTENT_CHIPS.map((chip) => ({ ...chip, tone: "care" as const })),
  ...JOIN_PACK_CHIPS.map((chip) => ({ ...chip, tone: "provider" as const })),
  ...AMBASSADOR_CHIPS.map((chip) => ({
    ...chip,
    tone: "ambassador" as const,
  })),
];

const INTENT_CHIP_CLASS =
  "min-h-[44px] px-4 py-2.5 bg-[#0D5C3A] text-white text-sm font-medium rounded-full shadow-sm hover:bg-opacity-95 active:scale-95 transition-all whitespace-nowrap flex-shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";

function sanitizeFirstName(raw: string): string {
  const extracted = extractVisitorPreferredName(raw);
  if (extracted) return formatDisplayName(extracted);
  const clean = sanitizePreferredName(raw);
  if (!clean || isReservedPreferredName(clean)) return "";
  return formatDisplayName(clean);
}

function readStoredFirstName(opts?: { guestSessionOnly?: boolean }): string {
  try {
    if (!opts?.guestSessionOnly) {
      const fromLocal = sanitizeFirstName(
        localStorage.getItem(NAME_STORAGE_KEY) || "",
      );
      if (fromLocal && !isReservedPreferredName(fromLocal)) return fromLocal;
    }
    const fromSession = sanitizeFirstName(
      sessionStorage.getItem(NAME_STORAGE_KEY) || "",
    );
    if (fromSession && !isReservedPreferredName(fromSession)) return fromSession;
    // Clear bad persisted values like "Rogue"
    if (!opts?.guestSessionOnly) {
      localStorage.removeItem(NAME_STORAGE_KEY);
    }
    sessionStorage.removeItem(NAME_STORAGE_KEY);
    return "";
  } catch {
    return "";
  }
}

function persistFirstName(name: string, authenticated = false) {
  const clean = sanitizeFirstName(name);
  if (!clean) return;
  try {
    sessionStorage.setItem(NAME_STORAGE_KEY, clean);
    if (authenticated) {
      localStorage.setItem(NAME_STORAGE_KEY, clean);
    } else {
      // Guests must not leave a durable name for the next logout/login cycle.
      localStorage.removeItem(NAME_STORAGE_KEY);
    }
  } catch {
    // ignore quota
  }
}

function buildWelcome(name: string, opts?: { forceNewGreeting?: boolean }): Message {
  const safe = name && !isReservedPreferredName(name) ? formatDisplayName(name) : "";
  // Named session → skip name collection; open with a fresh returning vibe.
  if (!safe) {
    return {
      id: "welcome-name",
      role: "assistant",
      // Random matrix is selected only after client mount (see useEffect).
      content:
        typeof window === "undefined"
          ? ROGUE_GREETING_PLACEHOLDER
          : pickRogueOpeningGreeting(Boolean(opts?.forceNewGreeting)),
    };
  }
  return {
    id: "welcome",
    role: "assistant",
    content:
      typeof window === "undefined"
        ? ROGUE_GREETING_PLACEHOLDER
        : pickRogueReturningGreeting(safe),
  };
}

/** Pre-mount / SSR-safe first thread message — randomized greeting injected in useEffect. */
function buildGreetingPlaceholder(): Message {
  return {
    id: "welcome-pending",
    role: "assistant",
    content: ROGUE_GREETING_PLACEHOLDER,
  };
}

function SitGuruAvatar({
  className = "h-8 w-8",
}: {
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ROGUE_AVATAR_SRC}
      alt="Rogue"
      width={64}
      height={64}
      className={`rounded-full overflow-hidden flex-shrink-0 object-cover ${className}`}
      style={{ objectPosition: "50% 28%" }}
      aria-hidden="true"
    />
  );
}

function AssistantRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-end gap-2 ${className}`.trim()}>
      <SitGuruAvatar className="h-8 w-8 rounded-full overflow-hidden flex-shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

async function auditTranscriptToBackend(params: {
  messages: Message[];
  clientFirstName: string;
}) {
  try {
    await fetch("/api/chat/homepage-lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auditTranscript: true,
        client_first_name: params.clientFirstName || undefined,
        companion: "rogue",
        pagePath:
          typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : "/",
        history: params.messages
          .filter((m) => m.role === "user" || m.role === "assistant")
          .map((m) => ({ role: m.role, content: m.content })),
        message: "[session_closed]",
      }),
      keepalive: true,
    });
  } catch {
    // never block UI close on audit
  }
}

export default function HomepageChatBubble() {
  const pathname = usePathname();
  const isCommunityPage = isCommunityCompanionPath(pathname);
  const compactLauncher = isCompactRogueLauncherPath(pathname);
  const mounted = useHasHydrated();
  const [open, setOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const [clientFirstName, setClientFirstName] = useState("");
  const [awaitingName, setAwaitingName] = useState(false);
  const [userType, setUserType] = useState<RogueUserTypeLabel>("Guest Pet Parent");
  const [viewer, setViewer] = useState<CompanionViewerContext>({
    isAuthenticated: false,
    firstName: null,
    roles: ["Guest Pet Parent"],
  });
  const [eventCompanion, setEventCompanion] = useState(
    () => readStoredCommunityEventCompanion(),
  );
  const [activeCompanion] = useState<typeof ACTIVE_COMPANION>(ACTIVE_COMPANION);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const clientFirstNameRef = useRef("");
  const userTypeRef = useRef<RogueUserTypeLabel>("Guest Pet Parent");
  const viewerRef = useRef<CompanionViewerContext>(viewer);
  const benefitsChip = getCompanionBenefitsChip(activeCompanion);

  const ctaContext = useMemo<HomepageCtaContext>(
    () => ({
      pagePath: pathname || "/",
      eventSlug: eventCompanion?.slug,
      eventId: eventCompanion?.id,
      viewer,
    }),
    [eventCompanion?.id, eventCompanion?.slug, pathname, viewer],
  );

  const intentChips = useMemo(
    () => (isCommunityPage ? COMMUNITY_INTENT_CHIPS : ALL_INTENT_CHIPS),
    [isCommunityPage],
  );

  const {
    messages,
    setMessages,
    input,
    setInput,
    handleInputChange,
    handleSubmit,
    append,
    stop,
    isLoading,
  } = useChat({
    api: "/api/chat/send",
    // Stable placeholder — real randomized matrix greeting is injected after mount.
    initialMessages: [buildGreetingPlaceholder()],
    body: {
      channel: "HOMEPAGE_LEAD",
      companion: "rogue",
      pagePath: pathname || "/",
    },
    onError: () => {
      // Never re-ask for a name when session already has one; prefer chip-aware sim.
      setMessages((prev) => {
        const lastUser = [...prev].reverse().find((m) => m.role === "user");
        const name = clientFirstNameRef.current || readStoredFirstName();
        const careThread = joinRecentUserTexts(prev, lastUser?.content);
        const content = buildHomepageSimulationReply({
          clientFirstName: name || undefined,
          lastUserText: lastUser?.content || undefined,
          careThread,
        });
        // Guard: named visitors must never see the name-collection fallback string.
        const safeContent =
          name &&
          (content === SIMULATION_NAME_PROMPT || isRogueOpeningGreeting(content))
            ? pickRogueReturningGreeting(name)
            : content;
        return [
          ...prev,
          {
            id: `sim-${Date.now()}`,
            role: "assistant" as const,
            content: safeContent,
          },
        ];
      });
    },
  });

  const {
    sendLocalReply,
    isTyping,
    hideStreamingContent,
    isBusy,
    cancelPendingReply,
  } = useCompanionTypingReply<Message>({
    setMessages,
    isLoading,
    idPrefix: "rogue",
  });

  useEffect(() => {
    clientFirstNameRef.current = clientFirstName;
  }, [clientFirstName]);

  useEffect(() => {
    userTypeRef.current = userType;
    persistRogueUserType(userType);
  }, [userType]);

  useEffect(() => {
    viewerRef.current = viewer;
  }, [viewer]);

  function setRogueUserType(next: RogueUserTypeLabel) {
    userTypeRef.current = next;
    setUserType(next);
  }

  function applyIntentUserType(content: string) {
    const inferred = inferRogueUserTypeFromIntent(content);
    const next = mergeCompanionIntentRole(
      userTypeRef.current || userType,
      inferred,
      viewerRef.current,
    );
    if (next !== (userTypeRef.current || userType)) {
      setRogueUserType(next);
    }
  }

  /** Always send the latest preferred name + audience type so Rogue can adapt. */
  function chatRequestOptions() {
    const name = clientFirstNameRef.current || clientFirstName;
    const role = userTypeRef.current || userType || "Guest Pet Parent";
    const pagePath =
      pathname ||
      (typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : "/");
    const storedEvent = readStoredCommunityEventCompanion();
    return {
      body: {
        channel: "HOMEPAGE_LEAD",
        companion: "rogue",
        pagePath,
        client_first_name: name || undefined,
        user_role: role,
        user_type: role,
        userRole: role,
        ...(isCommunityCompanionPath(pagePath) && storedEvent
          ? {
              community_event_slug: storedEvent.slug,
              community_event_id: storedEvent.id,
              community_event_title: storedEvent.title,
              community_event_city: storedEvent.city || undefined,
              community_event_state: storedEvent.state || undefined,
            }
          : {}),
      },
    };
  }

  const companionSnapshot = useBrowserSnapshot(() => JSON.stringify(readStoredCommunityEventCompanion()), null);
  const [previousCompanionSnapshot, setPreviousCompanionSnapshot] = useState<string | null>(null);
  if (companionSnapshot !== previousCompanionSnapshot) {
    setPreviousCompanionSnapshot(companionSnapshot);
    setEventCompanion(companionSnapshot ? JSON.parse(companionSnapshot) as ReturnType<typeof readStoredCommunityEventCompanion> : null);
  }

  function resetToGuestCompanion() {
    clearCompanionIdentityStorage();
    clientFirstNameRef.current = "";
    setClientFirstName("");
    setAwaitingName(true);
    setRogueUserType("Guest Pet Parent");
    const nextViewer: CompanionViewerContext = {
      isAuthenticated: false,
      firstName: null,
      roles: ["Guest Pet Parent"],
    };
    viewerRef.current = nextViewer;
    setViewer(nextViewer);
    setMessages([buildWelcome("", { forceNewGreeting: true })]);
    setHasUnread(true);
  }

  useEffect(() => {
    // Resolve auth first — guests must not reuse a prior signed-in name.
    void (async () => {
      try {
        const { data: auth } = await supabase.auth.getUser();
        const uid = auth.user?.id;

        if (!uid) {
          // Drop prior auth name + chat; ask for name again as a guest.
          clearCompanionIdentityStorage();
          clientFirstNameRef.current = "";
          setClientFirstName("");
          setAwaitingName(true);
          setRogueUserType("Guest Pet Parent");
          setViewer({
            isAuthenticated: false,
            firstName: null,
            roles: ["Guest Pet Parent"],
          });
          setMessages([buildWelcome("", { forceNewGreeting: true })]);
          return;
        }

        const storedType = readStoredRogueUserType();
        setRogueUserType(
          storedType === "Guest Pet Parent" ? "Pet Parent" : storedType,
        );

        // Optimistic: authenticated ⇒ suppress parent signup until roles load.
        const optimistic: CompanionViewerContext = {
          isAuthenticated: true,
          firstName: readStoredFirstName() || null,
          roles:
            storedType === "Guest Pet Parent" ? ["Pet Parent"] : [storedType],
        };
        viewerRef.current = optimistic;
        setViewer(optimistic);
        setRogueUserType(primaryCompanionRole(optimistic.roles, "Pet Parent"));
        if (optimistic.firstName) {
          clientFirstNameRef.current = optimistic.firstName;
          setClientFirstName(optimistic.firstName);
          setAwaitingName(false);
        } else {
          setAwaitingName(true);
        }

        const [{ data: roles }, { data: profile }] = await Promise.all([
          supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", uid)
            .limit(12),
          supabase
            .from("profiles")
            .select("first_name, full_name")
            .eq("id", uid)
            .maybeSingle(),
        ]);

        const roleLabels = uniqueCompanionRoles([
          ...(roles || []).map((r) => r.role),
          storedType,
        ]);
        const primary = primaryCompanionRole(roleLabels, "Pet Parent");
        setRogueUserType(primary);

        const meta = auth.user?.user_metadata || {};
        const metaFirst =
          typeof meta.first_name === "string"
            ? meta.first_name
            : typeof meta.full_name === "string"
              ? String(meta.full_name).split(/\s+/)[0]
              : "";
        const profileFirst =
          sanitizeFirstName(profile?.first_name || "") ||
          sanitizeFirstName(
            String(profile?.full_name || "").split(/\s+/)[0] || "",
          ) ||
          "";
        const authName =
          sanitizeFirstName(profileFirst) ||
          sanitizeFirstName(metaFirst) ||
          readStoredFirstName() ||
          "";

        if (authName) {
          persistFirstName(authName, true);
          clientFirstNameRef.current = authName;
          setClientFirstName(authName);
          setAwaitingName(false);
        } else {
          // Logged in but no name on file — ask once, still auth-aware for CTAs.
          setAwaitingName(true);
        }

        const nextViewer: CompanionViewerContext = {
          isAuthenticated: true,
          firstName: authName || null,
          roles: roleLabels.length ? roleLabels : ["Pet Parent"],
        };
        viewerRef.current = nextViewer;
        setViewer(nextViewer);

        // Restore chat history only for authenticated sessions.
        try {
          const raw = sessionStorage.getItem(STORAGE_KEY);
          if (!raw) {
            setMessages([buildWelcome(authName)]);
            return;
          }
          const parsed = JSON.parse(raw) as {
            messages?: Message[];
            client_first_name?: string;
          };
          const restoredName =
            sanitizeFirstName(parsed.client_first_name || "") || authName;
          if (restoredName) {
            persistFirstName(restoredName, true);
            setClientFirstName(restoredName);
            setAwaitingName(false);
          }
          if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
            const onlyPlaceholder =
              parsed.messages.length === 1 &&
              parsed.messages[0]?.role === "assistant" &&
              (parsed.messages[0]?.content === ROGUE_GREETING_PLACEHOLDER ||
                !String(parsed.messages[0]?.content || "").trim());
            if (onlyPlaceholder) {
              setMessages([buildWelcome(restoredName)]);
            } else {
              setMessages(parsed.messages);
              setHasUnread(false);
            }
          } else {
            setMessages([buildWelcome(restoredName)]);
          }
        } catch {
          setMessages([buildWelcome(authName)]);
        }
      } catch {
        resetToGuestCompanion();
      }
    })();
  }, [setMessages]);

  // Logout / explicit clear → drop name and re-ask as a fresh guest.
  useEffect(() => {
    function onCleared() {
      resetToGuestCompanion();
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        // Storage may already be cleared by Header logout; always reset UI.
        resetToGuestCompanion();
      }
    });

    window.addEventListener(COMPANION_SESSION_CLEARED_EVENT, onCleared);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener(COMPANION_SESSION_CLEARED_EVENT, onCleared);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset on auth events only
  }, [setMessages]);

  useEffect(() => {
    if (!mounted) return;
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          messages,
          client_first_name: clientFirstName || undefined,
        }),
      );
    } catch {
      // ignore quota
    }
  }, [mounted, messages, clientFirstName]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 180);
    return () => window.clearTimeout(t);
  }, [open]);

  /** Keep the composer focused so visitors can type the next message without re-clicking. */
  function focusComposer(delayMs = 0) {
    if (!open) return;
    window.setTimeout(() => {
      const el = inputRef.current;
      if (!el || el.disabled) return;
      el.focus({ preventScroll: true });
    }, delayMs);
  }

  // After Rogue finishes streaming (or any load ends), restore caret to the input.
  const wasLoadingRef = useRef(false);
  useEffect(() => {
    if (!open) {
      wasLoadingRef.current = false;
      return;
    }
    if (wasLoadingRef.current && !isLoading) {
      focusComposer(30);
    }
    wasLoadingRef.current = isLoading;
  }, [isLoading, open]);

  const showIntentChips = useMemo(
    () => !isBusy,
    [isBusy],
  );

  const [revealedMatchingChips, setRevealedMatchingChips] = useState<string | null>(null);

  const matchingThreadText = useMemo(() => {
    return messages
      .filter((message) => message.role === "user")
      .slice(-6)
      .map((message) => String(message.content || "").trim())
      .filter(Boolean)
      .join(" \n ");
  }, [messages]);

  const matchingStepChips = useMemo(
    () => getCareMatchingChipsForThread(matchingThreadText),
    [matchingThreadText],
  );

  const latestAssistantContent = [...messages].reverse().find(message => message.role === "assistant")?.content;
  const matchingChipsReady = Boolean(latestAssistantContent && latestAssistantContent === revealedMatchingChips);

  const showMatchingChips = useMemo(() => {
    if (!showIntentChips || !matchingChipsReady) return false;
    if (!matchingStepChips.length) return false;
    const lastAssistant = [...messages]
      .reverse()
      .find((message) => message.role === "assistant");
    return hasMatchingIntakeMarker(lastAssistant?.content);
  }, [
    matchingChipsReady,
    matchingStepChips.length,
    messages,
    showIntentChips,
  ]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (!el) return;

    const scrollToBottom = () => {
      el.scrollTop = el.scrollHeight;
    };

    scrollToBottom();
    // Keep pinned to the latest AI text while typewriter / chips grow the DOM.
    const observer = new MutationObserver(scrollToBottom);
    observer.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => observer.disconnect();
  }, [open, messages, isLoading, isBusy, matchingChipsReady, showMatchingChips]);

  useEffect(() => {
    const lastAssistant = [...messages]
      .reverse()
      .find((message) => message.role === "assistant");
    if (
      !lastAssistant ||
      !hasMatchingIntakeMarker(lastAssistant.content) ||
      !matchingStepChips.length
    ) {
      return;
    }

    const words = String(lastAssistant.content || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    const delay = Math.min(2800, Math.max(700, words * 52 + 200));
    const timer = window.setTimeout(() => setRevealedMatchingChips(lastAssistant.content), delay);
    return () => window.clearTimeout(timer);
  }, [matchingStepChips.length, messages]);

  function openPanel() {
    setOpen(true);
    setHasUnread(false);
    const onlyPlaceholder =
      messages.length === 0 ||
      (messages.length === 1 &&
        messages[0]?.role === "assistant" &&
        (messages[0]?.content === ROGUE_GREETING_PLACEHOLDER ||
          !String(messages[0]?.content || "").trim()));
    if (onlyPlaceholder) {
      const name = clientFirstName || readStoredFirstName();
      setMessages([buildWelcome(name, { forceNewGreeting: true })]);
      setAwaitingName(!name);
    }
  }

  useEffect(() => {
    function onOpenCompanionChat(event: Event) {
      const detail = (event as CustomEvent<OpenCompanionChatDetail>).detail;
      if (detail?.companion && detail.companion !== "rogue") return;
      openPanel();
    }

    window.addEventListener(OPEN_COMPANION_CHAT_EVENT, onOpenCompanionChat);

    let animationFrame = 0;
    try {
      const params = new URLSearchParams(window.location.search);
      const chat = params.get("chat")?.trim().toLowerCase();
      if (chat === "rogue") {
        animationFrame = window.requestAnimationFrame(() => {
          openPanel();
          params.delete("chat");
          const next = `${window.location.pathname}${
            params.toString() ? `?${params}` : ""
          }${window.location.hash || ""}`;
          window.history.replaceState({}, "", next);
        });
      }
    } catch {
      // ignore
    }

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener(OPEN_COMPANION_CHAT_EVENT, onOpenCompanionChat);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once on mount / event
  }, []);

  /** Minimize only — never clear history or block with confirm (X must always work). */
  function handleMinimizeChat() {
    setOpen(false);
  }

  function handleEndAndClearChat() {
    const confirmClose = window.confirm(
      "End this chat and clear the conversation history?",
    );
    if (!confirmClose) return;

    void auditTranscriptToBackend({
      messages,
      clientFirstName: clientFirstNameRef.current,
    });

    setMessages([]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_HISTORY_KEY);
      clearRogueOpeningGreetingSession();
    } catch {
      // ignore
    }
    setOpen(false);
  }

  function captureFirstName(raw: string) {
    const name = sanitizeFirstName(raw);
    if (!name) return false;
    persistFirstName(name, viewerRef.current?.isAuthenticated === true);
    clientFirstNameRef.current = name;
    setClientFirstName(name);
    setAwaitingName(false);
    setViewer((prev) => {
      const next = { ...prev, firstName: name };
      viewerRef.current = next;
      return next;
    });
    sendLocalReply(
      raw.trim(),
      `so nice to meet you, ${name}! 🐾 i'm Rogue — your adorable assistant — and i'm doing great. how are you today? whenever you're ready we can book care, meet a Pet Guru, or explore joining the pack.`,
    );
    setInput("");
    focusComposer(40);
    return true;
  }

  function replyWhileAwaitingName(raw: string) {
    const text = raw.trim();
    const careThread = joinRecentUserTexts(
      [...messages, { role: "user", content: text }],
      text,
    );
    // Location / care replies must continue matching — never treat as a name.
    const matchingAsk = buildCareMatchingAsk(careThread);
    if (matchingAsk || looksLikeUsLocationReply(text)) {
      sendLocalReply(
        text,
        matchingAsk ||
          buildHomepageSimulationReply({
            clientFirstName: undefined,
            lastUserText: text,
            careThread,
          }),
      );
      setInput("");
      focusComposer(40);
      return;
    }
    sendLocalReply(
      text,
      buildHomepageSimulationReply({
        clientFirstName: undefined,
        lastUserText: text,
        careThread,
      }),
    );
    setInput("");
    focusComposer(40);
  }

  function takeTurn() {
    if (isLoading) stop();
    cancelPendingReply();
  }

  async function sendChip(content: string) {
    if (!content.trim()) return;
    takeTurn();

    if (
      content === benefitsChip.prompt ||
      content === COMPANION_BENEFITS_USER_PROMPT.rogue
    ) {
      sendLocalReply(benefitsChip.prompt, benefitsChip.response);
      focusComposer(40);
      return;
    }

    const growthAnswer = resolveCompanionGrowthFaqAnswer(
      ACTIVE_COMPANION,
      content,
    );
    if (growthAnswer) {
      sendLocalReply(
        content,
        stripDisallowedCompanionCtas(growthAnswer, viewerRef.current),
      );
      focusComposer(40);
      return;
    }

    // Care matching can start before a preferred name — route chips to live API.
    if (awaitingName) {
      const careThread = joinRecentUserTexts(
        [...messages, { role: "user", content }],
        content,
      );
      if (
        buildCareMatchingAsk(careThread) ||
        looksLikeUsLocationReply(content)
      ) {
        applyIntentUserType(content);
        await append({ role: "user", content }, chatRequestOptions());
        focusComposer(40);
        return;
      }
      return;
    }

    applyIntentUserType(content);
    await append({ role: "user", content }, chatRequestOptions());
    focusComposer(40);
  }

  function onComposerSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    takeTurn();

    if (
      text === benefitsChip.prompt ||
      text === COMPANION_BENEFITS_USER_PROMPT.rogue
    ) {
      sendLocalReply(benefitsChip.prompt, benefitsChip.response);
      setInput("");
      focusComposer(40);
      return;
    }

    const growthAnswer = resolveCompanionGrowthFaqAnswer(
      ACTIVE_COMPANION,
      text,
    );
    if (growthAnswer) {
      sendLocalReply(
        text,
        stripDisallowedCompanionCtas(growthAnswer, viewerRef.current),
      );
      setInput("");
      focusComposer(40);
      return;
    }

    if (awaitingName || !clientFirstName) {
      // Never treat "Hi Rogue" / greetings / reserved names as their name.
      if (
        isConversationalGreeting(text) ||
        isWellbeingReply(text) ||
        isReservedPreferredName(text)
      ) {
        replyWhileAwaitingName(text);
        return;
      }

      // US city/state/ZIP or mid-matching care replies → keep matching, don't
      // steal the place as a preferred name. Send through the live API path.
      const careThread = joinRecentUserTexts(
        [...messages, { role: "user", content: text }],
        text,
      );
      if (
        looksLikeUsLocationReply(text) ||
        buildCareMatchingAsk(careThread)
      ) {
        applyIntentUserType(text);
        handleSubmit(e, chatRequestOptions());
        setInput("");
        focusComposer(40);
        return;
      }

      const extracted = extractVisitorPreferredName(text);
      if (extracted) {
        captureFirstName(extracted);
        return;
      }

      // Stay interactive, but keep collecting a real preferred name.
      sendLocalReply(
        text,
        buildHomepageSimulationReply({
          clientFirstName: undefined,
          lastUserText: text,
          careThread,
        }),
      );
      setInput("");
      focusComposer(40);
      return;
    }

    applyIntentUserType(text);
    handleSubmit(e, chatRequestOptions());
    // Input is disabled while streaming; refocus as soon as Rogue finishes (effect below).
    focusComposer(40);
  }

  const connectionLabel = useMemo(() => {
    const intake = parseCareMatchingIntake(joinRecentUserTexts(messages));
    if (!intake.isCareSeeking || !intake.hasLocation) return "";
    const place =
      intake.city && intake.state
        ? `${intake.city}, ${intake.state}`
        : intake.zip || intake.state || "";
    const service = intake.service || "Pet care";
    return place
      ? `${service} · ${place}. Book on a Guru card. SitGuru confirms payment before anyone is charged.`
      : "";
  }, [messages]);

  if (!mounted) return null;

  const streaming = isBusy;

  return (
    <div
      className="homepage-chat-bubble-root"
      style={{ ["--hcb-green" as string]: BRAND_GREEN }}
    >
      {!open && !compactLauncher ? (
        <button
          type="button"
          className="homepage-chat-tip"
          onClick={openPanel}
          aria-label="Open chat with Rogue, Your Chief Treat Officer"
        >
          <span className="homepage-chat-tip__pulse" aria-hidden />
          <span className="homepage-chat-tip__text">
            {isCommunityPage
              ? "Woof! I'm Rogue 🦴 — ask me about events, RSVP, or joining SitGuru!"
              : "Hi! I'm Rogue 🦴 Tap to chat — I'm your adorable assistant for the SitGuru journey!"}
          </span>
        </button>
      ) : null}

      {open ? (
        <div
          className={COMPANION_ROGUE_PANEL_CLASS}
          role="dialog"
          aria-label="Rogue, Your Chief Treat Officer chat"
        >
          <div className="shrink-0 sm:hidden"><MobilePopupDismiss onClose={handleMinimizeChat} showClose={false} label="Close chat" /></div>
          <header className="homepage-chat-panel__header relative shrink-0">
            <div className="homepage-chat-panel__brand">
              <span
                className="homepage-chat-panel__avatar homepage-chat-panel__avatar--dog"
                aria-hidden
              >
                <SitGuruAvatar className="!h-full !w-full max-h-full max-w-full rounded-full" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="homepage-chat-panel__title">
                  Rogue, Your Chief Treat Officer 🦴
                </p>
                <p className="homepage-chat-panel__sub">
                  {isCommunityPage
                    ? "Pet Events expert — RSVP help & free signup paths 🐾"
                    : "I'm your adorable assistant here during your SitGuru journey 🐾"}
                </p>
              </div>
            </div>
            <div className="homepage-chat-panel__header-actions absolute top-2 right-2 z-20 flex items-center gap-1">
              <button
                type="button"
                onClick={handleEndAndClearChat}
                className="homepage-chat-panel__clear hidden min-h-[44px] rounded-full px-3 text-xs font-bold text-white/90 underline-offset-2 hover:underline sm:inline-flex sm:items-center"
                aria-label="End chat and clear history"
                title="End & clear"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleMinimizeChat}
                className="homepage-chat-panel__close"
                aria-label="Close chat"
                title="Close chat"
              >
                <X className="h-6 w-6 text-white" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div
            className="homepage-chat-panel__messages min-h-0 flex-1"
            ref={listRef}
          >
            {messages.map((m) => {
              if (m.role === "user") {
                return (
                  <div
                    key={m.id}
                    className="homepage-chat-bubble homepage-chat-bubble--user"
                  >
                    {m.content}
                  </div>
                );
              }

              if (m.role !== "assistant") return null;
              if (!m.content && isTyping) return null;
              if (
                hideStreamingContent &&
                isLoading &&
                m.id === messages[messages.length - 1]?.id
              ) {
                return null;
              }

              const isLatestAssistant =
                m.id ===
                [...messages].reverse().find((row) => row.role === "assistant")
                  ?.id;

              return (
                <AssistantRow key={m.id}>
                  <div className="homepage-chat-bubble homepage-chat-bubble--ai">
                    <SafeAssistantBubble contentHint={m.content}>
                      <CompanionAssistantBubbleBody
                        content={m.content}
                        ctaContext={ctaContext}
                        socialSource="rogue_homepage_chat"
                        resetKey={m.id}
                        typewriter={isLatestAssistant}
                      />
                    </SafeAssistantBubble>
                  </div>
                </AssistantRow>
              );
            })}

            {isTyping ? (
              <AssistantRow>
                <CompanionTypingBubble label="Rogue is typing" />
              </AssistantRow>
            ) : null}
          </div>

          {showMatchingChips ? (
            <div
              className="flex shrink-0 flex-row items-center gap-2 overflow-x-auto whitespace-nowrap border-b border-gray-100 bg-gray-50 p-2 scrollbar-none"
              role="toolbar"
              aria-label="Matching details"
            >
              {matchingStepChips.map((chip) => (
                <button
                  key={`${chip.group}-${chip.label}`}
                  type="button"
                  onClick={() => void sendChip(chip.content)}
                  className={INTENT_CHIP_CLASS}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          ) : showIntentChips ? (
            <div
              className="flex shrink-0 flex-row items-center gap-2.5 overflow-x-auto whitespace-nowrap border-b border-gray-100 bg-gray-50 p-3 scrollbar-none"
              role="toolbar"
              aria-label="Quick intents"
            >
              {intentChips.map((chip) => (
                <button
                  key={`${chip.tone}-${chip.label}`}
                  type="button"
                  onClick={() => void sendChip(chip.content)}
                  className={INTENT_CHIP_CLASS}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          ) : null}

          {connectionLabel ? (
            <p className="shrink-0 break-words border-t border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-semibold leading-5 text-emerald-950">
              {connectionLabel}
            </p>
          ) : null}
          <form
            className="homepage-chat-panel__composer shrink-0"
            onSubmit={onComposerSubmit}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              placeholder={
                awaitingName
                  ? "Type the name you go by…"
                  : isCommunityPage
                    ? "Ask about events, I'm Going, or joining as Pet Parent / Guru / Ambassador…"
                    : "Ask for a sitter, or send the next detail anytime…"
              }
              onChange={handleInputChange}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  const form = e.currentTarget.form;
                  if (form) form.requestSubmit();
                }
              }}
            />
            {isLoading ? (
              <button
                type="button"
                onClick={() => stop()}
                aria-label="Stop generating"
                className="rounded-full bg-slate-800 px-4 py-2 text-sm font-black text-white"
              >
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
              >
                Send
              </button>
            )}
          </form>
        </div>
      ) : null}

      {!open ? (
        <button
          type="button"
          className="homepage-chat-launcher"
          onClick={openPanel}
          aria-label="Open SitGuru AI Pack Leader"
          aria-expanded={false}
        >
          {hasUnread ? (
            <span className="homepage-chat-launcher__badge" aria-hidden />
          ) : null}
          <span className="homepage-chat-launcher__icon" aria-hidden>
            <SitGuruAvatar className="h-full w-full rounded-full overflow-hidden flex-shrink-0" />
          </span>
        </button>
      ) : null}
    </div>
  );
}
