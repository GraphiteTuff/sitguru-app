"use client";

import MessengerAvatar from "@/components/messaging/MessengerAvatar";
import { useEffect, useMemo, useState, useTransition, useRef } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import MobilePopupDismiss from "@/components/portal/MobilePopupDismiss";
import { ArrowLeft, Search, Send, Settings2, Loader2 } from "lucide-react";

export type ComposeDirectoryPerson = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  avatarUrl?: string;
  subtitle?: string;
};

export type ComposerIntent = {
  threadType?: string;
  recipientId?: string;
  recipientEmail?: string;
  recipientName?: string;
  recipientRole?: string;
  messageCategory?: string;
  department?: string;
  departmentLabel?: string;
  source?: string;
  ambassadorId?: string;
  ambassadorName?: string;
  ambassadorEmail?: string;
  referralCode?: string;
  isDepartment?: boolean;
  isAmbassadorContext?: boolean;
};

type InquiryOption = {
  key: string;
  label: string;
};

type AdminMessageComposerProps = {
  action: (formData: FormData) => void | Promise<void>;
  intent: ComposerIntent;
  currentUser: {
    id: string;
    email: string;
    name: string;
    avatarUrl?: string;
  };
  inquiryTypes: InquiryOption[];
};

function roleLabel(role: string) {
  const value = role.toLowerCase();
  if (value === "guru") return "Guru";
  if (value === "customer" || value === "pet_parent") return "Pet Parent";
  if (value === "ambassador") return "Ambassador";
  if (value === "partner" || value === "vendor") return "Partner";
  if (value === "admin" || value === "brand") return "SitGuru Admin";
  return role || "User";
}

function threadTypeForRole(role: string) {
  const value = role.toLowerCase();
  if (value === "guru") return "direct_guru";
  if (value === "customer" || value === "pet_parent") return "direct_customer";
  if (value === "ambassador") return "direct_ambassador";
  if (value === "admin") return "direct_admin";
  return "direct_message";
}

function Avatar({ name, src }: { name: string; src?: string }) {
  return <MessengerAvatar name={name} src={src} className="h-11 w-11 text-xs" />;
}

export default function AdminMessageComposer({
  action,
  intent,
  currentUser,
  inquiryTypes,
}: AdminMessageComposerProps) {
  const [deliveryMode, setDeliveryMode] = useState<"sitguru" | "external">(
    intent.recipientEmail && !intent.recipientId ? "external" : "sitguru",
  );
  const [audienceRole, setAudienceRole] = useState(
    intent.recipientRole ||
      (intent.threadType?.startsWith("direct_")
        ? intent.threadType.replace("direct_", "")
        : "all"),
  );
  const [recipientQuery, setRecipientQuery] = useState("");
  const [recipientResults, setRecipientResults] = useState<ComposeDirectoryPerson[]>(
    [],
  );
  const [selectedRecipient, setSelectedRecipient] =
    useState<ComposeDirectoryPerson | null>(
      intent.recipientId || intent.recipientEmail
        ? {
            id: intent.recipientId || "",
            name: intent.recipientName || intent.recipientEmail || "SitGuru User",
            email: intent.recipientEmail || "",
            role: intent.recipientRole || "user",
            subtitle: intent.recipientEmail || "",
          }
        : null,
    );
  const [externalName, setExternalName] = useState(intent.recipientName || "");
  const [externalEmail, setExternalEmail] = useState(intent.recipientEmail || "");
  const [senderOptions, setSenderOptions] = useState<ComposeDirectoryPerson[]>([
    {
      id: currentUser.id,
      name: currentUser.name || currentUser.email || "SitGuru Admin",
      email: currentUser.email,
                avatarUrl: currentUser.avatarUrl,
      role: "admin",
      subtitle: `SitGuru Admin · ${currentUser.email}`,
    },
  ]);
  const [brandSender, setBrandSender] = useState<ComposeDirectoryPerson | null>({
    id: "sitguru-support",
    name: "SitGuru Support",
    email: "support@sitguru.com",
    role: "brand",
    subtitle: "Official SitGuru outbound identity",
  });
  const [senderId, setSenderId] = useState(currentUser.id);
  const [directoryError, setDirectoryError] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [subject, setSubject] = useState(() => {
    const categoryLabel =
      inquiryTypes.find((item) => item.key === (intent.messageCategory || "direct"))
        ?.label || "Direct Message";
    const label =
      intent.departmentLabel ||
      intent.recipientName ||
      intent.recipientEmail ||
      "SitGuru User";
    return intent.departmentLabel
      ? `Internal Message: ${intent.departmentLabel}`
      : `${categoryLabel}: SitGuru Admin ↔ ${label}`;
  });
  const [body, setBody] = useState("");
  const [formError, setFormError] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const [category, setCategory] = useState(intent.messageCategory || "direct");
  const [isSearching, startSearch] = useTransition();

  useEffect(() => {
    let cancelled = false;

    async function loadSenders() {
      try {
        const response = await fetch(
          "/api/admin/messages/compose-directory?kind=senders&limit=80",
          { credentials: "same-origin" },
        );
        const payload = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok || !payload?.ok) {
          setDirectoryError(
            String(payload?.error || "Could not load admin senders."),
          );
          return;
        }

        setDirectoryError("");
        const people = Array.isArray(payload.people)
          ? (payload.people as ComposeDirectoryPerson[])
          : [];
        const hasCurrent = people.some((person) => person.id === currentUser.id);
        const next = hasCurrent
          ? people
          : [
              {
                id: currentUser.id,
                name: currentUser.name || currentUser.email || "SitGuru Admin",
                email: currentUser.email,
                avatarUrl: currentUser.avatarUrl,
                role: "admin",
                subtitle: `SitGuru Admin · ${currentUser.email}`,
              },
              ...people,
            ];

        setSenderOptions(
          next.map((person) => ({
            ...person,
            subtitle:
              person.subtitle ||
              `SitGuru Admin${person.email ? ` · ${person.email}` : ""}`,
          })),
        );
        if (payload.brandSender) {
          setBrandSender(payload.brandSender as ComposeDirectoryPerson);
        }
      } catch {
        if (!cancelled) {
          setDirectoryError("Could not load admin senders.");
        }
      }
    }

    void loadSenders();
    return () => {
      cancelled = true;
    };
  }, [currentUser.email, currentUser.id, currentUser.name, currentUser.avatarUrl]);

  useEffect(() => {
    if (deliveryMode !== "sitguru") return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      startSearch(async () => {
        try {
          const params = new URLSearchParams({
            kind: "recipients",
            role: audienceRole || "all",
            q: recipientQuery,
            limit: "40",
          });
          const response = await fetch(
            `/api/admin/messages/compose-directory?${params.toString()}`,
            { signal: controller.signal, credentials: "same-origin" },
          );
          const payload = await response.json().catch(() => null);
          if (!response.ok || !payload?.ok) {
            setRecipientResults([]);
            setDirectoryError(
              String(payload?.error || "Could not load recipients."),
            );
            return;
          }
          setDirectoryError("");
          setRecipientResults(
            Array.isArray(payload.people)
              ? (payload.people as ComposeDirectoryPerson[])
              : [],
          );
        } catch {
          // aborted or network
        }
      });
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [audienceRole, deliveryMode, recipientQuery]);

  const selectedSender = useMemo(() => {
    if (senderId === "sitguru-support" && brandSender) return brandSender;
    return (
      senderOptions.find((person) => person.id === senderId) || {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
                avatarUrl: currentUser.avatarUrl,
        role: "admin",
      }
    );
  }, [brandSender, currentUser, senderId, senderOptions]);

  const recipientLabel =
    deliveryMode === "external"
      ? externalName || externalEmail || "External recipient"
      : selectedRecipient?.name ||
        intent.departmentLabel ||
        "SitGuru User";

  const resolvedThreadType =
    deliveryMode === "external"
      ? "direct_external"
      : intent.department
        ? "internal_department"
        : threadTypeForRole(selectedRecipient?.role || audienceRole);

  const resolvedRecipientRole =
    deliveryMode === "external"
      ? "external"
      : selectedRecipient?.role || intent.recipientRole || audienceRole;

  function applyRecipient(person: ComposeDirectoryPerson) {
    setSelectedRecipient(person);
    setAudienceRole(person.role || audienceRole);
    const categoryLabel =
      inquiryTypes.find((item) => item.key === category)?.label || "Direct Message";
    setSubject(`${categoryLabel}: SitGuru Admin ↔ ${person.name}`);
    setRecipientQuery("");
    setFormError("");
    bodyRef.current?.focus();
  }

  function requestClose() {
    if ((body.trim() || cc.trim() || bcc.trim()) && !window.confirm("Discard this unsent message?")) return;
    router.push("/admin/messages");
  }

  const canSend = Boolean(body.trim() && (deliveryMode === "external" ? externalEmail.trim() : selectedRecipient?.id || intent.department));
  const controls = "h-11 w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-emerald-500";
  const results = recipientResults.filter(person => person.id && person.id !== currentUser.id);
  const hasRecipient = Boolean(selectedRecipient?.id || intent.department);
  const instantMode = deliveryMode === "sitguru" && !intent.department && !intent.isAmbassadorContext && senderId === currentUser.id && category === "direct" && !cc.trim() && !bcc.trim();

  return (
    <section data-instant-composer className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden bg-white">
      <form action={action} className="flex min-h-0 w-full min-w-0 flex-1 flex-col" onSubmit={event => {
        if (!canSend) { event.preventDefault(); setFormError("Choose a recipient and write your message."); }
        else setFormError("");
      }}>
        <input type="hidden" name="senderId" value={selectedSender.id} />
        <input type="hidden" name="senderName" value={selectedSender.name} />
        <input type="hidden" name="senderEmail" value={selectedSender.email} />
        <input type="hidden" name="threadType" value={resolvedThreadType} />
        <input
          type="hidden"
          name="recipientId"
          value={deliveryMode === "sitguru" ? selectedRecipient?.id || "" : ""}
        />
        <input
          type="hidden"
          name="recipientEmail"
          value={
            deliveryMode === "external"
              ? externalEmail
              : selectedRecipient?.email || ""
          }
        />
        <input
          type="hidden"
          name="recipientName"
          value={
            deliveryMode === "external"
              ? externalName || externalEmail
              : selectedRecipient?.name || ""
          }
        />
        <input type="hidden" name="recipientRole" value={resolvedRecipientRole} />
        <input type="hidden" name="messageCategory" value={category} />
        <input type="hidden" name="department" value={intent.department || ""} />
        <input
          type="hidden"
          name="departmentLabel"
          value={intent.departmentLabel || ""}
        />
        <input type="hidden" name="source" value={intent.source || "admin_compose"} />
        <input type="hidden" name="ambassadorId" value={intent.ambassadorId || ""} />
        <input
          type="hidden"
          name="ambassadorName"
          value={intent.ambassadorName || ""}
        />
        <input
          type="hidden"
          name="ambassadorEmail"
          value={intent.ambassadorEmail || ""}
        />
        <input type="hidden" name="referralCode" value={intent.referralCode || ""} />
        <input type="hidden" name="ccEmails" value={cc} />
        <input type="hidden" name="bccEmails" value={bcc} />
        <input
          type="hidden"
          name="deliveryMode"
          value={deliveryMode === "external" ? "external" : "sitguru"}
        />


        <input type="hidden" name="instantMode" value={instantMode ? "1" : "0"} />
        <ComposeHeader onClose={requestClose} title={deliveryMode === "external" ? "New email" : "New message"} />
        <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-3 sm:px-5">
          <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-3">
            {deliveryMode === "sitguru" ? (
              hasRecipient ? (
                <div className="flex min-w-0 items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-2.5">
                  <Avatar name={recipientLabel} src={selectedRecipient?.avatarUrl} />
                  <div className="min-w-0 flex-1"><p className="text-xs text-slate-500">To</p><p className="truncate text-sm font-bold text-slate-950">{recipientLabel}</p><p className="truncate text-xs text-slate-600">{intent.department ? "Department" : roleLabel(resolvedRecipientRole)}</p></div>
                  {!intent.department ? <button type="button" onClick={() => { setSelectedRecipient(null); setRecipientQuery(""); setAudienceRole("all"); }} className="min-h-11 shrink-0 rounded-xl px-2 text-xs font-semibold text-emerald-800">Change</button> : null}
                </div>
              ) : (
                <>
                  <div className="flex min-w-0 items-center gap-2">
                    <label className="relative min-w-0 flex-1">
                      <span className="sr-only">Find a recipient</span><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input type="search" value={recipientQuery} onChange={event => setRecipientQuery(event.target.value)} placeholder="Search people" autoComplete="off" className={controls + " !pl-10"} />
                    </label>
                    <select aria-label="Recipient role" value={audienceRole} onChange={event => setAudienceRole(event.target.value)} className="h-11 w-[36%] min-w-0 max-w-36 shrink-0 rounded-xl border border-emerald-100 bg-emerald-50 px-2 text-base text-emerald-900">
                      <option value="all">Everyone</option><option value="guru">Gurus</option><option value="customer">Pet Parents</option><option value="ambassador">Ambassadors</option><option value="partner">Partners</option><option value="admin">Admins</option>
                    </select>
                  </div>
                  <div className="min-w-0 rounded-xl border border-slate-100">
                    <p className="px-3 py-2 text-xs font-semibold text-slate-500">{recipientQuery.trim() ? "Matching people" : "People on SitGuru"}</p>
                    <div className="max-h-[min(36dvh,18rem)] overflow-y-auto overscroll-contain">
                      {isSearching && !results.length ? <p role="status" className="p-3 text-sm text-slate-500">Searching…</p> : null}
                      {!isSearching && !results.length ? <p className="p-3 text-sm text-slate-500">{directoryError || "No matching people. Try another name."}</p> : null}
                      {results.map(person => <button key={person.id + "-" + person.email} type="button" onClick={() => applyRecipient(person)} className="flex min-h-14 w-full min-w-0 items-center gap-2.5 border-t border-slate-100 px-3 py-2 text-left hover:bg-emerald-50"><Avatar name={person.name} src={person.avatarUrl} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-950">{person.name}</span><span className="block truncate text-xs text-slate-500">{roleLabel(person.role)}{person.email ? " · " + person.email : ""}</span></span></button>)}
                    </div>
                  </div>
                </>
              )
            ) : (
              <div className="grid min-w-0 grid-cols-1 gap-2">
                <label className="grid min-w-0 gap-1 text-xs font-semibold text-slate-600">Recipient name<input value={externalName} onChange={event => setExternalName(event.target.value)} className={controls} /></label>
                <label className="grid min-w-0 gap-1 text-xs font-semibold text-slate-600">Recipient email<input type="email" required value={externalEmail} onChange={event => setExternalEmail(event.target.value)} className={controls} /></label>
              </div>
            )}
            <details className="min-w-0 rounded-xl border border-slate-200 bg-white">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-semibold text-slate-700"><Settings2 size={17} /> Message options <span className="ml-auto truncate text-xs font-normal text-slate-500">{deliveryMode === "external" ? "External email" : "Direct chat"}</span></summary>
              <div className="grid min-w-0 grid-cols-1 gap-3 border-t border-slate-100 p-3">
                <label className="grid min-w-0 gap-1 text-xs font-semibold text-slate-600">Delivery<select value={deliveryMode} onChange={event => setDeliveryMode(event.target.value as "sitguru" | "external")} className={controls}><option value="sitguru">SitGuru Messenger</option><option value="external">External email</option></select></label>
                <label className="grid min-w-0 gap-1 text-xs font-semibold text-slate-600">From<select value={senderId} onChange={event => setSenderId(event.target.value)} className={controls}>{brandSender ? <option value={brandSender.id}>{brandSender.name}</option> : null}{senderOptions.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
                <label className="grid min-w-0 gap-1 text-xs font-semibold text-slate-600">Category<select value={category} onChange={event => setCategory(event.target.value)} className={controls}>{inquiryTypes.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
                <label className="grid min-w-0 gap-1 text-xs font-semibold text-slate-600">Subject<input name="subject" value={subject} onChange={event => setSubject(event.target.value)} className={controls} /></label>
                <label className="grid min-w-0 gap-1 text-xs font-semibold text-slate-600">CC<input value={cc} onChange={event => setCc(event.target.value)} placeholder="Optional email addresses" className={controls} /></label>
                <label className="grid min-w-0 gap-1 text-xs font-semibold text-slate-600">BCC<input value={bcc} onChange={event => setBcc(event.target.value)} placeholder="Optional email addresses" className={controls} /></label>
              </div>
            </details>
          </div>
        </div>
        <div className="shrink-0 border-t border-slate-200 bg-white px-3 pt-2 pb-[max(0.5rem,var(--admin-chat-safe-bottom,env(safe-area-inset-bottom)))]">
          <div className="mx-auto w-full min-w-0 max-w-2xl">
            {formError ? <p role="alert" className="mb-2 break-words text-xs font-semibold text-rose-700">{formError}</p> : null}
            <div className="flex min-w-0 items-end gap-2">
              <MessengerAvatar name={selectedSender.name} src={selectedSender.avatarUrl || (selectedSender.id === currentUser.id ? currentUser.avatarUrl : undefined)} className="h-9 w-9 text-[11px]" />
              <textarea ref={bodyRef} name="body" aria-label="Message" placeholder="Write a message…" value={body} onChange={event => {setBody(event.target.value); setFormError("");}} rows={1} onKeyDown={event => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && !window.matchMedia("(pointer: coarse)").matches) {event.preventDefault(); if (canSend) event.currentTarget.form?.requestSubmit();}
              }} className="max-h-32 min-h-12 min-w-0 flex-1 resize-y rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-base leading-6 text-slate-950 outline-none focus:border-emerald-500" />
              <ComposeSend disabled={!canSend} />
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}

function ComposeHeader({ title, onClose }: { title: string; onClose: () => void }) {
  const { pending } = useFormStatus();
  return <div className="shrink-0 border-b border-slate-100 bg-white">
    <div className="sm:hidden"><MobilePopupDismiss onClose={onClose} disabled={pending} showClose={false} label="Close new message" /></div>
    <div className="flex min-h-12 min-w-0 items-center gap-2 px-2 sm:px-4">
      <button type="button" onClick={onClose} disabled={pending} aria-label="Back to inbox" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-emerald-800 disabled:opacity-40"><ArrowLeft size={21} /></button>
      <h2 className="min-w-0 flex-1 truncate !text-lg font-semibold text-slate-950">{title}</h2>
    </div>
  </div>;
}

function ComposeSend({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={disabled || pending} aria-label={pending ? "Sending message" : "Send message"} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#0D5C3A] !text-white disabled:opacity-40">{pending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}</button>;
}
