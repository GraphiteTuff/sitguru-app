import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Handshake,
  HeartHandshake,
  Medal,
  PawPrint,
  Sparkles,
  Sun,
  Trophy,
  UsersRound,
} from "lucide-react";
import { InternshipApplication } from "@/components/careers/InternshipApplication";
import { CareersJobBoard } from "@/components/careers/CareersJobBoard";
import { listPublishedCareerJobs } from "@/lib/careers/jobs";
import { VETERANS_MILITARY_FAMILIES_PROGRAM } from "@/lib/programs/veterans-military-families";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Careers, Internships & Opportunities | SitGuru",
  description:
    "Search SitGuru careers and internships for academic credit, or grow as a Guru through Student Hire, Community Hire, and Veterans & Military Families pathways.",
  openGraph: {
    title: "Careers, Internships & Opportunities | SitGuru",
    description:
      "Open company roles, SitGuru Internship Program postings, marketplace Guru paths, and guided hire programs.",
  },
};

type OpportunityCard = {
  title: string;
  eyebrow: string;
  description: string;
  icon: ReactNode;
  href: string;
  cta: string;
  highlights: string[];
  tone?: "emerald" | "sky" | "violet" | "amber";
};

const guruOpportunities: OpportunityCard[] = [
  {
    title: "Become a SitGuru Guru",
    eyebrow: "Primary path · Marketplace",
    description:
      "Join SitGuru as a Guru, an independent pet care provider who connects with Pet Parents looking for trusted local care.",
    icon: <PawPrint size={28} />,
    href: "/become-a-guru",
    cta: "Become a Guru",
    tone: "emerald",
    highlights: [
      "Connect with Pet Parents nearby",
      "Build a trusted local profile",
      "Offer services you already provide",
      "Grow through reliable care",
    ],
  },
  {
    title: "Student Hire Program",
    tone: "sky",
    eyebrow: "Guided pathway · Students",
    description:
      "For current students, recent graduates, and summer workers who want flexible pet care opportunities and a supported path toward Guru status. This is not a traditional campus job board listing.",
    icon: <GraduationCap size={28} />,
    href: "/programs/apply?program=student-hire",
    cta: "Apply Today",
    highlights: [
      "Current students welcome",
      "Recent grads welcome",
      "Summer-friendly flexibility",
      "Supportive Guru pathway",
    ],
  },
  {
    title: "Community Hire Program",
    tone: "violet",
    eyebrow: "Guided pathway · Community",
    description:
      "For qualified people connected through city, state, federal, nonprofit, and community workforce programs who are ready to learn and grow into SitGuru Gurus.",
    icon: <Building2 size={28} />,
    href: "/programs/apply?program=community-hire",
    cta: "Apply Today",
    highlights: [
      "Workforce program pathways",
      "Community partner referrals",
      "Training and guidance",
      "Grow into Guru status",
    ],
  },
  {
    title: VETERANS_MILITARY_FAMILIES_PROGRAM.displayName,
    tone: "amber",
    eyebrow: VETERANS_MILITARY_FAMILIES_PROGRAM.eyebrow,
    description:
      "For veterans, eligible service members, National Guard, reservists, military spouses, and qualified dependents over 18 who want to grow into trusted SitGuru Gurus.",
    icon: <Medal size={28} />,
    href: VETERANS_MILITARY_FAMILIES_PROGRAM.applyHref,
    cta: "Apply Today",
    highlights: [
      "Veterans and military families welcome",
      "Training and support",
      "Trust and safety check required",
      "Pathway to Guru status",
    ],
  },
];

const opportunityTypes = [
  {
    title: "Marketplace Guru",
    description:
      "Independent pet care providers who build a profile, complete trust steps, and connect with Pet Parents on SitGuru.",
  },
  {
    title: "Guided programs",
    description:
      "Student Hire, Community Hire, and Veterans & Military Families provide structured pathways toward Guru status.",
  },
  {
    title: "Company careers & internships",
    description:
      "SitGuru posts company careers and the Internship Program here. Credit, hours, and pay are listed on each opening.",
  },
];

const quickStats = [
  "Open careers",
  "Internships",
  "Guru opportunities",
  "Student Hire",
  "Community Hire",
  VETERANS_MILITARY_FAMILIES_PROGRAM.shortName,
];

const providerServices = [
  "Pet sitting",
  "Dog walking",
  "Boarding",
  "Drop-ins",
  "Day care",
  "Training support",
  "Grooming support",
  "Custom pet care",
];

const futureCompanyAreas = [
  "Customer support",
  "Guru operations",
  "Partnerships",
  "Trust and safety",
  "Marketing",
  "Technology",
];

const partnerFits = [
  "Student career centers",
  "Community workforce programs",
  "Military transition programs",
  "Nonprofit job programs",
  "Local community partners",
];

const applicationSupport = [
  "Program source tracking",
  "Applicant review",
  "Onboarding progress",
  "Guru pathway support",
];

const opportunityTones = {
  emerald: { surface: "border-emerald-200 bg-emerald-50", icon: "bg-emerald-700", text: "text-emerald-900", button: "bg-emerald-800 hover:bg-emerald-900" },
  sky: { surface: "border-sky-200 bg-sky-50", icon: "bg-sky-700", text: "text-sky-900", button: "bg-sky-800 hover:bg-sky-900" },
  violet: { surface: "border-violet-200 bg-violet-50", icon: "bg-violet-700", text: "text-violet-900", button: "bg-violet-800 hover:bg-violet-900" },
  amber: { surface: "border-amber-200 bg-amber-50", icon: "bg-amber-700", text: "text-amber-950", button: "bg-amber-800 hover:bg-amber-900" },
};

function OpportunityCard({ opportunity }: { opportunity: OpportunityCard }) {
  const tone = opportunityTones[opportunity.tone ?? "emerald"];
  return (
    <article
      className={`flex flex-col rounded-2xl border p-5 shadow-sm transition hover:shadow-md sm:p-6 ${tone.surface}`}
    >
      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl !text-white ${tone.icon}`}>
        {opportunity.icon}
      </div>

      <p className={`mt-5 text-xs font-black uppercase tracking-[0.12em] ${tone.text}`}>
        {opportunity.eyebrow}
      </p>

      <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
        {opportunity.title}
      </h2>

      <p className="mt-3 text-sm font-semibold leading-6 text-slate-600">
        {opportunity.description}
      </p>

      <div className="mt-5 flex-1 space-y-2">
        {opportunity.highlights.map((highlight) => (
          <div
            key={highlight}
            className="flex items-start gap-2 text-sm font-bold leading-6 text-slate-600"
          >
            <CheckCircle2 className="mt-1 shrink-0 text-green-700" size={15} />
            <span>{highlight}</span>
          </div>
        ))}
      </div>

      <Link
        href={opportunity.href}
        className={`mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-center text-sm font-black !text-white transition ${tone.button}`}
      >
        {opportunity.cta}
        <ArrowRight size={17} />
      </Link>
    </article>
  );
}

function StepCard({
  numberLabel,
  icon,
  title,
  description,
}: {
  numberLabel: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-[26px] border border-[#e3ece5] bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-green-800">
          {icon}
        </div>

        <span className="rounded-full bg-[#f7faf4] px-3 py-1 text-xs font-black text-green-900">
          {numberLabel}
        </span>
      </div>

      <h3 className="text-lg font-black text-slate-950">{title}</h3>

      <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
        {description}
      </p>
    </div>
  );
}

function InfoList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl border border-[#edf3ee] bg-[#fbfcf9] p-4">
      <p className="mb-3 text-xs font-black uppercase tracking-[0.12em] text-green-800">
        {title}
      </p>

      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item}
            className="flex items-start gap-2 text-sm font-bold leading-6 text-slate-600"
          >
            <CheckCircle2 className="mt-1 shrink-0 text-green-700" size={15} />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function CareersPage() {
  const openJobs = await listPublishedCareerJobs();

  return (
    <main className="min-h-screen bg-[#f6f8fc] pb-[calc(8.5rem+env(safe-area-inset-bottom))] text-slate-950 sm:pb-0">
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-emerald-200 bg-white/95 px-4 py-3 shadow-[0_-12px_35px_rgba(15,23,42,0.12)] backdrop-blur sm:hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="#open-roles"
            className="flex min-h-12 items-center justify-center rounded-full border border-emerald-200 bg-white px-3 text-sm font-black text-green-900"
          >
            Explore openings
          </Link>
          <Link
            href="/become-a-guru"
            className="flex min-h-12 items-center justify-center gap-1 rounded-full bg-green-800 px-3 text-sm font-black text-white"
          >
            Become a Guru
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <section
        className="relative overflow-hidden bg-gradient-to-br from-[#14263e] via-[#17345d] to-[#563a83] px-4 py-12 text-white sm:px-6 sm:py-16 lg:px-8 lg:py-20"
        >
        <div className="absolute inset-0 opacity-20">
          <div className="absolute left-[-80px] top-[-80px] h-72 w-72 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-[-120px] right-[-120px] h-96 w-96 rounded-full bg-violet-300 blur-3xl" />
        </div>

        <div className="relative mx-auto grid max-w-[1400px] gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] !text-white">
              <BriefcaseBusiness size={15} />
              Careers &amp; Internships
            </div>

            <h1 className="max-w-5xl text-4xl font-black leading-[1.05] tracking-tight !text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
              Build your future with SitGuru.
            </h1>

            <p className="mt-5 max-w-3xl text-base font-semibold leading-8 !text-white/90 sm:text-lg">
              Open company roles and the SitGuru Internship Program are posted
              here. Most marketplace opportunities still start with becoming a
              Guru through Student Hire, Community Hire, and{" "}
              {VETERANS_MILITARY_FAMILIES_PROGRAM.shortName}.
            </p>

            <p className="mt-4 max-w-3xl text-base font-medium leading-8 tracking-normal !text-white/80">
              Spring 2027 internships are unpaid, for academic credit only, and fully
              remote. Learn with a real startup team through supervised projects,
              mentoring, and school-approved learning objectives.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="#open-roles"
                className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-white px-7 py-4 text-base font-black text-green-950 shadow-xl shadow-black/20 transition hover:bg-green-50 sm:w-auto"
              >
                Search open roles
                <ArrowRight size={18} />
              </Link>

              <Link
                href="/become-a-guru"
                className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-7 py-4 text-base font-black !text-white transition hover:bg-white/15 sm:w-auto"
              >
                Become a Guru
                <PawPrint size={18} />
              </Link>

              <Link
                href="/programs/apply"
                className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-7 py-4 text-base font-black !text-white transition hover:bg-white/15 sm:w-auto"
              >
                Apply to a Program
                <Sparkles size={18} />
              </Link>

              <Link
                href="/programs"
                className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-7 py-4 text-base font-black !text-white transition hover:bg-white/15 sm:w-auto"
              >
                View Programs
                <UsersRound size={18} />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-2">
              {quickStats.map((label) => (
                <span
                  key={label}
                  className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-black text-green-950"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-[34px] border border-white/15 bg-white/10 p-4 shadow-2xl shadow-black/20 backdrop-blur sm:p-5">
            <div className="rounded-[28px] bg-white p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-800 text-white">
                  <Trophy size={24} />
                </div>

                <div>
                  <div
                    className="text-xs font-black uppercase tracking-[0.14em]"
                    style={{ color: "#0D5C3A" }}
                  >
                    Opportunity Path
                  </div>
                  <div
                    className="text-2xl font-black"
                    style={{ color: "#052e16" }}
                  >
                    Start. Serve. Grow.
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  "Search company careers and internships by track",
                  "Or start as a Guru / apply to a hire program",
                  "Spring 2027: unpaid, for academic credit only",
                  "Gain real-world experience and portfolio-ready work",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-3 rounded-2xl border border-[#edf3ee] bg-[#fbfcf9] p-4 text-sm font-bold"
                    style={{ color: "#475569" }}
                  >
                    <CheckCircle2
                      className="mt-0.5 shrink-0"
                      size={17}
                      style={{ color: "#0D5C3A" }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <Link
                href="/programs/apply"
                className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-green-800 px-5 py-4 text-base font-black text-white shadow-lg shadow-emerald-900/15 transition hover:bg-green-900"
              >
                Apply to a Program
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-[32px] border border-green-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="mb-5 max-w-3xl">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-green-700">
              Three ways to grow
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-green-950 sm:text-4xl">
              Careers here means open jobs, internships, Guru paths, and programs.
            </h2>
            <p className="mt-3 text-base font-semibold leading-7 text-slate-600">
              Search live SitGuru postings first. Guru work and guided hire
              programs remain the main marketplace paths. Company roles and
              internships are listed when HR publishes them.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {opportunityTypes.map((item, index) => (
              <div
                key={item.title}
                className={`rounded-2xl border p-5 ${["border-emerald-200 bg-emerald-50", "border-sky-200 bg-sky-50", "border-violet-200 bg-violet-50"][index]}`}
              >
                <h3 className="text-lg font-black text-slate-950">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          id="open-roles"
          className="scroll-mt-28 rounded-[28px] border border-indigo-100 bg-white p-4 shadow-sm sm:p-6 lg:p-8"
        >
          <div className="mb-5 max-w-3xl">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-green-700">
              Career search
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-green-950 sm:text-4xl">
              Open SitGuru careers and internships
            </h2>
            <p className="mt-3 text-base font-semibold leading-7 text-slate-600">
              Filter by careers or internships. These listings are managed by
              SitGuru HR and go live as soon as they are published.
            </p>
          </div>
          <div id="career-listings" className="scroll-mt-28">
            <CareersJobBoard jobs={openJobs} />
          </div>

          <section id="internship-sessions" aria-labelledby="internship-sessions-heading" className="mt-8 scroll-mt-28 border-t border-slate-200 pt-6">
            <h3 id="internship-sessions-heading" className="text-xl font-black text-slate-950 sm:text-2xl">2027 internship semesters</h3>
            <p className="mt-2 text-sm leading-6 text-slate-700">Choose your preferred semester when completing the internship application.</p>
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              <article className="flex flex-col rounded-2xl border border-violet-200 bg-violet-50 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-700 text-white"><GraduationCap size={21} aria-hidden="true" /></span>
                  <div>
                    <p className="font-black text-violet-950">Spring 2027</p>
                    <p className="text-xs font-semibold text-violet-900">Current semester listings</p>
                  </div>
                </div>
                <p className="mt-3 text-sm font-semibold text-violet-900">Unpaid, for academic credit only, and remote</p>
                <p className="mt-1 flex-1 text-sm leading-6 text-slate-700">Supervised startup experience. Academic credit must be approved by your school.</p>
                <Link href="#internship-application" className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-center text-sm font-extrabold !text-white hover:bg-violet-800">Apply for Spring <ArrowRight size={16} aria-hidden="true" /></Link>
              </article>
              {[
                { semester: "Summer 2027", description: "Explore campus growth, social media campaigns, community outreach, local events and business partnerships through supervised projects.", icon: <Sun size={21} aria-hidden="true" />, surface: "border-amber-200 bg-amber-50", ink: "text-amber-950", button: "bg-amber-800 hover:bg-amber-900" },
                { semester: "Fall 2027", description: "Develop campus partnerships, community and business growth strategies, marketing analytics and a capstone or applied learning project.", icon: <CalendarDays size={21} aria-hidden="true" />, surface: "border-sky-200 bg-sky-50", ink: "text-sky-950", button: "bg-sky-800 hover:bg-sky-900" },
              ].map((session) => (
                <article key={session.semester} className={`flex flex-col rounded-2xl border p-4 sm:p-5 ${session.surface}`}>
                  <div className="flex items-center gap-3">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl !text-white ${session.button}`}>{session.icon}</span>
                    <div>
                      <p className={`font-black ${session.ink}`}>{session.semester}</p>
                      <p className={`text-xs font-semibold ${session.ink}`}>Future cohort</p>
                    </div>
                  </div>
                  <p className="mt-3 flex-1 text-sm leading-6 text-slate-700">{session.description}</p>
                  <Link href="#internship-application" aria-label={`Open the internship application for ${session.semester}`} className={`mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-sm font-extrabold !text-white ${session.button}`}>Choose semester &amp; apply <ArrowRight size={16} aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">Summer and Fall applications are considered for planned cohorts. Dates, placement availability and terms will be confirmed before an offer. School approval is required for academic credit.</p>
          </section>
        </section>

        <section id="internship-program" className="scroll-mt-28 rounded-[28px] border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-5 shadow-sm sm:p-6 lg:p-8">
          <p className="text-xs font-black uppercase tracking-[0.12em] text-violet-800">2027 Internship Program</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Real world experience. Academic credit. A stronger portfolio.</h2>
          <p className="mt-3 max-w-4xl text-base font-medium leading-7 text-slate-700">
            Our Spring 2027 internships are unpaid and offered exclusively for academic credit, subject to your school&apos;s approval. Join a remote, supervised learning experience with guidance from SitGuru&apos;s team, flexible scheduling around classes, and meaningful projects that connect classroom knowledge to real-world practice.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { title: "Hands-on learning", detail: "Practice market research, social media strategy, and community engagement through guided projects.", icon: <BriefcaseBusiness size={22} />, color: "border-sky-200 bg-sky-50 text-sky-900", iconColor: "bg-sky-700 text-white" },
              { title: "Mentoring & feedback", detail: "Receive guidance, regular feedback, and support as you develop professional skills.", icon: <UsersRound size={22} />, color: "border-violet-200 bg-violet-50 text-violet-900", iconColor: "bg-violet-700 text-white" },
              { title: "Academic alignment", detail: "Coordinate learning objectives, required hours, and evaluations with your college or university.", icon: <GraduationCap size={22} />, color: "border-amber-200 bg-amber-50 text-amber-950", iconColor: "bg-amber-700 text-white" },
              { title: "Portfolio experience", detail: "Develop approved, portfolio-ready case studies and present evidence-based findings.", icon: <Trophy size={22} />, color: "border-emerald-200 bg-emerald-50 text-emerald-900", iconColor: "bg-emerald-700 text-white" },
            ].map((benefit) => (
              <article key={benefit.title} className={`rounded-2xl border p-4 ${benefit.color}`}>
                <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${benefit.iconColor}`}>{benefit.icon}</div>
                <h3 className="text-base font-extrabold">{benefit.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">{benefit.detail}</p>
              </article>
            ))}
          </div>
          <section aria-labelledby="campus-growth-heading" className="mt-6 rounded-2xl border border-violet-200 bg-white p-4 sm:p-6">
            <h3 id="campus-growth-heading" className="text-2xl font-black text-violet-950">Campus growth is at the heart of Summer and Fall 2027</h3>
            <p className="mt-2 text-sm leading-6 text-slate-700">Learn how to build awareness around your college, connect with student organizations and help research local opportunities. Projects are supervised and aligned with academic learning objectives.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { title: "Campus Growth", detail: "Campus awareness plans, student organization partnerships, campus events and engagement with students interested in pet care.", color: "border-violet-200 bg-violet-50 text-violet-950" },
                { title: "Social Media & Digital Marketing", detail: "Content planning, approved campaigns, audience research and campaign analytics.", color: "border-sky-200 bg-sky-50 text-sky-950" },
                { title: "Community Growth", detail: "Community events, pet care awareness and local outreach. Optional in-person promotion may be arranged with supervision and school approval.", color: "border-emerald-200 bg-emerald-50 text-emerald-950" },
                { title: "Business Development", detail: "Research local pet businesses, partnership opportunities, market feasibility and expansion strategies.", color: "border-amber-200 bg-amber-50 text-amber-950" },
              ].map((area) => (
                <article key={area.title} className={`rounded-2xl border p-4 ${area.color}`}>
                  <h4 className="font-extrabold">{area.title}</h4>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{area.detail}</p>
                </article>
              ))}
            </div>
          </section>
          <section aria-labelledby="capstone-heading" className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <GraduationCap className="mt-1 shrink-0 text-amber-800" size={28} aria-hidden="true" />
              <div>
                <h3 id="capstone-heading" className="text-2xl font-black text-amber-950">Senior capstone & experiential learning opportunities</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">Summer and Fall students may align projects with a senior capstone, academic internship, practicum or applied learning course. Eligibility, credit and assessment are determined by each college or university.</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-white p-4">
                <h4 className="font-extrabold text-amber-950">Relevant academic areas</h4>
                <p className="mt-2 text-sm leading-6 text-slate-700">Marketing, digital marketing, business administration, entrepreneurship, communications, advertising, public relations, business analytics, management, hospitality and event management, graphic design and economics.</p>
              </div>
              <div className="rounded-xl bg-white p-4">
                <h4 className="font-extrabold text-amber-950">Potential academic deliverables</h4>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
                  <li>Campus and community growth playbook</li>
                  <li>Integrated marketing campaign and analytics report</li>
                  <li>Market feasibility or partnership analysis</li>
                  <li>Consumer research or event marketing plan</li>
                  <li>Portfolio, final presentation and recommendations</li>
                </ul>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-700">Students can gain practical experience with Microsoft Teams, SharePoint, CRM and analytics tools. Faculty and academic advisors can coordinate learning objectives, evaluations and required deliverables with SitGuru.</p>
          </section>
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h3 className="font-extrabold text-slate-950">For students, faculty & career centers</h3>
            <p className="mt-2 text-sm leading-6 text-slate-700">SitGuru supports school-approved placements with learning goals, hour verification, supervision, and midpoint and final evaluations. Interns learn alongside experienced team members and do not replace paid employees.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Link href="#internship-application" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-extrabold !text-white hover:bg-violet-800">Internship application <ArrowRight size={16} /></Link>
              <Link href="/help/careers/internship-program" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-violet-200 bg-white px-5 text-sm font-extrabold text-violet-900 hover:bg-violet-50">Program information</Link>
            </div>
          </div>
        </section>

        <InternshipApplication />

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StepCard
            numberLabel="01"
            icon={<PawPrint size={22} />}
            title="Become a Guru"
            description="Create a Guru profile and connect with Pet Parents looking for trusted local pet care."
          />
          <StepCard
            numberLabel="02"
            icon={<GraduationCap size={22} />}
            title="Student Hire"
            description="A pathway for students, recent grads, and summer workers interested in flexible pet care opportunities."
          />
          <StepCard
            numberLabel="03"
            icon={<HeartHandshake size={22} />}
            title="Community Hire"
            description="A pathway for qualified applicants connected through workforce, nonprofit, and community programs."
          />
          <StepCard
            numberLabel="04"
            icon={<Medal size={22} />}
            title={VETERANS_MILITARY_FAMILIES_PROGRAM.shortName}
            description="A pathway for veterans, military families, and eligible military-connected applicants."
          />
        </section>

        <section className="rounded-[32px] border border-green-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-green-700">
                Careers at SitGuru
              </p>

              <h2 className="mt-2 text-3xl font-black tracking-tight text-green-950 sm:text-4xl">
                Most opportunities today start with becoming a Guru.
              </h2>

              <p className="mt-3 text-base font-semibold leading-7 text-slate-600">
                SitGuru’s first growth focus is building a strong marketplace of
                trusted Gurus who help Pet Parents find reliable care. As
                SitGuru grows, future company roles may include operations,
                support, partnerships, marketing, technology, trust and safety,
                and customer experience, listed separately when available.
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/become-a-guru"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-green-800 px-5 py-3 text-sm font-black text-white transition hover:bg-green-900"
                >
                  Become a Guru
                  <ArrowRight size={17} />
                </Link>

                <Link
                  href="/programs"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-green-200 bg-white px-5 py-3 text-sm font-black text-green-900 transition hover:bg-green-50"
                >
                  Learn About Programs
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <InfoList title="Guru services" items={providerServices} />
              <InfoList
                title="Future company areas"
                items={futureCompanyAreas}
              />
            </div>
          </div>
        </section>

        <section>
          <div className="mb-5">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-green-700">
              Open Pathways
            </p>

            <h2 className="mt-2 text-3xl font-black tracking-tight text-green-950 sm:text-4xl">
              Choose how you want to start with SitGuru.
            </h2>

            <p className="mt-3 max-w-4xl text-base font-semibold leading-7 text-slate-600">
              Whether you already provide pet care or you want a guided program
              pathway, SitGuru helps qualified people take the next step toward
              connecting with Pet Parents.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-4">
            {guruOpportunities.map((opportunity) => (
              <OpportunityCard
                key={opportunity.title}
                opportunity={opportunity}
              />
            ))}
          </div>
        </section>

        <section className="rounded-[32px] border border-[#e3ece5] bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-green-700">
                Program Partners
              </p>

              <h2 className="mt-2 text-3xl font-black tracking-tight text-green-950 sm:text-4xl">
                Help people discover SitGuru opportunities.
              </h2>

              <p className="mt-3 text-sm font-semibold leading-6 text-slate-600 sm:text-base sm:leading-7">
                Student career centers, community workforce programs, military
                support organizations, nonprofits, and local partners can refer
                qualified people who may be a strong fit for trusted pet care and
                Guru growth.
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/partners"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-green-800 px-5 py-3 text-sm font-black text-white transition hover:bg-green-900"
                >
                  Partner with SitGuru
                  <Handshake size={17} />
                </Link>

                <Link
                  href="/programs"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-green-200 bg-white px-5 py-3 text-sm font-black text-green-900 transition hover:bg-green-50"
                >
                  View Programs
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <InfoList title="Partner fits" items={partnerFits} />
              <InfoList
                title="Application support"
                items={applicationSupport}
              />
            </div>
          </div>
        </section>

        <section className="rounded-[32px] border border-green-100 bg-[#233451] p-6 text-white shadow-sm sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] !text-emerald-200">
                Ready to start?
              </p>

              <h2 className="mt-2 text-3xl font-black tracking-tight !text-white sm:text-4xl">
                Search a role, apply as a Guru, or start an internship.
              </h2>

              <p className="mt-3 max-w-4xl text-sm font-semibold leading-6 !text-white/85 sm:text-base sm:leading-7">
                Become a Guru, apply through Student Hire, Community Hire, or{" "}
                {VETERANS_MILITARY_FAMILIES_PROGRAM.shortName}, or help someone
                you know discover a SitGuru opportunity.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/become-a-guru"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-black text-green-950 transition hover:bg-green-50"
              >
                Become a Guru
                <ArrowRight size={17} />
              </Link>

              <Link
                href="/programs/apply"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-black !text-white transition hover:bg-white/15"
              >
                Apply to Program
                <Sparkles size={17} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
