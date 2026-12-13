"use client";

import { useBrowserSnapshot } from "@/hooks/useBrowserSnapshot";
import type { CSSProperties, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, MessageCircle, MoreHorizontal, Plus, Search, Trash2 } from "lucide-react";
import MobilePopupDismiss from "@/components/portal/MobilePopupDismiss";
import ClearAllMessagesForm from "@/components/admin/ClearAllMessagesForm";
import type { AdminInboxFilter, AdminInboxThread, AdminSelectedThread } from "./types";
import AdminThreadChat from "./AdminThreadChat";

const LIST_WIDTH_KEY = "sitguru.admin.messages.listWidth";
const LIST_WIDTH_DEFAULT = 440;
const LIST_WIDTH_MIN = 340;
const LIST_WIDTH_MAX = 720;

function readStoredListWidth() {
  if (typeof window === "undefined") return LIST_WIDTH_DEFAULT;
  const raw = Number(window.localStorage.getItem(LIST_WIDTH_KEY));
  if (!Number.isFinite(raw)) return LIST_WIDTH_DEFAULT;
  return Math.min(LIST_WIDTH_MAX, Math.max(LIST_WIDTH_MIN, Math.round(raw)));
}

function initials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "SG"
  );
}

function Avatar({ name, src }: { name: string; src?: string }) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        alt=""
        src={src}
        className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-white object-cover sm:h-12 sm:w-12"
      />
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-black text-emerald-800 sm:h-12 sm:w-12">
      {initials(name)}
    </div>
  );
}

export default function AdminInboxWorkspace({
  threads,
  filters,
  activeFilter,
  query,
  unreadTotal,
  selectedThreadId,
  selectedThread,
  composeOpen,
  composeSlot,
  noticeSlot,
  inboxHref,
  composeHref,
  canDelete = false,
  canReply = true,
}: {
  threads: AdminInboxThread[];
  filters: AdminInboxFilter[];
  activeFilter: string;
  query: string;
  unreadTotal: number;
  selectedThreadId?: string;
  selectedThread?: AdminSelectedThread | null;
  composeOpen?: boolean;
  composeSlot?: ReactNode;
  noticeSlot?: ReactNode;
  inboxHref: string;
  composeHref: string;
  canDelete?: boolean;
  canReply?: boolean;
}) {
  const router = useRouter();
  const showThreadPane = Boolean((canReply && composeOpen) || selectedThread);
  const selectedUnreadCount =
    threads.find((thread) => thread.id === selectedThreadId)?.unreadCount || 0;
  const displayFilters = filters.map((filter) => {
    if (filter.key !== "unread" || selectedUnreadCount <= 0) return filter;
    return { ...filter, count: Math.max(0, filter.count - 1) };
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);
  const toolsButtonRef = useRef<HTMLButtonElement>(null);
  const [selectionContext, setSelectionContext] = useState(JSON.stringify([activeFilter, query]));
  const nextSelectionContext = JSON.stringify([activeFilter, query]);
  if (selectionContext !== nextSelectionContext) {
    setSelectionContext(nextSelectionContext);
    setSelectionMode(false);
    setSelectedIds(new Set());
    setToolsOpen(false);
  }
  function closeTools() {
    setToolsOpen(false);
    toolsButtonRef.current?.focus();
  }
  useEffect(() => {
    if (!toolsOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!toolsRef.current?.contains(event.target as Node)) setToolsOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setToolsOpen(false);
        toolsButtonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [toolsOpen]);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [pendingBulk, startBulk] = useTransition();
  const storedListWidth = useBrowserSnapshot(readStoredListWidth, LIST_WIDTH_DEFAULT);
  const [listWidthOverride, setListWidthOverride] = useState<number | null>(null);
  const listWidth = listWidthOverride ?? storedListWidth;
  function setListWidth(next: number | ((width: number) => number)) {
    setListWidthOverride(current => typeof next === "function" ? next(current ?? storedListWidth) : next);
  }
  const [isResizing, setIsResizing] = useState(false);
  const splitRef = useRef<HTMLDivElement>(null);

  const allVisibleIds = useMemo(() => threads.map((thread) => thread.id), [threads]);
  const selectedCount = selectedIds.size;
  const allSelected =
    allVisibleIds.length > 0 && selectedCount === allVisibleIds.length;
  const someSelected = selectedCount > 0 && !allSelected;



  const [previousVisibleIds, setPreviousVisibleIds] = useState(allVisibleIds);
  if (allVisibleIds !== previousVisibleIds) {
    setPreviousVisibleIds(allVisibleIds);
    setSelectedIds((current) => {
      const visible = new Set(allVisibleIds);
      const next = new Set([...current].filter((id) => visible.has(id)));
      return next.size === current.size ? current : next;
    });
  }

  const clampListWidth = useCallback((next: number) => {
    const shell = splitRef.current;
    const maxFromShell = shell
      ? Math.min(LIST_WIDTH_MAX, Math.max(LIST_WIDTH_MIN, shell.clientWidth - 380))
      : LIST_WIDTH_MAX;
    return Math.min(maxFromShell, Math.max(LIST_WIDTH_MIN, Math.round(next)));
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    function onMove(event: PointerEvent) {
      const shell = splitRef.current;
      if (!shell) return;
      const left = shell.getBoundingClientRect().left;
      setListWidth(clampListWidth(event.clientX - left));
    }

    function onUp() {
      setIsResizing(false);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [clampListWidth, isResizing]);

  useEffect(() => {
    if (isResizing) return;
    try {
      window.localStorage.setItem(LIST_WIDTH_KEY, String(listWidth));
    } catch {
      // Ignore quota / private mode failures.
    }
  }, [isResizing, listWidth]);

  function toggleId(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds((current) => {
      if (current.size === allVisibleIds.length) return new Set();
      return new Set(allVisibleIds);
    });
  }

  function deleteSelected() {
    if (!canDelete || selectedCount === 0 || pendingBulk) return;
    const confirmed = window.confirm(
      `Delete ${selectedCount} conversation${selectedCount === 1 ? "" : "s"}? This cannot be undone.`,
    );
    if (!confirmed) return;
    setBulkError(null);
    startBulk(async () => {
      try {
        const response = await fetch("/api/admin/messages/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationIds: [...selectedIds] }),
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
        } | null;
        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error || `Delete failed (${response.status}).`);
        }
        window.location.assign(
          `/admin/messages?compose_success=deleted&t=${Date.now()}`,
        );
      } catch (err) {
        setBulkError(err instanceof Error ? err.message : "Bulk delete failed.");
      }
    });
  }

  const listStyle = {
    ["--admin-inbox-list-width" as string]: `${listWidth}px`,
  } as CSSProperties;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F4F7FB]">
      {noticeSlot ? (
        <div className="shrink-0 px-3 pt-2 sm:px-4">{noticeSlot}</div>
      ) : null}

      <div
        ref={splitRef}
        className="flex min-h-0 flex-1 overflow-hidden bg-white md:border-t md:border-slate-200"
        style={listStyle}
      >
        <aside
          className={`min-h-0 w-full shrink-0 flex-col border-slate-200 md:w-[var(--admin-inbox-list-width)] md:min-w-[340px] md:max-w-[min(720px,58%)] md:flex ${
            showThreadPane ? "hidden md:flex" : "flex"
          }`}
        >
          <div data-messenger-toolbar className="relative z-20 shrink-0 border-b border-slate-200 bg-white">
            <div className="flex min-h-12 items-center gap-2 px-3 py-1 sm:px-4">
              <div className="min-w-0 flex-1">
                <h1 className="!text-lg font-black leading-tight tracking-tight text-slate-950 sm:!text-xl">Messages</h1>
                <p className="truncate text-[11px] font-semibold text-slate-500">
                  {unreadTotal > 0 ? `${unreadTotal} unread conversation${unreadTotal === 1 ? "" : "s"}` : "All caught up"}
                </p>
              </div>
              {canReply ? (
                <Link href={composeHref} aria-label="New message" title="New message" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-xl bg-[#0D5C3A] px-3 text-xs font-black !text-white shadow-sm sm:text-sm">
                  <Plus size={18} aria-hidden="true" /> New
                </Link>
              ) : null}
              <div ref={toolsRef} className="relative shrink-0">
                <button ref={toolsButtonRef} type="button" aria-label="Inbox options" aria-expanded={toolsOpen}
                  onClick={() => setToolsOpen(open => !open)}
                  className="grid h-11 w-11 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">
                  <MoreHorizontal size={22} aria-hidden="true" />
                </button>
                {toolsOpen ? (
                  <div className="absolute right-0 top-full z-30 mt-1 max-h-[min(65dvh,26rem)] w-[min(18rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-2 shadow-xl" aria-label="Inbox options panel">
                    <MobilePopupDismiss onClose={closeTools} label="Close inbox options" />
                    {canDelete && threads.length > 0 ? (
                      <button type="button" onClick={() => { setSelectionMode(true); closeTools(); }}
                        className="block min-h-11 w-full rounded-xl px-3 text-left text-sm font-bold text-slate-800 hover:bg-emerald-50">Select conversations</button>
                    ) : null}
                    <Link href="/account/settings#messenger-sounds" onClick={closeTools} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-bold text-slate-800 hover:bg-emerald-50">Messenger sounds</Link>
                    <Link href="/admin/messages?view=history" onClick={closeTools} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-bold text-slate-800 hover:bg-emerald-50">Message history</Link>
                    <Link href="/admin/messages/export" onClick={closeTools} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-bold text-slate-800 hover:bg-emerald-50">Export messages</Link>
                    {canDelete ? (
                      <details className="mt-1 border-t border-slate-100 px-3 pb-2">
                        <summary className="cursor-pointer py-3 text-xs font-bold text-rose-700">Advanced · clear inbox</summary>
                        <ClearAllMessagesForm compact />
                      </details>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-2 px-3 pb-2 sm:px-4">
              <form action="/admin/messages" role="search" className="relative min-w-0 flex-1">
                {activeFilter !== "all" ? <input type="hidden" name="filter" value={activeFilter} /> : null}
                <button type="submit" aria-label="Search conversations" className="absolute inset-y-0 left-0 grid w-10 place-items-center text-slate-500"><Search size={17} aria-hidden="true" /></button>
                <input key={query} name="q" type="search" aria-label="Search people and messages" defaultValue={query}
                  placeholder="Search messages" autoComplete="off" enterKeyHint="search"
                  className="h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-2 text-base font-medium text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100" />
              </form>
              <label className="relative min-w-0 w-[42%] max-w-[10rem] shrink-0">
                <span className="sr-only">Filter conversations</span>
                <select value={activeFilter} onChange={event => {
                  const next = displayFilters.find(filter => filter.key === event.target.value);
                  if (next) router.push(next.href);
                }} className="h-11 w-full min-w-0 appearance-none truncate rounded-xl border border-emerald-200 bg-emerald-50 pl-2.5 pr-7 text-base font-semibold text-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">
                  {displayFilters.map(filter => (
                    <option key={filter.key} value={filter.key}>{filter.label}{filter.count > 0 ? ` (${filter.count})` : ""}</option>
                  ))}
                </select>
                <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-emerald-800" />
              </label>
            </div>
          </div>

          {canDelete && selectionMode && threads.length > 0 ? (
            <div
              className={`flex shrink-0 items-center gap-2 border-b px-3 py-2 sm:px-4 ${
                selectedCount > 0
                  ? "border-rose-100 bg-rose-50"
                  : "border-slate-100 bg-[#F8FAFC]"
              }`}
            >
              <label className="inline-flex min-h-10 items-center gap-2">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-slate-300 text-[#0D5C3A] focus:ring-emerald-500"
                  aria-label="Select all conversations"
                />
                <span className="text-xs font-black text-slate-600">
                  {selectedCount > 0 ? `${selectedCount} selected` : "Select all"}
                </span>
              </label>
              <button type="button" disabled={pendingBulk} onClick={() => { setSelectionMode(false); setSelectedIds(new Set()); setBulkError(null); }} className="ml-auto inline-flex min-h-10 items-center rounded-xl px-3 text-xs font-bold text-emerald-800 disabled:opacity-50">Done</button>
              {selectedCount > 0 ? (
                <button
                  type="button"
                  onClick={deleteSelected}
                  disabled={pendingBulk}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-black text-white disabled:opacity-50"
                >
                  {pendingBulk ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                  Delete
                </button>
              ) : null}
            </div>
          ) : null}
          {bulkError ? (
            <p className="shrink-0 border-b border-rose-100 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 sm:px-4">
              {bulkError}
            </p>
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
            {threads.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <MessageCircle className="mx-auto mb-3 text-slate-300" size={32} />
                <p className="text-base font-black text-slate-900">No conversations</p>
                <p className="mt-1 text-sm font-semibold text-slate-500">
                  {unreadTotal > 0
                    ? "Nothing matches this filter."
                    : "Start a message to a Pet Parent, Guru, Ambassador, or Admin."}
                </p>
              </div>
            ) : (
              threads.map((thread) => {
                const active = thread.id === selectedThreadId;
                const unreadCount = active ? 0 : thread.unreadCount;
                const checked = selectedIds.has(thread.id);
                const rowClass = `flex min-h-[4rem] items-center gap-2 border-b border-slate-100 px-3 py-2 transition sm:gap-3 ${
                  checked
                    ? "bg-rose-50/70"
                    : active
                      ? "bg-emerald-50/80"
                      : "hover:bg-slate-50 active:bg-slate-100"
                }`;

                return (
                  <div key={thread.id} className={rowClass}>
                    {canDelete && selectionMode ? (
                      <label
                        className="inline-flex h-10 w-8 shrink-0 cursor-pointer items-center justify-center"
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleId(thread.id)}
                          className="h-4 w-4 rounded border-slate-300 text-[#0D5C3A] focus:ring-emerald-500"
                          aria-label={`Select ${thread.title}`}
                        />
                      </label>
                    ) : null}
                    <Link
                      href={thread.href}
                      className="flex min-w-0 flex-1 items-center gap-2.5"
                    >
                      <div className="relative">
                        <Avatar name={thread.title} src={thread.avatar} />
                        {unreadCount > 0 ? (
                          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#0D5C3A] ring-2 ring-white" />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p
                            className={`truncate text-[15px] sm:text-[16px] ${
                              unreadCount > 0
                                ? "font-black text-slate-950"
                                : "font-bold text-slate-800"
                            }`}
                          >
                            {thread.title}
                          </p>
                          <span className="shrink-0 text-[11px] font-bold text-slate-400">
                            {thread.timeLabel}
                          </span>
                        </div>
                        <p className="truncate text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                          {thread.subtitle}
                        </p>
                        <p
                          className={`mt-0.5 truncate text-sm ${
                            unreadCount > 0
                              ? "font-semibold text-slate-700"
                              : "font-medium text-slate-500"
                          }`}
                        >
                          {thread.preview}
                        </p>
                      </div>
                      {unreadCount > 0 ? (
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0D5C3A] px-1.5 text-[11px] font-black text-white">
                          {unreadCount}
                        </span>
                      ) : null}
                    </Link>
                  </div>
                );
              })
            )}
          </div>

        </aside>

        {/* Draggable divider — slide right for a wider inbox list */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize message list"
          aria-valuemin={LIST_WIDTH_MIN}
          aria-valuemax={LIST_WIDTH_MAX}
          aria-valuenow={listWidth}
          tabIndex={0}
          onPointerDown={(event) => {
            event.preventDefault();
            setIsResizing(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              setListWidth((width) => clampListWidth(width - 24));
            }
            if (event.key === "ArrowRight") {
              event.preventDefault();
              setListWidth((width) => clampListWidth(width + 24));
            }
          }}
          className={`relative hidden w-1.5 shrink-0 cursor-col-resize touch-none bg-slate-200 transition hover:bg-emerald-500 md:block ${
            isResizing ? "bg-emerald-500" : ""
          }`}
          title="Drag to resize"
        >
          <span className="absolute inset-y-0 -left-1 -right-1" />
        </div>

        <div
          className={`min-h-0 min-w-0 flex-1 flex-col bg-[#F8FAFC] ${
            showThreadPane ? "flex" : "hidden md:flex"
          }`}
        >
          {canReply && composeOpen && composeSlot ? (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4 md:p-5">
              <div className="mx-auto w-full max-w-3xl">{composeSlot}</div>
            </div>
          ) : selectedThread ? (
            <AdminThreadChat
              key={selectedThread.id}
              thread={selectedThread}
              inboxHref={inboxHref}
              canDelete={canDelete}
              canReply={canReply}
            />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
                <MessageCircle size={26} />
              </div>
              <h2 className="mt-4 text-xl font-black text-slate-950">
                Select a conversation
              </h2>
              <p className="mt-2 max-w-md text-sm font-semibold text-slate-500">
                Open a thread to read and reply, or use Inbox options to manage conversations.
              </p>
              {canReply ? (<Link
                href={composeHref}
                className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D5C3A] px-5 text-sm font-black text-white"
              >
                <Plus size={16} />
                New message
              </Link>) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
