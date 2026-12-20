"use client";

import { useEffect, useState } from "react";
import { Bell, Mail } from "lucide-react";

type Preferences = { liveWalkUpdates: boolean; chatMediaActivity: boolean; financialTransactions: boolean };
const options: Array<{ key: keyof Preferences; label: string; detail: string }> = [
  { key: "liveWalkUpdates", label: "Bookings & PawReport", detail: "Updates about care, bookings and live walks." },
  { key: "chatMediaActivity", label: "Messenger activity", detail: "Messages and shared media notifications." },
  { key: "financialTransactions", label: "Payments & referrals", detail: "Transaction and referral notifications." },
];

export default function AccountDeliveryPreferences() {
  const [push, setPush] = useState<Preferences | null>(null);
  const [saved, setSaved] = useState<Preferences | null>(null);
  const [newsletter, setNewsletter] = useState<boolean | null>(null);
  const [pushStatus, setPushStatus] = useState("Loading preferences…");
  const [emailStatus, setEmailStatus] = useState("Loading email preferences…");
  const [busy, setBusy] = useState(false);
  const [mailBusy, setMailBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void fetch("/api/mobile/notification-preferences", { cache: "no-store", signal }).then(async response => {
      const result = await response.json();
      if (!response.ok || !result.preferences) throw Error();
      if (!signal.aborted) { setPush(result.preferences); setSaved(result.preferences); setPushStatus(""); }
    }).catch(() => { if (!signal.aborted) setPushStatus("Unable to load push preferences. Refresh to retry."); });
    void fetch("/api/email-updates/me", { cache: "no-store", signal }).then(async response => {
      const result = await response.json();
      if (!response.ok || typeof result.subscribed !== "boolean") throw Error();
      if (!signal.aborted) { setNewsletter(result.subscribed); setEmailStatus(""); }
    }).catch(() => { if (!signal.aborted) setEmailStatus("Unable to load email preferences. Refresh to retry."); });
    return () => controller.abort();
  }, []);
  async function savePush() {
    if (!push || busy) return;
    setBusy(true); setPushStatus("");
    try {
      const response = await fetch("/api/mobile/notification-preferences", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(push) });
      const result = await response.json();
      if (!response.ok || !result.preferences) throw Error();
      setPush(result.preferences); setSaved(result.preferences); setPushStatus("Push preferences saved.");
    } catch { setPushStatus("Preferences could not be saved. Please try again."); }
    finally { setBusy(false); }
  }
  async function saveNewsletter(next: boolean) {
    setMailBusy(true); setEmailStatus("");
    try {
      const response = await fetch("/api/email-updates/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscribed: next }) });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw Error();
      setNewsletter(result.subscribed); setEmailStatus(next ? "Subscribed to email updates." : "Unsubscribed from email updates.");
    } catch { setEmailStatus("Email preference could not be saved. Please try again."); }
    finally { setMailBusy(false); }
  }
  return <section id="notifications" className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
    <div className="flex items-center gap-3">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-800"><Bell size={24}/></span>
      <div><h2 className="text-xl font-black !text-slate-950">Notifications</h2><p className="text-sm !text-slate-600">Manage account-wide mobile push preferences.</p></div>
    </div>
    {push && <fieldset disabled={busy} className="mt-4 divide-y divide-slate-100">
      <legend className="sr-only">Push notification categories</legend>
      {options.map(({ key, label, detail }) => <label key={key} className="flex items-center justify-between gap-3 py-4">
        <span className="min-w-0"><span className="block text-sm font-bold !text-slate-950">{label}</span><span className="block text-sm leading-5 !text-slate-600">{detail}</span></span>
        <input type="checkbox" checked={push[key]} onChange={event => { setPush({ ...push, [key]: event.target.checked }); setPushStatus(""); }} className="size-5 shrink-0 accent-emerald-700" />
      </label>)}
      <p className="py-3 text-xs leading-5 !text-slate-600">Delivery also depends on device permissions. Essential account security and operational notices may still be sent.</p>
      <button type="button" disabled={busy || JSON.stringify(push) === JSON.stringify(saved)} onClick={() => void savePush()} className="min-h-11 rounded-xl bg-[#0D5C3A] px-4 py-2 text-sm font-black !text-white disabled:opacity-50">{busy ? "Saving…" : "Save push preferences"}</button>
    </fieldset>}
    {pushStatus && <p role="status" className="mt-3 text-sm !text-slate-700">{pushStatus}</p>}
    <div className="mt-6 border-t border-slate-200 pt-5">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-800"><Mail size={20}/></span>
        <div><h3 className="font-black !text-slate-950">SitGuru news by email</h3><p className="text-sm !text-slate-600">Optional community news and announcements.</p></div>
      </div>
      {newsletter !== null && <label className="mt-4 flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-4 text-sm !text-slate-800">
        <span><strong>{newsletter ? "Subscribed" : "Not subscribed"}</strong><span className="mt-1 block text-xs !text-slate-600">Changing this saves your subscription preference immediately.</span></span>
        <input type="checkbox" checked={newsletter} disabled={mailBusy} onChange={event => void saveNewsletter(event.target.checked)} className="size-5 shrink-0 accent-emerald-700" />
      </label>}
      {emailStatus && <p role="status" className="mt-3 text-sm !text-slate-700">{emailStatus}</p>}
    </div>
  </section>;
}
