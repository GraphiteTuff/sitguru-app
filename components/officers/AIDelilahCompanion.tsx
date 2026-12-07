"use client";

/**
 * Floating Delilah — Pet Event Coordinator companion.
 * Mounts on /events (and legacy /community) public surfaces.
 */

import { useBrowserSearch } from "@/hooks/useBrowserSnapshot";
import { useHasHydrated } from "@/hooks/useHasHydrated";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useChat } from "ai/react";
import {
  COMPANION_DOCK_CLASS,
  DELILAH_AVATAR,
} from "@/lib/companions/avatar-assets";
import {
  COMPANION_BENEFITS_CHIP_ID,
  getCompanionBenefitsChip,
} from "@/lib/companions/companion-benefits";
import { resolveCompanionGrowthFaqAnswer } from "@/lib/ai/companion-growth-faqs";
import { useCompanionTypingReply } from "@/hooks/useCompanionTypingReply";
import { CompanionTypingBubble } from "@/components/messaging/CompanionTypingBubble";
import { useCompanionViewer } from "@/hooks/useCompanionViewer";
import type { Message } from "ai/react";
import {
  OPEN_COMPANION_CHAT_EVENT,
  type OpenCompanionChatDetail,
} from "@/lib/companions/open-companion-chat";
import { COMMUNITY_EVENT_FAQ_CHIPS } from "@/lib/ai/community-events-faqs";
import { readStoredCommunityEventCompanion } from "@/components/community/CommunityEventCompanionSeed";
import {
  CompanionAssistantBubbleBody,
  COMPANION_ROGUE_PANEL_CLASS,
} from "@/components/messaging/CompanionAssistantBubbleBody";
import { X } from "lucide-react";

const DELILAH_BRAND = "#0D5C3A";
const DELILAH_BRAND_DEEP = "#09462C";
const ACTIVE_COMPANION = "delilah" as const;
const DELILAH_BENEFITS_CHIP = getCompanionBenefitsChip(ACTIVE_COMPANION);

const GREETING =
  "Hi! I'm Delilah — your cheerful Pet Event Coordinator! Tell me your city and state and I'll recommend upcoming Pet Events near you. I can also help you RSVP or host. Tap a chip or ask me anything!";

const CHIPS = [
  {
    id: DELILAH_BENEFITS_CHIP.id,
    label: DELILAH_BENEFITS_CHIP.label,
    prompt: DELILAH_BENEFITS_CHIP.prompt,
  },
  ...COMMUNITY_EVENT_FAQ_CHIPS.map((chip) => ({
    id: chip.label.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
    label: chip.label,
    prompt: chip.question,
  })),
] as const;

const HOST_CALLOUTS = [
  "Publish Partner Events that stay first in the feed",
  "Track Yes / Maybe / No attendance on each listing",
  "Share branded SitGuru graphics from every card",
  "Help Pet Parents find local pack gathers near them",
] as const;

function isEventsPath(pathname: string | null) {
  if (!pathname) return false;
  return (
    pathname === "/events" ||
    pathname.startsWith("/events/") ||
    pathname === "/community" ||
    pathname.startsWith("/community/")
  );
}

export default function AIDelilahCompanion() {
  const pathname = usePathname();
  const routeEnabled = isEventsPath(pathname);

  const mounted = useHasHydrated();
  const [isOpen, setIsOpen] = useState(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const benefitsChip = getCompanionBenefitsChip(ACTIVE_COMPANION);
  const viewer = useCompanionViewer();

  const companionSearch = useBrowserSearch();
  const [previousCompanionSearch, setPreviousCompanionSearch] = useState("");
  if (companionSearch !== previousCompanionSearch) {
    setPreviousCompanionSearch(companionSearch);
    if (new URLSearchParams(companionSearch).get("chat")?.trim().toLowerCase() === "delilah") {
      setIsOpen(true);
    }
  }

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const chat = params.get("chat")?.trim().toLowerCase();
      if (chat !== "delilah") return;
      params.delete("chat");
      const next = `${window.location.pathname}${
        params.toString() ? `?${params}` : ""
      }${window.location.hash || ""}`;
      window.history.replaceState({}, "", next);
    } catch {
      // ignore
    }
  }, [companionSearch]);

  useEffect(() => {
    function onOpenCompanionChat(event: Event) {
      const detail = (event as CustomEvent<OpenCompanionChatDetail>).detail;
      if (detail?.companion !== "delilah") return;
      setIsOpen(true);
    }
    window.addEventListener(OPEN_COMPANION_CHAT_EVENT, onOpenCompanionChat);
    return () => {
      window.removeEventListener(OPEN_COMPANION_CHAT_EVENT, onOpenCompanionChat);
    };
  }, []);

  const storedEvent = readStoredCommunityEventCompanion();
  const requestBody = {
    officer: "delilah" as const,
    companion: "delilah" as const,
    pagePath: pathname || "/events",
    surface: "public" as const,
    ...(storedEvent?.slug
      ? {
          community_event_slug: storedEvent.slug,
          community_event_id: storedEvent.id,
          community_event_title: storedEvent.title,
          community_event_city: storedEvent.city || undefined,
          community_event_state: storedEvent.state || undefined,
        }
      : {}),
  };

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    append,
    stop,
    isLoading,
    error,
    setMessages,
  } = useChat({
    api: "/api/ai/officer-stream",
    initialMessages: [
      {
        id: "delilah-hello",
        role: "assistant",
        content: GREETING,
      },
    ],
    body: requestBody,
  });

  const {
    sendLocalReply,
    isTyping,
    hideStreamingContent,
    cancelPendingReply,
  } = useCompanionTypingReply<Message>({
    setMessages,
    isLoading,
    idPrefix: "delilah",
  });

  useEffect(() => {
    if (!isOpen) return;
    const el = scrollerRef.current;
    if (!el) return;
    const scrollToBottom = () => {
      el.scrollTop = el.scrollHeight;
    };
    scrollToBottom();
    const observer = new MutationObserver(scrollToBottom);
    observer.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(
      () => inputRef.current?.focus({ preventScroll: true }),
      160,
    );
    return () => window.clearTimeout(t);
  }, [isOpen]);

  if (!routeEnabled || !mounted) return null;

  async function runChip(chip: (typeof CHIPS)[number]) {
    setIsOpen(true);
    if (isLoading) stop();
    cancelPendingReply();

    if (chip.id === COMPANION_BENEFITS_CHIP_ID) {
      sendLocalReply(chip.prompt, benefitsChip.response);
      window.setTimeout(
        () => inputRef.current?.focus({ preventScroll: true }),
        40,
      );
      return;
    }

    const growthAnswer = resolveCompanionGrowthFaqAnswer(
      ACTIVE_COMPANION,
      chip.prompt,
    );
    if (growthAnswer) {
      sendLocalReply(chip.prompt, growthAnswer);
      window.setTimeout(
        () => inputRef.current?.focus({ preventScroll: true }),
        40,
      );
      return;
    }

    await append(
      { role: "user", content: chip.prompt },
      { body: { ...requestBody, preset: chip.id } },
    );
    window.setTimeout(
      () => inputRef.current?.focus({ preventScroll: true }),
      40,
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim()) return;
    if (isLoading) stop();
    cancelPendingReply();
    handleSubmit(event, { body: { ...requestBody } });
    window.setTimeout(
      () => inputRef.current?.focus({ preventScroll: true }),
      40,
    );
  }

  return createPortal(
    <div
      className={COMPANION_DOCK_CLASS}
      data-ai-delilah-companion
      data-delilah-mode="public"
    >
      {isOpen ? (
        <div
          className={COMPANION_ROGUE_PANEL_CLASS}
          role="dialog"
          aria-label="Delilah AI Companion"
        >
          <div
            data-companion-header
            className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 text-white"
            style={{
              backgroundImage: `linear-gradient(135deg, ${DELILAH_BRAND} 0%, ${DELILAH_BRAND_DEEP} 100%)`,
              backgroundColor: DELILAH_BRAND,
              color: "#ffffff",
            }}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-white/80 bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={DELILAH_AVATAR.src}
                  alt={DELILAH_AVATAR.alt}
                  width={40}
                  height={40}
                  className="h-full w-full object-cover"
                  style={{
                    backgroundColor: "#fff",
                    objectPosition: DELILAH_AVATAR.objectPosition,
                  }}
                />
              </span>
              <div className="min-w-0">
                <p
                  className="companion-header-title truncate text-sm font-black tracking-tight !text-white"
                  style={{ color: "#ffffff" }}
                >
                  Delilah · Pet Event Coordinator
                </p>
                <p
                  className="truncate text-[11px] font-semibold !text-white/90"
                  style={{ color: "rgba(255,255,255,0.92)" }}
                >
                  Planners, hosts & pack gathers
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (
                    !window.confirm(
                      "End this chat and clear the conversation history?",
                    )
                  ) {
                    return;
                  }
                  setMessages([
                    {
                      id: `delilah-hello-reset-${Date.now()}`,
                      role: "assistant",
                      content: GREETING,
                    },
                  ]);
                  setIsOpen(false);
                }}
                className="hidden min-h-[44px] rounded-full px-3 text-xs font-bold text-white/90 underline-offset-2 hover:underline sm:inline-flex sm:items-center"
                aria-label="End chat and clear history"
                title="End & clear"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                aria-label="Minimize Delilah chat"
                title="Minimize"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={scrollerRef}
            className="min-h-0 min-w-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto overscroll-contain bg-[#f7fbf8] px-3 py-3 text-[14px] leading-[1.45] text-slate-700 sm:px-4"
          >
            {messages.map((message) => {
              const isAssistant = message.role === "assistant";
              if (
                isAssistant &&
                hideStreamingContent &&
                isLoading &&
                message.id === messages[messages.length - 1]?.id
              ) {
                return null;
              }
              return (
                <div
                  key={message.id}
                  className={`flex min-w-0 ${isAssistant ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`min-w-0 max-w-[94%] rounded-2xl px-3 py-2.5 text-[14px] leading-[1.45] [overflow-wrap:anywhere] shadow-sm sm:max-w-[90%] ${
                      isAssistant
                        ? "border border-emerald-100 bg-white text-slate-700"
                        : "whitespace-pre-wrap bg-[#0D5C3A] text-white"
                    }`}
                  >
                    {isAssistant ? (
                      <CompanionAssistantBubbleBody
                        content={message.content}
                        ctaContext={{
                          pagePath: pathname || "/events",
                          eventSlug: storedEvent?.slug,
                          eventId: storedEvent?.id,
                          viewer,
                        }}
                        socialSource="delilah_companion_chat"
                        compactEventLinks
                        resetKey={message.id}
                        typewriter={
                          message.id ===
                          [...messages]
                            .reverse()
                            .find((row) => row.role === "assistant")?.id
                        }
                      />
                    ) : (
                      message.content
                    )}
                  </div>
                </div>
              );
            })}

            <details className="rounded-2xl border border-emerald-100 bg-white shadow-sm open:pb-0">
              <summary className="cursor-pointer list-none px-3 py-2.5 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-700 marker:content-none [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-2">
                  Hosting advantages
                  <span className="text-[10px] font-bold normal-case tracking-normal text-emerald-600/80">
                    tap to expand
                  </span>
                </span>
              </summary>
              <ul className="space-y-1.5 border-t border-emerald-50 px-3 pb-3 pt-2">
                {HOST_CALLOUTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs font-semibold text-slate-700"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-800">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </details>

            {isTyping ? (
              <div className="flex justify-start">
                <CompanionTypingBubble
                  className="border border-emerald-100 bg-white shadow-sm"
                  label="Delilah is typing"
                />
              </div>
            ) : null}
            {error ? (
              <p className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                Delilah hit a snag. Try again in a moment.
              </p>
            ) : null}
          </div>

          <div className="min-w-0 shrink-0 border-t border-emerald-50 bg-white px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <Link
              href="/partners/dashboard/community/events?create=1"
              className="mb-2 flex min-h-10 items-center justify-center rounded-xl bg-[#0D5C3A] px-3 text-xs font-black text-white transition hover:bg-[#09462C]"
            >
              Create Event
            </Link>
            <div className="mb-2 flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain pb-1">
              {CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => void runChip(chip)}
                  className="shrink-0 rounded-full bg-[#0D5C3A] px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#09462C] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <form onSubmit={onSubmit} className="flex min-w-0 items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                rows={1}
                placeholder="Ask about pet events…"
                className="max-h-24 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto rounded-xl border border-emerald-100 bg-[#f7fbf8] px-3 py-2 text-[16px] sm:text-sm text-slate-800 outline-none ring-emerald-600/30 placeholder:text-slate-400 focus:ring-2"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    if (input.trim()) {
                      event.currentTarget.form?.requestSubmit();
                    }
                  }
                }}
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#0D5C3A] px-3 text-xs font-black text-white transition hover:bg-[#09462C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {!isOpen ? (
        <button
          type="button"
          className="homepage-chat-tip"
          onClick={() => setIsOpen(true)}
          aria-label="Open chat with Delilah, Pet Event Coordinator"
        >
          <span className="homepage-chat-tip__pulse" aria-hidden />
          <span className="homepage-chat-tip__text">
            Hi! I&apos;m Delilah — tap for upcoming pet events & hosting help!
          </span>
        </button>
      ) : null}

      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Delilah AI Companion"
          aria-expanded={false}
          className="homepage-chat-launcher"
        >
          <span className="homepage-chat-launcher__icon" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={DELILAH_AVATAR.src}
              alt={DELILAH_AVATAR.alt}
              width={64}
              height={64}
              className="h-full w-full rounded-full overflow-hidden flex-shrink-0 object-cover"
              style={{
                backgroundColor: "#fff",
                objectPosition: DELILAH_AVATAR.objectPosition,
              }}
            />
          </span>
        </button>
      ) : null}
    </div>,
    document.body,
  );
}
