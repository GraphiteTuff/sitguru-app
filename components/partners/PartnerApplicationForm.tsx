"use client";

import { CircleCheck } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import {
  PartnerApplicantType,
  PartnerApplicationState,
  submitPartnerApplication,
} from "@/app/partners/actions";

type PartnerApplicationFormProps = {
  applicantType: PartnerApplicantType;
  title: string;
  description: string;
  businessLabel?: string;
  businessPlaceholder?: string;
  typeLabel?: string;
  typeOptions: string[];
  defaultBusinessType?: string;
  websiteLabel?: string;
  websitePlaceholder?: string;
  submitLabel?: string;
};

const initialState: PartnerApplicationState = {
  ok: false,
  message: "",
};

function applicantTypeLabel(type: PartnerApplicantType) {
  switch (type) {
    case "local_partner":
      return "Local Partner";
    case "national_partner":
      return "National Partner";
    case "affiliate":
      return "Growth Affiliate";
    case "ambassador":
      return "SitGuru Ambassador";
  }
}

export default function PartnerApplicationForm({
  applicantType,
  title,
  description,
  businessLabel,
  businessPlaceholder,
  typeLabel = "Type",
  typeOptions,
  defaultBusinessType = "",
  websiteLabel = "Website or Social",
  websitePlaceholder = "https://",
  submitLabel = "Apply Now",
}: PartnerApplicationFormProps) {
  const [state, formAction, pending] = useActionState(
    submitPartnerApplication,
    initialState
  );
  const isLocal = applicantType === "local_partner";
  const showBusinessField = isLocal || applicantType === "national_partner";
  const receipt = useRef<HTMLHeadingElement>(null);
  const optionalLabel = isLocal ? <span className="ml-1 font-normal text-slate-500">(optional)</span> : null;

  useEffect(() => {
    if (isLocal && state.ok) receipt.current?.focus();
  }, [isLocal, state.ok]);

  function submitLocalApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    // Dispatch explicitly so React's form reset does not clear inputs when the server asks for a retry.
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  if (isLocal && state.ok) {
    return (
      <div className="rounded-3xl border border-[#d5e7dc] bg-white p-6 shadow-sm sm:p-8">
        <CircleCheck aria-hidden="true" className="mb-4 size-9 text-[#0D5C3A]" />
        <h2 id="local-partner-application-title" ref={receipt} tabIndex={-1} className="text-2xl! font-black! text-[#092e24]! focus:outline-none">Application received</h2>
        <p className="mt-3! text-base leading-7 text-slate-700">SitGuru will review your application and follow up at the email address you provided.</p>
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] border border-green-100 bg-white p-6 shadow-xl shadow-green-950/5 sm:p-8">
      <div className={isLocal ? "" : "mx-auto max-w-3xl text-center"}>
        {!isLocal && <p className="text-sm font-black uppercase tracking-[0.22em] text-green-700">
          Apply now
        </p>}

        <h2 id={isLocal ? "local-partner-application-title" : undefined} className={isLocal ? "text-2xl! leading-tight! font-black! text-[#092e24]! sm:text-3xl!" : "mt-3 text-4xl font-black tracking-tight text-green-950 sm:text-5xl"}>
          {title}
        </h2>

        <p className={isLocal ? "mt-3! text-base leading-7 text-slate-700" : "mt-4 text-lg leading-8 text-slate-600"}>{description}</p>

        {!isLocal && <div className="mx-auto mt-5 inline-flex rounded-full border border-green-100 bg-green-50 px-4 py-2 text-sm font-bold text-green-800">
          Application Type: {applicantTypeLabel(applicantType)}
        </div>}
      </div>

      <form action={formAction} onSubmit={isLocal ? submitLocalApplication : undefined} aria-busy={pending} className="mt-8 space-y-5">
        <input type="hidden" name="applicant_type" value={applicantType} />

        <div className={isLocal ? "grid gap-4 sm:grid-cols-2" : "grid gap-4 lg:grid-cols-2"}>
          {showBusinessField ? (
            <label className="block">
              <span className="text-sm font-bold text-slate-700">
                {businessLabel ?? "Business / Brand Name"}
              </span>
              <input
                required
                name="business_name"
                type="text"
                autoComplete="organization"
                placeholder={businessPlaceholder ?? "Your business or brand name"}
                className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
              />
            </label>
          ) : null}

          <label className="block">
            <span className="text-sm font-bold text-slate-700">Your Name</span>
            <input
              required
              name="contact_name"
              type="text"
              autoComplete="name"
              placeholder="Your name"
              className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="text-sm font-bold text-slate-700">
              Contact Email
            </span>
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@email.com"
              className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="text-sm font-bold text-slate-700">Phone{optionalLabel}</span>
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder={isLocal ? undefined : "Optional"}
              className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="text-sm font-bold text-slate-700">
              {typeLabel}
            </span>
            <select
              key={defaultBusinessType}
              required
              name="business_type"
              className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
              defaultValue={defaultBusinessType}
            >
              <option value="" disabled>
                Select type
              </option>
              {typeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-bold text-slate-700">
              {websiteLabel}{optionalLabel}
            </span>
            <input
              name="website"
              type="text"
              autoComplete="url"
              placeholder={websitePlaceholder}
              className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="text-sm font-bold text-slate-700">Social URL{optionalLabel}</span>
            <input
              name="social_url"
              type="text"
              placeholder="Instagram, Facebook, LinkedIn, TikTok, etc."
              className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
            />
          </label>

          <div className={isLocal ? "grid gap-4 min-[460px]:grid-cols-3 sm:col-span-2" : "grid gap-4 sm:grid-cols-3 lg:col-span-2"}>
            <label className="block">
              <span className="text-sm font-bold text-slate-700">City</span>
              <input
                required
                name="city"
                type="text"
                autoComplete="address-level2"
                placeholder="City"
                className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="text-sm font-bold text-slate-700">State{optionalLabel}</span>
              <input
                name="state"
                type="text"
                autoComplete="address-level1"
                placeholder="PA"
                maxLength={2}
                className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm uppercase outline-none transition focus:border-green-700 focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="text-sm font-bold text-slate-700">ZIP Code{optionalLabel}</span>
              <input
                name="zip_code"
                type="text"
                autoComplete="postal-code"
                placeholder="18901"
                className="mt-2 w-full rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
              />
            </label>
          </div>

          <label className={isLocal ? "block sm:col-span-2" : "block lg:col-span-2"}>
            <span className="text-sm font-bold text-slate-700">
              Tell us how you want to partner with SitGuru{optionalLabel}
            </span>
            <textarea
              name="message"
              rows={5}
              placeholder="Tell us about your business, audience, community, outreach ideas, or why you want to partner with SitGuru."
              className="mt-2 w-full resize-none rounded-xl border border-green-100 bg-[#fbfaf6] px-4 py-3 text-sm outline-none transition focus:border-green-700 focus:bg-white"
            />
          </label>
        </div>

        {state.message ? (
          <div
            role={state.ok ? "status" : "alert"}
            className={`rounded-2xl border px-4 py-3 text-sm font-bold ${
              state.ok
                ? "border-green-200 bg-green-50 text-green-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {state.message}
          </div>
        ) : null}

        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-green-100 bg-[#fbfaf6] p-4 sm:flex-row">
          {!isLocal && <p className="text-sm font-semibold text-green-800">
            Applications are reviewed by SitGuru Admin before approval.
          </p>}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-green-800 px-6 py-3 text-sm font-black text-white shadow-lg shadow-green-900/15 transition hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {pending ? "Submitting..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
