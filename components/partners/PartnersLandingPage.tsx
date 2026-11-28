"use client";

/**
 * SitGuru Partners landing — B2B partnership explainer + validated inquiry form.
 * Tracks: local pet business, wellness/care, community, corporate, investor.
 * Track selection switches Scout / Taco / Rogue via AIScoutCompanion modes.
 */

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  Handshake,
  HeartPulse,
  Network,
  ShieldCheck,
  Sparkles,
  Store,
  UsersRound,
} from "lucide-react";
import { AIScoutCompanion } from "@/components/officers/AIScoutCompanion";
import type { CompanionLayoutMode } from "@/lib/companions/bot-config";
import { submitPartnershipInquiry } from "@/lib/contact/partner-api";

const BRAND = "#0D5C3A";
const BRAND_DEEP = "#09462C";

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

const BENEFITS = [
  {
    title: "Reach local pet families",
    description:
      "Connect your storefront, service, or organization with Pet Parents and Gurus already looking for trusted local care on SitGuru.",
    icon: <ShieldCheck className="h-6 w-6" aria-hidden />,
  },
  {
    title: "Co-marketing that converts",
    description:
      "Use QR signage, referral links, and partner pathways so walk-ins and followers can discover SitGuru — and you earn when qualified bookings happen.",
    icon: <Activity className="h-6 w-6" aria-hidden />,
  },
  {
    title: "Built for many partner types",
    description:
      "Local businesses, wellness pros, community groups, brands, and growth partners each get a clear track — pet wellness is one option, not the only one.",
    icon: <Handshake className="h-6 w-6" aria-hidden />,
  },
] as const;

const PATHWAYS = [
  {
    href: "/partners/local",
    title: "Local Partner Program",
    description:
      "Pet stores, groomers, trainers, rescues, vets, apartments, and neighborhood businesses.",
  },
  {
    href: "/partners/national",
    title: "National & brand partners",
    description: "Multi-market brands and larger sponsorship or co-marketing plays.",
  },
  {
    href: "/partners/apply",
    title: "Full partner application",
    description: "Longer form if you already know your partner, affiliate, or ambassador path.",
  },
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

/** GPU-composited section reveal (opacity + translate3d). */
function PartnerReveal({
  children,
  className = "",
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) {
      // Visibility is handled by CSS for reduced-motion; mark in for consistency.
      queueMicrotask(() => setVisible(true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`partner-reveal ${visible ? "partner-reveal--in" : ""} ${className}`}
      style={{ transitionDelay: visible ? `${delayMs}ms` : "0ms" }}
    >
      {children}
    </div>
  );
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
    if (!emailCheck.test(fields.email)) {
      activeErrors.email = "Provide a valid corporate email address.";
    }
    if (fields.trackDetails.trim().length < 15) {
      activeErrors.trackDetails =
        "Please share a brief strategy overview (min 15 characters).";
    }

    setErrors(activeErrors);
    return Object.keys(activeErrors).length === 0;
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const trackLabel =
        TRACKS.find((item) => item.id === track)?.label || track;
      const details = [
        fields.trackDetails.trim(),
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
    } catch (err) {
      console.error("Partnership ingestion failure:", err);
      setSubmitError("Unable to submit right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen font-sans antialiased text-slate-900"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 80% 45% at 0% 0%, rgba(13,92,58,0.10), transparent 55%), radial-gradient(ellipse 55% 35% at 100% 8%, rgba(15,118,110,0.08), transparent 50%), linear-gradient(180deg, #f7fbf9 0%, #eef6f1 40%, #f8fafc 100%)",
      }}
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8 lg:py-20">
        <PartnerReveal className="mx-auto mb-14 max-w-3xl text-center md:mb-20">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-emerald-800">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Partner with SitGuru
          </p>
          <h1 className="mt-4 text-balance text-4xl font-black tracking-tight text-slate-950 sm:text-5xl md:text-6xl md:leading-[1.05]">
            Partner with SitGuru —{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: `linear-gradient(90deg, ${BRAND} 0%, #0f766e 100%)`,
              }}
            >
              local businesses welcome
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-base font-semibold leading-relaxed text-slate-500 sm:text-lg">
            Pet stores, groomers, daycares, cafés, apartments, wellness pros,
            rescues, campuses, brands, and growth partners can all apply. Pet
            wellness is one track — not the only way to partner.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="#partner-apply"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D5C3A] px-6 py-3 text-sm font-black text-white shadow-lg shadow-emerald-900/15 transition hover:bg-[#09462C]"
            >
              Start partnership request
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
            <Link
              href="/partners/local"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-6 py-3 text-sm font-black text-emerald-900 transition hover:bg-emerald-50"
            >
              Local Partner Program
            </Link>
          </div>
        </PartnerReveal>

        <PartnerReveal className="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-3 md:mb-14">
          {PATHWAYS.map((pathway) => (
            <Link
              key={pathway.href}
              href={pathway.href}
              className="rounded-2xl border border-emerald-100/80 bg-white/90 p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
            >
              <p className="text-sm font-black text-slate-950">{pathway.title}</p>
              <p className="mt-1.5 text-xs font-semibold leading-relaxed text-slate-500">
                {pathway.description}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-black text-[#0D5C3A]">
                Learn more
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </span>
            </Link>
          ))}
        </PartnerReveal>

        <PartnerReveal className="mb-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:mb-20">
          {BENEFITS.map((benefit, index) => (
            <PartnerReveal
              key={benefit.title}
              delayMs={index * 80}
              className="rounded-2xl border border-emerald-100/80 bg-white/90 p-6 shadow-sm backdrop-blur-[2px] transition hover:border-emerald-200 hover:shadow-md"
            >
              <span
                className="grid h-11 w-11 place-items-center rounded-xl text-white"
                style={{ backgroundColor: BRAND }}
              >
                {benefit.icon}
              </span>
              <h2 className="mt-4 text-lg font-black tracking-tight text-slate-950">
                {benefit.title}
              </h2>
              <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-500">
                {benefit.description}
              </p>
            </PartnerReveal>
          ))}
        </PartnerReveal>

        <PartnerReveal className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <aside
            data-brand-green
            className="public-dark-section lg:sticky lg:top-8 lg:col-span-4 overflow-hidden rounded-2xl p-6 text-white shadow-xl shadow-emerald-950/20 sm:p-7"
            style={{
              backgroundImage: `linear-gradient(155deg, ${BRAND} 0%, ${BRAND_DEEP} 55%, #0f766e 100%)`,
              color: "#ffffff",
            }}
          >
            <h2
              className="text-xl font-black tracking-tight !text-white"
              style={{ color: "#ffffff" }}
            >
              Partner perks
            </h2>
            <p className="mt-1 text-sm font-semibold text-emerald-50/95">
              Referrals, QR tools, companion support, and shared growth for
              businesses and organizations of many kinds.
            </p>

            <div className="mt-8 space-y-6">
              <div className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/15 text-emerald-100">
                  <Check className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h3
                    className="text-sm font-black !text-white"
                    style={{ color: "#ffffff" }}
                  >
                    Local referral pathways
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold leading-relaxed text-emerald-100/90">
                    Send pet families to SitGuru with trackable links and QR
                    tools — earn when qualified bookings complete.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/15 text-emerald-100">
                  <Check className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h3
                    className="text-sm font-black !text-white"
                    style={{ color: "#ffffff" }}
                  >
                    AI context hand-offs
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold leading-relaxed text-emerald-100/90">
                    Scout, Taco, or Rogue switches with your track so the right
                    companion stays ready while you apply.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-2 border-t border-white/15 pt-6 text-xs font-semibold text-emerald-100/85">
              <p>
                Also explore{" "}
                <Link
                  href="/partners/local"
                  className="underline underline-offset-2"
                >
                  local
                </Link>
                ,{" "}
                <Link
                  href="/partners/national"
                  className="underline underline-offset-2"
                >
                  national
                </Link>
                ,{" "}
                <Link
                  href="/ambassadors"
                  className="underline underline-offset-2"
                >
                  ambassadors
                </Link>
                {showAffiliateEnrollment && (
                  <> and <Link href="/affiliates" className="underline underline-offset-2">Affiliate &amp; Publisher Program</Link></>
                )}
                .
              </p>
            </div>
          </aside>

          <section
            id="partner-apply"
            className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7 md:p-8"
          >
            {submitted ? (
              <div className="animate-fadeIn py-14 text-center">
                <span
                  className="mx-auto grid h-16 w-16 place-items-center rounded-full text-white"
                  style={{ backgroundColor: BRAND }}
                >
                  <Check className="h-8 w-8" aria-hidden />
                </span>
                <h2 className="mt-5 text-2xl font-black text-slate-950">
                  Application received
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-sm font-semibold text-slate-500">
                  Our alliances team is reviewing your partnership details.
                  Expect a response within one business day.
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
                className="space-y-6"
                noValidate
              >
                <div>
                  <label className="mb-2 block text-xs font-black uppercase tracking-[0.12em] text-slate-500">
                    What kind of partner are you?
                  </label>
                  <p className="mb-3 text-xs font-semibold text-slate-500">
                    Choose the closest fit — local businesses and pet service
                    shops belong here too, not only wellness clinics.
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
                          <span className="text-[10px] font-semibold leading-snug text-slate-400">
                            {item.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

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
                      autoComplete="organization"
                      value={fields.companyName}
                      onChange={handleInputChange}
                      placeholder="e.g., Neighborhood Pet Supply, Happy Trails Daycare"
                      className={fieldClass(Boolean(errors.companyName))}
                      aria-invalid={Boolean(errors.companyName)}
                    />
                    {errors.companyName ? (
                      <p className="mt-1.5 text-xs font-bold text-rose-600">
                        {errors.companyName}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="contactName"
                      className="mb-1.5 block text-xs font-black uppercase tracking-[0.12em] text-slate-600"
                    >
                      Contact anchor name
                    </label>
                    <input
                      id="contactName"
                      name="contactName"
                      type="text"
                      autoComplete="name"
                      value={fields.contactName}
                      onChange={handleInputChange}
                      placeholder="Primary contact"
                      className={fieldClass(Boolean(errors.contactName))}
                      aria-invalid={Boolean(errors.contactName)}
                    />
                    {errors.contactName ? (
                      <p className="mt-1.5 text-xs font-bold text-rose-600">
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
                    Corporate email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={fields.email}
                    onChange={handleInputChange}
                    placeholder="partnerships@company.com"
                    className={fieldClass(Boolean(errors.email))}
                    aria-invalid={Boolean(errors.email)}
                  />
                  {errors.email ? (
                    <p className="mt-1.5 text-xs font-bold text-rose-600">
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
                    Partnership strategic proposal
                  </label>
                  <textarea
                    id="trackDetails"
                    name="trackDetails"
                    rows={4}
                    value={fields.trackDetails}
                    onChange={handleInputChange}
                    placeholder="Tell us about your business or organization and how you’d like to partner — referrals, QR at checkout, events, co-marketing, or something else…"
                    className={fieldClass(Boolean(errors.trackDetails))}
                    aria-invalid={Boolean(errors.trackDetails)}
                  />
                  {errors.trackDetails ? (
                    <p className="mt-1.5 text-xs font-bold text-rose-600">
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
                    : "Deploy partnership request"}
                  {!loading ? (
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  ) : null}
                </button>

                <p className="text-center text-[11px] font-semibold text-slate-400">
                  Prefer the full packet?{" "}
                  <Link
                    href="/partners/apply"
                    className="font-black text-[#0D5C3A] hover:underline"
                  >
                    Open partner application
                  </Link>
                </p>
              </form>
            )}
          </section>
        </PartnerReveal>
      </div>

      <AIScoutCompanion mode={companionMode} currentPath="/partners" />
    </div>
  );
}
