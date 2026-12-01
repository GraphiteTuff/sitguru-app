"use client";

import { useActionState, useCallback, useState } from "react";
import TurnstileWidget from "@/components/TurnstileWidget";
import { submitAffiliateApplication } from "@/app/affiliates/apply/actions";

const inputClass = "min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-950";
const fields = [
  { key: "organization_name", label: "Individual or organization name", max: 140 },
  { key: "contact_name", label: "Contact name", max: 140 },
  { key: "business_email", label: "Business email", max: 254, type: "email" },
  { key: "website", label: "Website or public profile URL", max: 500, type: "url" },
  { key: "organization_type", label: "Organization type", max: 100 },
  { key: "geographic_audience", label: "Geographic audience", max: 500 },
] as const;
const longFields = [
  { key: "social_channels", label: "Social media channels", max: 1500, required: false },
  { key: "promotional_methods", label: "How will you promote SitGuru?", max: 2000, required: true },
  { key: "existing_affiliations", label: "Existing affiliate relationships", max: 2000, required: false },
  { key: "joining_reason", label: "Why do you want to join SitGuru?", max: 3000, required: true },
];

export default function AffiliateApplicationForm({ acknowledgment }: { acknowledgment: string }) {
  const [state, action, pending] = useActionState(submitAffiliateApplication, { ok: false, message: "" });
  const [token, setToken] = useState("");
  const clearToken = useCallback(() => setToken(""), []);

  if (state.ok) return <p role="status" className="rounded-xl bg-emerald-50 p-5 text-emerald-950">{state.message}</p>;

  return (
    <form action={action} className="space-y-5 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <label key={field.key} className="block space-y-1 font-semibold">
            {field.label}
            <input className={inputClass} name={field.key} maxLength={field.max} type={"type" in field ? field.type : "text"} required />
          </label>
        ))}
        <label className="block space-y-1 font-semibold">
          Estimated monthly traffic (optional)
          <input className={inputClass} name="monthly_traffic" type="number" min={0} max={10_000_000_000} step={1} />
        </label>
      </div>
      {longFields.map(({ key, label, max, required }) => (
        <label key={key} className="block space-y-1 font-semibold">
          {label}{required ? "" : " (optional)"}
          <textarea className={inputClass} name={key} maxLength={max} required={required} rows={3} />
        </label>
      ))}
      <label className="flex min-h-11 items-start gap-3">
        <input name="acknowledge" value="yes" type="checkbox" required className="mt-1 size-5 shrink-0 accent-emerald-800" />
        {acknowledgment}
      </label>
      <input type="hidden" name="challenge" value={token} />
      <TurnstileWidget action="affiliate-apply" size="flexible" onVerify={setToken} onExpire={clearToken} onError={clearToken} resetKey={state.message} />
      {state.message && <p role="alert" className="font-semibold text-red-800">{state.message}</p>}
      <button type="submit" disabled={pending || !token} className="min-h-12 w-full rounded-xl bg-emerald-800 px-5 py-3 font-bold !text-white disabled:opacity-60 sm:w-auto">
        {pending ? "Submitting…" : "Submit application"}
      </button>
    </form>
  );
}
