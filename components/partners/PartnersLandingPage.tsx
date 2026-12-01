"use client";

/**
 * SitGuru Partners landing — B2B partnership explainer + validated inquiry form.
 * Tracks: local pet business, wellness/care, community, corporate, investor.
 * Track selection switches Scout / Taco / Rogue via AIScoutCompanion modes.
 */

import {
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  Check,
  HeartPulse,
  Network,
  Store,
  UsersRound,
} from "lucide-react";
import { AIScoutCompanion } from "@/components/officers/AIScoutCompanion";
import type { CompanionLayoutMode } from "@/lib/companions/bot-config";
import { submitPartnershipInquiry } from "@/lib/contact/partner-api";
import { getPartnerPrograms } from "./PartnerProgramLinks";

const BRAND = "#0D5C3A";


export type PartnerTrack =
  | "local"
  | "wellness"
  | "community"
  | "corporate"
  | "investor";

interface PartnerFields {
  companyName: string;
  contactName: string;
  email: string;
  trackDetails: string;
  localFocus: string;
  wellnessFocus: string;
  hasAppIntegration: boolean;
}

interface ValidationErrors {
  companyName?: string;
  contactName?: string;
  email?: string;
  trackDetails?: string;
}

const TRACKS: Array<{
  id: PartnerTrack;
  label: string;
  hint: string;
  icon: ReactNode;
}> = [
  {
    id: "local",
    label: "Local Pet Business",
    hint: "Stores, groomers, daycares, cafés, apartments",
    icon: <Store className="h-5 w-5" aria-hidden />,
  },
  {
    id: "wellness",
    label: "Pet Wellness & Care",
    hint: "Vets, trainers, clinics, therapists",
    icon: <HeartPulse className="h-5 w-5" aria-hidden />,
  },
  {
    id: "community",
    label: "Community & Nonprofits",
    hint: "Rescues, campuses, neighborhood groups",
    icon: <UsersRound className="h-5 w-5" aria-hidden />,
  },
  {
    id: "corporate",
    label: "Brand / Corporate",
    hint: "National brands, retail, multi-location",
    icon: <Building2 className="h-5 w-5" aria-hidden />,
  },
  {
    id: "investor",
    label: "Investor / Growth",
    hint: "Firms, press, strategic partners",
    icon: <Network className="h-5 w-5" aria-hidden />,
  },
];

const LOCAL_FOCUS_OPTIONS = [
  "Pet store / retail",
  "Grooming / spa",
  "Dog daycare or boarding",
  "Pet-friendly café or hospitality",
  "Apartment / property management",
  "Other local pet business",
] as const;

const WELLNESS_FOCUS_OPTIONS = [
  "Veterinary clinic or hospital",
  "Training / behavior",
  "Preventative wellness",
  "Nutrition / supplements",
  "Other pet care professional",
] as const;

function companionModeForTrack(track: PartnerTrack): CompanionLayoutMode {
  if (track === "investor") return "public-investor";
  if (track === "corporate" || track === "community" || track === "local") {
    return "public-ambassador";
  }
  return "public-guru";
}

function apiPartnerTypeForTrack(
  track: PartnerTrack,
): "parent" | "guru" | "ambassador" | "partner" | "investor" {
  if (track === "investor") return "investor";
  return "partner";
}

function fieldClass(hasError: boolean) {
  return [
    "min-h-12 w-full rounded-xl border bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:ring-4",
    hasError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
      : "border-slate-200 focus:border-[#0D5C3A] focus:ring-emerald-100",
  ].join(" ");
}

export default function PartnersLandingPage({ showAffiliateEnrollment }: { showAffiliateEnrollment: boolean }) {
  const [track, setTrack] = useState<PartnerTrack>("local");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fields, setFields] = useState<PartnerFields>({
    companyName: "",
    contactName: "",
    email: "",
    trackDetails: "",
    localFocus: LOCAL_FOCUS_OPTIONS[0],
    wellnessFocus: WELLNESS_FOCUS_OPTIONS[0],
    hasAppIntegration: false,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const formSection = useRef<HTMLElement>(null);
  const companionMode = companionModeForTrack(track);

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFields((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof ValidationErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleCheckboxChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFields((prev) => ({ ...prev, hasAppIntegration: e.target.checked }));
  };

  const validate = (): boolean => {
    const activeErrors: ValidationErrors = {};
    const emailCheck = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!fields.companyName.trim()) {
      activeErrors.companyName = "Organization name is required.";
    }
    if (!fields.contactName.trim()) {
      activeErrors.contactName = "Please provide a primary contact name.";
    }
    if (!emailCheck.test(fields.email.trim())) {
      activeErrors.email = "Enter a valid contact email address.";
    }
    if (fields.trackDetails.trim().length < 15) {
      activeErrors.trackDetails =
        "Tell us how you’d like to partner in at least 15 characters.";
    }

    setErrors(activeErrors);
    return Object.keys(activeErrors).length === 0;
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (loading) return;
    if (!validate()) {
      requestAnimationFrame(() => formSection.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    setLoading(true);
    try {
      const trackLabel =
        TRACKS.find((item) => item.id === track)?.label || track;
      const details = [
        fields.trackDetails.trim(),
        `Contact name: ${fields.contactName.trim()}`,
        `Partnership track: ${trackLabel}`,
        track === "local" ? `Local business focus: ${fields.localFocus}` : null,
        track === "wellness" ? `Wellness / care focus: ${fields.wellnessFocus}` : null,
        `API / webhook integration intent: ${
          fields.hasAppIntegration ? "Yes" : "No"
        }`,
      ]
        .filter(Boolean)
        .join("\n");

      const result = await submitPartnershipInquiry({
        partnerType: apiPartnerTypeForTrack(track),
        fullName: fields.contactName.trim(),
        email: fields.email.trim(),
        organization: fields.companyName.trim(),
        partnerCategory: trackLabel,
        message: details,
        source: "partners-landing",
        pagePath: "/partners",
      });

      if (!result.success) {
        setSubmitError(
          result.error || "Unable to submit right now. Please try again.",
        );
        return;
      }

      setSubmitted(true);
      requestAnimationFrame(() => formSection.current?.querySelector("h2")?.focus());
    } catch (err) {
      console.error("Partnership ingestion failure:", err);
      setSubmitError("Unable to submit right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f6faf7] font-sans text-slate-900">
      <section className="bg-[#083b2e] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-12 lg:px-10 lg:py-16">
          <div>
            <p className="text-sm font-extrabold tracking-[0.16em] text-[#d3f4a9] uppercase">SitGuru Partner Network</p>
            <h1 className="mt-4! text-4xl! leading-[1.06]! tracking-[-0.045em]! text-balance text-white! sm:text-5xl! xl:text-6xl!">Grow with SitGuru</h1>
            <p className="mt-5! max-w-xl text-lg leading-8 text-emerald-50">
              Help more pet families find trusted care through local referrals, brand campaigns, and community outreach.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="#partner-programs" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#d3f4a9] px-5 py-3 text-base font-bold text-[#113c28] hover:bg-[#e1fac5]">Explore programs</Link>
              <Link href="#partner-apply" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-100/60 px-5 py-3 text-base font-bold text-white hover:bg-white/10">Send an inquiry</Link>
            </div>
            <p className="mt-5! text-sm font-semibold text-emerald-50">
              Already a partner? <Link href="/partners/dashboard" className="underline! underline-offset-4 hover:text-white">Open your dashboard</Link>
            </p>
          </div>
          <Image src="/images/petperks/petperks-hero-sharing.jpg" alt="A person using a phone at home with their dog" width={1600} height={896} sizes="(min-width: 1280px) 550px, (min-width: 1024px) 45vw, 95vw" preload className="h-auto w-full rounded-3xl ring-1 ring-white/25" />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <section id="partner-programs" aria-labelledby="partner-programs-title" className="scroll-mt-28">
          <h2 id="partner-programs-title" className="text-3xl! font-black! tracking-tight! text-[#092e24]! sm:text-4xl!">Find the right program</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {getPartnerPrograms(showAffiliateEnrollment).map(program => (
              <li key={program.href} className="rounded-2xl border border-[#d5e7dc] bg-white p-5 sm:p-6">
                <h3 className="text-xl! font-extrabold! text-[#092e24]!">
                  <Link href={program.href} className="underline! decoration-[#86b39b] underline-offset-4 hover:text-[#0D5C3A]">{program.title}</Link>
                </h3>
                <p className="mt-3! text-base leading-7 text-slate-700">{program.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-12 grid items-start gap-8 sm:mt-16 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)] lg:gap-10">
          <aside className="rounded-3xl border border-[#d5e7dc] bg-[#e7f5eb] p-6 sm:p-8">
            <h2 className="text-2xl! font-black! text-[#092e24]!">Have something else in mind?</h2>
            <p className="mt-3! text-base leading-7 text-slate-700">Tell us about a partnership idea, community initiative, or investment inquiry. SitGuru will review your message and follow up by email.</p>
            <Link href="/partners/apply#inquiry-form" className="mt-4 inline-flex min-h-11 items-center font-bold text-[#0D5C3A] underline! underline-offset-4">Use the detailed inquiry form</Link>
          </aside>

          <section
            id="partner-apply"
            ref={formSection}
            aria-labelledby="partner-inquiry-title"
            className="min-w-0 scroll-mt-28 rounded-3xl border border-[#d5e7dc] bg-white p-5 shadow-sm sm:p-7 md:p-8"
          >
            {submitted ? (
              <div className="animate-fadeIn py-14 text-center">
                <span
                  className="mx-auto grid h-16 w-16 place-items-center rounded-full text-white"
                  style={{ backgroundColor: BRAND }}
                >
                  <Check className="h-8 w-8" aria-hidden />
                </span>
                <h2 id="partner-inquiry-title" tabIndex={-1} className="mt-5 text-2xl! font-black! text-slate-950!">
                  Inquiry received
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-sm font-semibold text-slate-500">
                  SitGuru will review your inquiry and follow up at the email address you provided.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setSubmitError(null);
                  }}
                  className="mt-6 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-black text-[#0D5C3A] transition hover:bg-emerald-100"
                >
                  Submit another proposal
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleFormSubmit}
                aria-busy={loading}
                className="space-y-6"
                noValidate
              >
                <h2 id="partner-inquiry-title" className="text-2xl! font-black! text-[#092e24]!">Send a partnership inquiry</h2>
                <fieldset>
                  <legend className="mb-3 text-sm font-bold text-slate-700">What kind of partnership are you interested in?</legend>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                    {TRACKS.map((item) => {
                      const selected = track === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTrack(item.id)}
                          aria-pressed={selected}
                          className={`flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition ${
                            selected
                              ? "border-[#0D5C3A] bg-emerald-50 shadow-sm ring-2 ring-[#0D5C3A]/20"
                              : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/40"
                          }`}
                        >
                          <span
                            className={`grid h-9 w-9 place-items-center rounded-lg ${
                              selected
                                ? "bg-[#0D5C3A] text-white"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {item.icon}
                          </span>
                          <span
                            className={`text-xs font-black leading-tight ${
                              selected ? "text-[#0D5C3A]" : "text-slate-800"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="text-xs font-semibold leading-snug text-slate-600">
                            {item.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="companyName"
                      className="mb-1.5 block text-xs font-black uppercase tracking-[0.12em] text-slate-600"
                    >
                      Company / group name
                    </label>
                    <input
                      id="companyName"
                      name="companyName"
                      type="text"
                      required
                      maxLength={120}
                      autoComplete="organization"
                      value={fields.companyName}
                      onChange={handleInputChange}
                      placeholder="e.g., Neighborhood Pet Supply, Happy Trails Daycare"
                      className={fieldClass(Boolean(errors.companyName))}
                      aria-invalid={Boolean(errors.companyName)}
                      aria-describedby={errors.companyName ? "companyName-error" : undefined}
                    />
                    {errors.companyName ? (
                      <p id="companyName-error" className="mt-1.5 text-xs font-bold text-rose-600">
                        {errors.companyName}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="contactName"
                      className="mb-1.5 block text-xs font-black uppercase tracking-[0.12em] text-slate-600"
                    >
                      Contact name
                    </label>
                    <input
                      id="contactName"
                      name="contactName"
                      type="text"
                      required
                      maxLength={120}
                      autoComplete="name"
                      value={fields.contactName}
                      onChange={handleInputChange}
                      placeholder="Primary contact"
                      className={fieldClass(Boolean(errors.contactName))}
                      aria-invalid={Boolean(errors.contactName)}
                      aria-describedby={errors.contactName ? "contactName-error" : undefined}
                    />
                    {errors.contactName ? (
                      <p id="contactName-error" className="mt-1.5 text-xs font-bold text-rose-600">
                        {errors.contactName}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-xs font-black uppercase tracking-[0.12em] text-slate-600"
                  >
                    Contact email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    maxLength={180}
                    autoComplete="email"
                    value={fields.email}
                    onChange={handleInputChange}
                    placeholder="partnerships@company.com"
                    className={fieldClass(Boolean(errors.email))}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "email-error" : undefined}
                  />
                  {errors.email ? (
                    <p id="email-error" className="mt-1.5 text-xs font-bold text-rose-600">
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                {track === "local" ? (
                  <div className="animate-fadeIn">
                    <label
                      htmlFor="localFocus"
                      className="mb-1.5 block text-xs font-black uppercase tracking-[0.12em] text-slate-600"
                    >
                      Business type
                    </label>
                    <select
                      id="localFocus"
                      name="localFocus"
                      value={fields.localFocus}
                      onChange={handleInputChange}
                      className={fieldClass(false)}
                    >
                      {LOCAL_FOCUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                {track === "wellness" ? (
                  <div className="animate-fadeIn">
                    <label
                      htmlFor="wellnessFocus"
                      className="mb-1.5 block text-xs font-black uppercase tracking-[0.12em] text-slate-600"
                    >
                      Care / wellness focus
                    </label>
                    <select
                      id="wellnessFocus"
                      name="wellnessFocus"
                      value={fields.wellnessFocus}
                      onChange={handleInputChange}
                      className={fieldClass(false)}
                    >
                      {WELLNESS_FOCUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 transition hover:border-emerald-200">
                  <input
                    type="checkbox"
                    checked={fields.hasAppIntegration}
                    onChange={handleCheckboxChange}
                    className="h-4 w-4 rounded border-slate-300 text-[#0D5C3A] focus:ring-[#0D5C3A]"
                  />
                  We intend to link services via SitGuru webhooks / developer
                  API
                </label>

                <div>
                  <label
                    htmlFor="trackDetails"
                    className="mb-1.5 block text-xs font-black uppercase tracking-[0.12em] text-slate-600"
                  >
                    How would you like to partner?
                  </label>
                  <textarea
                    id="trackDetails"
                    name="trackDetails"
                    rows={4}
                    required
                    minLength={15}
                    maxLength={3000}
                    value={fields.trackDetails}
                    onChange={handleInputChange}
                    placeholder="Tell us about your business or organization and how you’d like to partner — referrals, QR at checkout, events, co-marketing, or something else…"
                    className={fieldClass(Boolean(errors.trackDetails))}
                    aria-invalid={Boolean(errors.trackDetails)}
                    aria-describedby={errors.trackDetails ? "trackDetails-error" : undefined}
                  />
                  {errors.trackDetails ? (
                    <p id="trackDetails-error" className="mt-1.5 text-xs font-bold text-rose-600">
                      {errors.trackDetails}
                    </p>
                  ) : null}
                </div>

                {submitError ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
                  >
                    {submitError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D5C3A] px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-emerald-900/15 transition hover:bg-[#09462C] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading
                    ? "Submitting partnership request..."
                    : "Send inquiry"}
                </button>

              </form>
            )}
          </section>
        </div>
      </div>

      <AIScoutCompanion mode={companionMode} currentPath="/partners" />
    </main>
  );
}
