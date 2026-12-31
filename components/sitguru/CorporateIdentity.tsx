import { CORE_VALUES, SITGURU_IDENTITY, TRUST_APPLICATIONS, TRUST_FRAMEWORK, type TrustAudience } from "@/lib/corporate/identity";

// Match the Pack Relationship Center: soft, color-coded surfaces and saturated accents.
const tones = [
  { surface: "border-sky-200 bg-sky-50", badge: "from-blue-800 to-sky-700", heading: "!text-sky-950" },
  { surface: "border-violet-200 bg-violet-50", badge: "from-violet-800 to-purple-700", heading: "!text-violet-950" },
  { surface: "border-teal-200 bg-teal-50", badge: "from-emerald-800 to-teal-700", heading: "!text-teal-950" },
  { surface: "border-amber-200 bg-amber-50", badge: "from-amber-800 to-orange-700", heading: "!text-amber-950" },
  { surface: "border-indigo-200 bg-indigo-50", badge: "from-indigo-800 to-blue-700", heading: "!text-indigo-950" },
  { surface: "border-pink-200 bg-pink-50", badge: "from-pink-800 to-rose-700", heading: "!text-pink-950" },
  { surface: "border-cyan-200 bg-cyan-50", badge: "from-cyan-800 to-sky-700", heading: "!text-cyan-950" },
  { surface: "border-rose-200 bg-rose-50", badge: "from-rose-800 to-pink-700", heading: "!text-rose-950" },
] as const;

const packGradient = "linear-gradient(118deg,#d1fae5 0%,#e0f2fe 48%,#ede9fe 100%)";

export function TrustFramework({ audience, compact = false, anchor = false }: { audience?: TrustAudience; compact?: boolean; anchor?: boolean }) {
  return (
    <section id={anchor ? "trust-framework" : undefined} className="scroll-mt-24 space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-slate-950 shadow-sm sm:p-6">
      <header className="rounded-2xl border border-sky-200 p-5" style={{ background: packGradient }}>
        <h2 className="text-2xl font-black !text-slate-950 sm:text-3xl">The SitGuru TRUST Framework</h2>
        <p className="mt-2 text-base font-bold !text-emerald-900">{SITGURU_IDENTITY.tagline}</p>
        <p className="mt-2 text-sm leading-6 !text-slate-700">Trust is the foundation of every connection, business decision and experience we build.</p>
      </header>
      <div className={compact ? "grid gap-3" : "grid gap-3 sm:grid-cols-2 xl:grid-cols-5"}>
        {TRUST_FRAMEWORK.map((principle, index) => (
          <article key={principle.id} className={`${compact ? "flex items-start gap-3 p-3" : "p-4"} rounded-2xl border ${tones[index].surface}`}>
            <span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl font-black bg-gradient-to-br !text-white shadow-sm ${tones[index].badge}`}>{principle.letter}</span>
            <div className={compact ? "min-w-0" : "mt-3"}>
              <h3 className={`break-words text-base font-black ${tones[index].heading}`}>{principle.title}</h3>
              <p className="mt-1 text-sm leading-6 !text-slate-700">{principle.description}</p>
              {audience ? <p className="mt-2 text-sm font-semibold leading-6 !text-slate-800">{TRUST_APPLICATIONS[audience][index]}</p> : null}
              {!compact ? <p className={`mt-2 text-sm font-bold leading-6 ${tones[index].heading}`}>{principle.question}</p> : null}
            </div>
          </article>
        ))}
      </div>
      <p className="rounded-xl border border-sky-200 px-4 py-3 text-sm font-bold leading-6 !text-slate-950" style={{ background: packGradient }}>Our vision defines where we’re going. Our mission defines what we do. TRUST defines how we get there.</p>
    </section>
  );
}

export default function CorporateIdentity({ audience, anchors = false }: { audience?: TrustAudience; anchors?: boolean }) {
  return (
    <div className="space-y-4">
      <section id={anchors ? "our-purpose" : undefined} className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-2xl font-black !text-slate-950 sm:text-3xl">{SITGURU_IDENTITY.brandPromise}</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[["Our vision", SITGURU_IDENTITY.vision], ["Our mission", SITGURU_IDENTITY.mission], ["Our value proposition", SITGURU_IDENTITY.valueProposition]].map(([title, copy], index) => (
            <article key={title} className={`rounded-2xl border p-4 ${tones[index].surface}`}>
              <h3 className={`font-black ${tones[index].heading}`}>{title}</h3>
              <p className="mt-2 text-sm leading-6 !text-slate-800">{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <TrustFramework audience={audience} anchor={anchors} />
      <section id={anchors ? "our-values" : undefined} className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-2xl font-black !text-slate-950">Our core values</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {CORE_VALUES.map((value, index) => (
            <article key={value.title} className={`rounded-2xl border p-4 ${tones[index].surface}`}>
              <h3 className={`font-black ${tones[index].heading}`}>{value.title}</h3>
              <p className="mt-2 text-sm leading-6 !text-slate-700">{value.description}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
