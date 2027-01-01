"use client";

import { useCallback, useEffect, useState } from "react";
// Match signup/login’s cookie-backed browser client and static NEXT_PUBLIC_* config.
import { supabase } from "@/lib/supabase";
import { normalizeRegistrationPhone, registrationNext, validRegistrationEmail, validRegistrationName } from "@/lib/auth/registration-policy";

type Registration = { pending: boolean; fullName?: string; zipCode?: string; email?: string; phone?: string; emailVerified?: boolean; phoneVerified?: boolean; hasPhoto?: boolean };
const endpoint = "/api/auth/complete-registration";

function next() { return registrationNext(new URLSearchParams(window.location.search).get("next")); }
async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ? { Authorization: "Bearer " + data.session.access_token } : undefined;
}
async function loadRegistration(signal?: AbortSignal): Promise<Registration | null> {
  const headers = await authHeaders();
  if (signal?.aborted) return null;
  const res = await fetch(endpoint, { cache: "no-store", headers, signal });
  if (signal?.aborted) return null;
  if (res.status === 401) { window.location.replace("/login?next=" + encodeURIComponent("/registration/complete")); return null; }
  const data = await res.json();
  if (signal?.aborted) return null;
  if (!res.ok) throw new Error(data.error || "Unable to load registration.");
  if (!data.pending) { window.location.replace(next()); return null; }
  return data;
}

export default function CompleteRegistration() {
  const [record, setRecord] = useState<Registration | null>(null);
  const [name, setName] = useState("");
  const [zip, setZip] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [placeResult, setPlaceResult] = useState<{ zip: string; label: string } | null>(null);
  const place = placeResult && placeResult.zip === zip ? placeResult.label : "";
  const applyRegistration = useCallback((data: Registration, initial: boolean) => {
    setRecord(data);
    if (initial) {
      setName(data.fullName || "");
      setZip(data.zipCode || "");
      setEmail(data.email || "");
      setPhone(data.phone || "");
    }
  }, []);
  async function refresh(initial = false) {
    const data = await loadRegistration();
    if (data) applyRegistration(data, initial);
  }
  useEffect(() => {
    const controller = new AbortController();
    void loadRegistration(controller.signal).then(data => {
      if (data && !controller.signal.aborted) applyRegistration(data, true);
    }).catch(e => {
      if (!controller.signal.aborted) setMessage(e instanceof Error ? e.message : "Unable to load registration.");
    });
    return () => controller.abort();
  }, [applyRegistration]);
  useEffect(() => {
    if (!/^\d{5}$/.test(zip)) return;
    const controller = new AbortController();
    void fetch("/api/zip-lookup?zip=" + zip, { signal: controller.signal }).then(r => r.json()).then(d => {
      if (controller.signal.aborted) return;
      const loc = d.location || d;
      setPlaceResult({ zip, label: loc.city && loc.state ? loc.city + ", " + loc.state : "" });
    }).catch(() => {
      if (!controller.signal.aborted) setPlaceResult({ zip, label: "" });
    });
    return () => controller.abort();
  }, [zip]);
  async function run(action: () => Promise<void>) {
    setBusy(true); setMessage("");
    try { await action(); } catch (e) { setMessage(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(false); }
  }
  async function sendEmail() {
    if (!validRegistrationEmail(email)) throw new Error("Enter a valid email address.");
    const { error } = await supabase.auth.updateUser({email:email.trim().toLowerCase()},
      {emailRedirectTo:window.location.origin + "/auth/callback?next=" + encodeURIComponent("/registration/complete")});
    if (error) throw error;
    setMessage("Check your inbox to confirm your email, then return here and refresh verification.");
  }
  async function sendPhone() {
    const normalized=normalizeRegistrationPhone(phone);
    if (!normalized) throw new Error("Enter a valid US mobile number.");
    const { error } = await supabase.auth.updateUser({phone:normalized});
    if (error) throw error;
    setSent(true); setMessage("Enter the verification code sent to your mobile number.");
  }
  async function verifyPhone() {
    const { error } = await supabase.auth.verifyOtp({ phone: normalizeRegistrationPhone(phone), token:code.trim(), type:"phone_change" });
    if (error) throw error;
    await refresh(); setMessage("Mobile number verified.");
  }
  async function uploadPhoto(file: File) {
    const body=new FormData();body.append("photo",file);
    const res=await fetch(endpoint,{method:"POST",headers:await authHeaders(),body});
    const data=await res.json();
    if(!res.ok)throw new Error(data.error || "Could not upload your photo.");
    await refresh();setMessage("Profile photo saved.");
  }
  async function complete() {
    const res = await fetch(endpoint, { method:"POST", headers:{"Content-Type":"application/json", ...await authHeaders()},
      body:JSON.stringify({fullName:name,zipCode:zip,acceptedTerms:terms}) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not save registration.");
    window.location.replace(next());
  }
  const field="w-full rounded-xl border border-slate-300 px-3 py-3 text-slate-900";
  const button="rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white disabled:opacity-50";
  return <main className="mx-auto max-w-lg px-5 py-10">
    <section className="rounded-3xl border bg-white p-6 shadow-sm">
      <h1 className="text-3xl font-bold text-slate-900">Finish joining SitGuru</h1>
      <p className="mt-2 text-slate-600">Complete your contact details and service location before using your new account. Your contact information stays private.</p>
      {message && <p role="status" className="my-4 rounded-xl bg-slate-100 p-3 text-sm text-slate-800">{message}</p>}
      {!record ? <button className={button+" mt-4"} disabled={busy} onClick={()=>void run(()=>refresh(true))}>Load registration</button> :
      <div className="mt-5 space-y-4">
        <label className="block font-semibold">First and last name<input className={field} value={name} onChange={e=>setName(e.target.value)} autoComplete="name" required /></label>
        <label className="block font-semibold">ZIP code<input className={field} value={zip} onChange={e=>setZip(e.target.value.replace(/\D/g,"").slice(0,5))} inputMode="numeric" autoComplete="postal-code" required /></label>
        <div aria-live="polite" className="rounded-xl bg-emerald-50 p-3 text-sm">City and state: {place || "Automatically verified from your ZIP when you finish."}</div>
        <label className="block font-semibold">Email {record.emailVerified ? "— verified" : "— verification required"}
          <input className={field} value={email} onChange={e=>setEmail(e.target.value)} type="email" readOnly={record.emailVerified} required /></label>
        {!record.emailVerified && <button className={button} disabled={busy} onClick={()=>void run(sendEmail)}>Send confirmation email</button>}
        <label className="block font-semibold">Mobile number {record.phoneVerified ? "— verified" : "— verification required"}
          <input className={field} value={phone} onChange={e=>{setPhone(e.target.value);setSent(false);}} type="tel" readOnly={record.phoneVerified} required /></label>
        {!record.phoneVerified && <button className={button} disabled={busy} onClick={()=>void run(sendPhone)}>Send verification code</button>}
        {sent && !record.phoneVerified && <div className="flex gap-2"><input aria-label="SMS verification code" className={field} value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code"/><button className={button} disabled={busy||code.trim().length!==6} onClick={()=>void run(verifyPhone)}>Verify</button></div>}
        <button className="text-sm font-bold text-emerald-800 underline" disabled={busy} onClick={()=>void run(()=>refresh())}>Refresh verification status</button>
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-900">{name.trim().split(/\s+/).map(n=>n[0]).slice(0,2).join("").toUpperCase()||"SG"}</span>
          <p className="text-sm">Choose a personal profile photo or a photo of your pet. Your initials display until you choose a photo.</p>
        </div>
        <label className="block font-semibold">{record.hasPhoto?"Profile photo on file — replace if desired":"Add a profile or pet photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className={field} onChange={e=>{const file=e.target.files?.[0];if(file)void run(()=>uploadPhoto(file));}}/>
          <span className="block text-xs font-normal text-slate-600">Use a photo you have permission to share publicly on your profile.</span>
        </label>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={terms} onChange={e=>setTerms(e.target.checked)}/><span>I agree to the <a className="underline" href="/terms" target="_blank" rel="noreferrer">SitGuru Terms</a> and <a className="underline" href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span></label>
        <button className={button+" w-full"} disabled={busy || !record.emailVerified || !record.phoneVerified || !validRegistrationName(name) || !/^\d{5}$/.test(zip) || !terms} onClick={()=>void run(complete)}>Complete registration</button>
      </div>}
      <button className="mt-5 text-sm font-bold text-slate-600 underline" onClick={()=>void supabase.auth.signOut().then(()=>window.location.replace("/login"))}>Sign out</button>
    </section>
  </main>;
}
