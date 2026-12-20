"use client";

import { useState, type FormEvent } from "react";
import { Archive, Download, PauseCircle, Trash2, ArrowRight, CheckCircle2 } from "lucide-react";
import { ACCOUNT_REQUESTS, type AccountRequestKind } from "@/lib/account/support-request";
import { supabase } from "@/lib/supabase";

const cards = [
  { kind: "pause", Icon: PauseCircle, tone: "bg-emerald-50 text-emerald-800", detail: "Ask to stop receiving new Guru requests while keeping your account available." },
  { kind: "deactivate", Icon: Archive, tone: "bg-amber-50 text-amber-900", detail: "Request a temporary break from SitGuru. Your linked roles will be reviewed before any changes." },
  { kind: "data", Icon: Download, tone: "bg-sky-50 text-sky-800", detail: "Request a copy of your personal account information through SitGuru Support." },
  { kind: "delete", Icon: Trash2, tone: "bg-rose-50 text-rose-800", detail: "Request permanent deletion of your account. This may affect every linked workspace and cannot be undone once completed." },
] as const;

export default function AccountLifecycleRequests({ isGuru }: { isGuru: boolean }) {
  const [kind, setKind] = useState<AccountRequestKind | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [reason, setReason] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  function select(next: AccountRequestKind | null) {
    setKind(next); setConfirmation(""); setReason(""); setAcknowledged(false); setError(""); setReference("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!kind || busy || !acknowledged || confirmation !== ACCOUNT_REQUESTS[kind].confirmation) return;
    setBusy(true); setError("");
    try {
      const { data, error: authError } = await supabase.auth.getSession();
      if (!data.session || authError) throw Error("Sign in again to submit your request.");
      const response = await fetch("/api/account/support-request", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ kind, confirmation, reason, acknowledged }),
      });
      const result = await response.json();
      if (!response.ok || !result.reference) throw Error(result.error || "Request could not be saved.");
      setReference(result.reference);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit request.");
    } finally {
      setBusy(false);
    }
  }
  return <section id="account-actions" className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
    <div className="mb-5">
      <h2 className="text-xl font-black !text-slate-950">Account & data requests</h2>
      <p className="mt-1 text-sm leading-6 !text-slate-600">These are reviewed by our support team. Submitting a request does not immediately change your account, bookings or roles.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {cards.filter(card => card.kind !== "pause" || isGuru).map(({ kind: action, Icon, tone, detail }) =>
        <button key={action} type="button" disabled={busy} onClick={() => select(action)} aria-expanded={kind === action}
          className={`flex min-h-36 flex-col items-start gap-3 rounded-2xl border p-4 text-left transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-emerald-600 ${kind === action ? "border-emerald-500 bg-emerald-50/50" : "border-slate-200 bg-white"}`}>
          <span className={`grid size-10 place-items-center rounded-xl ${tone}`}><Icon size={21} aria-hidden="true" /></span>
          <span className="font-black !text-slate-950">{ACCOUNT_REQUESTS[action].title}</span>
          <span className="text-sm leading-5 !text-slate-600">{detail}</span>
          <span className="mt-auto flex items-center gap-1 text-sm font-bold !text-emerald-800">Review request <ArrowRight size={16} /></span>
        </button>
      )}
    </div>
    {kind && <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
      {reference ? <div role="status" className="space-y-2">
        <p className="flex items-center gap-2 font-black !text-emerald-800"><CheckCircle2 size={20} /> Request received</p>
        <p className="break-words text-sm !text-slate-700">Reference: <strong>{reference}</strong>. Your account has not changed. SitGuru Support will review your request and follow up.</p>
        <button type="button" className="mt-2 rounded-xl border bg-white px-4 py-3 text-sm font-bold !text-slate-800" onClick={() => select(null)}>Done</button>
      </div> : <form onSubmit={submit} className="grid gap-4">
        <h3 className="text-lg font-black !text-slate-950">{ACCOUNT_REQUESTS[kind].title}</h3>
        <label className="grid gap-2 text-sm font-bold !text-slate-800">Additional information (optional)
          <textarea rows={3} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white p-3 font-normal !text-slate-950" />
        </label>
        <label className="flex items-start gap-3 text-sm leading-6 !text-slate-800">
          <input type="checkbox" required checked={acknowledged} onChange={event => setAcknowledged(event.target.checked)} className="mt-1 size-5 shrink-0 accent-emerald-700" />
          {kind === "delete" ? "I understand that completed deletion is permanent and affects all linked account roles. I am requesting a support review." : "I understand this is a support request and no changes are applied immediately."}
        </label>
        <label className="grid gap-2 text-sm font-bold !text-slate-800">Type {ACCOUNT_REQUESTS[kind].confirmation} to confirm
          <input required autoComplete="off" value={confirmation} onChange={event => setConfirmation(event.target.value)} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 !text-slate-950" />
        </label>
        {error && <p role="alert" className="rounded-xl bg-rose-100 p-3 text-sm !text-rose-900">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button disabled={busy || !acknowledged || confirmation !== ACCOUNT_REQUESTS[kind].confirmation} type="submit" className={`min-h-11 rounded-xl px-4 py-3 text-sm font-black !text-white disabled:opacity-50 ${kind === "delete" ? "bg-rose-700" : "bg-[#0D5C3A]"}`}>{busy ? "Submitting…" : "Submit request"}</button>
          <button type="button" disabled={busy} onClick={() => select(null)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold !text-slate-700">Cancel</button>
        </div>
      </form>}
    </div>}
  </section>;
}
