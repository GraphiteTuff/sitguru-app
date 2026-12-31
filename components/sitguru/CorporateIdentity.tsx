import { CORE_VALUES, SITGURU_IDENTITY, TRUST_APPLICATIONS, TRUST_FRAMEWORK, type TrustAudience } from "@/lib/corporate/identity";

const tones = [
  "bg-emerald-800 !text-white ring-emerald-200",
  "bg-blue-800 !text-white ring-blue-200",
  "bg-violet-800 !text-white ring-violet-200",
  "bg-orange-800 !text-white ring-orange-200",
  "bg-cyan-800 !text-white ring-cyan-200",
] as const;

export function TrustFramework({ audience, compact = false, anchor = false }: { audience?: TrustAudience; compact?: boolean; anchor?: boolean }) {
  return (
    <section id={anchor ? "trust-framework" : undefined} className="scroll-mt-24 space-y-4 rounded-3xl border border-emerald-200 bg-white p-4 text-slate-950 shadow-sm sm:p-6">
      <header className="rounded-2xl bg-[#0D5C3A] p-5 !text-white" data-brand-green="true">
        <h2 className="text-2xl font-black !text-white sm:text-3xl">The SitGuru TRUST Framework</h2>
        <p className="mt-2 text-base font-bold !text-white">{SITGURU_IDENTITY.tagline}</p>
        <p className="mt-2 text-sm leading-6 !text-white">Trust is the foundation of every connection, business decision and experience we build.</p>
      </header>
      <div className={compact ? "grid gap-3" : "grid gap-3 sm:grid-cols-2 xl:grid-cols-5"}>
        {TRUST_FRAMEWORK.map((principle, index) => (
          <article key={principle.id} className={compact ? "flex items-start gap-3 rounded-2xl border border-slate-200 p-3" : "rounded-2xl border border-slate-200 p-4"}>
            <span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl font-black ring-1 ${tones[index]}`}>{principle.letter}</span>
            <div className={compact ? "min-w-0" : "mt-3"}>
              <h3 className="break-words text-base font-black !text-slate-950">{principle.title}</h3>
              <p className="mt-1 text-sm leading-6 !text-slate-700">{principle.description}</p>
              {audience ? <p className="mt-2 text-sm font-semibold leading-6 !text-slate-800">{TRUST_APPLICATIONS[audience][index]}</p> : null}
              {!compact ? <p className="mt-2 text-sm font-bold leading-6 !text-emerald-900">{principle.question}</p> : null}
            </div>
          </article>
        ))}
      </div>
      <p className="text-sm font-bold leading-6 !text-emerald-950">Our vision defines where we’re going. Our mission defines what we do. TRUST defines how we get there.</p>
    </section>
  );
}

export default function CorporateIdentity({ audience, anchors = false }: { audience?: TrustAudience; anchors?: boolean }) {
  return (
    <div className="space-y-4">
      <section id={anchors ? "our-purpose" : undefined} className="scroll-mt-24 rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-2xl font-black !text-emerald-950 sm:text-3xl">{SITGURU_IDENTITY.brandPromise}</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[["Our vision", SITGURU_IDENTITY.vision], ["Our mission", SITGURU_IDENTITY.mission], ["Our value proposition", SITGURU_IDENTITY.valueProposition]].map(([title, copy]) => (
            <article key={title} className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
              <h3 className="font-black !text-emerald-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 !text-slate-800">{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <TrustFramework audience={audience} anchor={anchors} />
      <section id={anchors ? "our-values" : undefined} className="scroll-mt-24 rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-2xl font-black !text-emerald-950">Our core values</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {CORE_VALUES.map(value => (
            <article key={value.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-black !text-slate-950">{value.title}</h3>
              <p className="mt-2 text-sm leading-6 !text-slate-700">{value.description}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
