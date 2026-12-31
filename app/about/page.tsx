import CorporateIdentity from "@/components/sitguru/CorporateIdentity";
import { aboutMetadata, aboutSchema } from "@/lib/corporate/about-seo";
import JsonLd from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import SitGuruTeam from "@/components/about/SitGuruTeam";
import SitGuruJourney from "@/components/about/SitGuruJourney";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Gift,
  GraduationCap,
  Handshake,
  Heart,
  HeartHandshake,
  HelpCircle,
  MapPin,
  PawPrint,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";

export const metadata: Metadata = aboutMetadata();

const packGradient = "linear-gradient(118deg,#d1fae5 0%,#e0f2fe 48%,#ede9fe 100%)";
const packDeepGradient = "linear-gradient(118deg,#0D5C3A 0%,#075985 52%,#4338ca 100%)";
const packTones = [
  { surface: "border-sky-200 bg-sky-50", accent: "bg-sky-800", ink: "!text-sky-950", check: "!text-sky-800", hover: "hover:bg-sky-900" },
  { surface: "border-emerald-200 bg-emerald-50", accent: "bg-emerald-800", ink: "!text-emerald-950", check: "!text-emerald-800", hover: "hover:bg-emerald-900" },
  { surface: "border-amber-200 bg-amber-50", accent: "bg-amber-800", ink: "!text-amber-950", check: "!text-amber-800", hover: "hover:bg-amber-900" },
  { surface: "border-violet-200 bg-violet-50", accent: "bg-violet-800", ink: "!text-violet-950", check: "!text-violet-800", hover: "hover:bg-violet-900" },
  { surface: "border-rose-200 bg-rose-50", accent: "bg-rose-800", ink: "!text-rose-950", check: "!text-rose-800", hover: "hover:bg-rose-900" },
] as const;

const audiences = [
  {
    title: "Pet Parents",
    description:
      "Find independent pet sitters, dog walkers and other local pet care professionals for your pet's individual needs.",
    href: "/signup",
    cta: "Join Free",
    icon: <Heart size={22} />,
    points: [
      "Compare local providers, services and rates",
      "Discuss routines and care preferences",
      "Stay connected during eligible bookings",
      "Build a relationship with your preferred Guru",
    ],
  },
  {
    title: "Gurus",
    description:
      "A Guru is an independent pet care provider. Start a business or give your existing pet sitting, dog walking or other pet care business another way to reach local clients.",
    href: "/become-a-guru",
    cta: "Become a Guru",
    icon: <PawPrint size={22} />,
    points: [
      "Apply for a professional profile at no cost",
      "Choose your rates, services and availability",
      "Reach Pet Parents through local discovery",
      "Access business tools and growth support",
    ],
  },
  {
    title: "Ambassadors",
    description:
      "Build relationships in your neighborhood, campus or professional network by introducing people to SitGuru.",
    href: "/programs/ambassadors",
    cta: "Explore Ambassadors",
    icon: <HeartHandshake size={22} />,
    points: [
      "Support local pet care businesses",
      "Connect through community outreach and events",
      "Explore eligible referral opportunities",
    ],
  },
  {
    title: "Partners & Programs",
    description:
      "Rescues, schools, pet industry businesses, professional networks and community organizations can collaborate with SitGuru.",
    href: "/partners",
    cta: "Partner with Us",
    icon: <Handshake size={22} />,
    points: [
      "Build relevant local and national connections",
      "Explore collaborative outreach and education",
      "Support independent pet care entrepreneurs",
    ],
  },
];

const trustPoints = [
  {
    title: "Discover and compare local care",
    description: "Review Guru profiles, experience, services, rates and availability. Discuss suitability before choosing a provider.",
    href: "/search",
    cta: "Find local pet care",
  },
  {
    title: "Communicate directly",
    description: "Use SitGuru Messenger to discuss expectations, pet routines and care details. Clear communication helps both sides decide if the fit is right.",
    href: "/help",
    cta: "Explore the Help Center",
  },
  {
    title: "Stay connected with PawReport Live",
    description: "See care photos, visit notes and available walk updates shared by your Guru. Know more about the care your pet receives, even when you're away.",
    href: "/pawreport-live",
    cta: "Learn about PawReport Live",
  },
];

const growthPaths = [
  {
    title: "Guru Success Center",
    description: "Explore tools and optional learning to support an independent pet care business.",
    href: "/guru/success-center",
    cta: "Explore Guru resources",
    icon: <PawPrint size={20} />,
  },
  {
    title: "Student & community programs",
    description: "Explore opportunities in independent pet care and outreach for students, community members and military families.",
    href: "/programs",
    cta: "View programs",
    icon: <UsersRound size={20} />,
  },
  {
    title: "Internship program",
    description: "Learn about supervised opportunities in marketing, research and community growth, subject to program availability and school requirements.",
    href: "/help/careers/internship-program",
    cta: "Explore internships",
    icon: <GraduationCap size={20} />,
  },
  {
    title: "PetPerks",
    description: "Share SitGuru with people in your community and explore eligible referral rewards.",
    href: "/petperks",
    cta: "See referral opportunities",
    icon: <Gift size={20} />,
  },
];

const pets = [
  {
    name: "Scout",
    type: "German Shorthaired Pointer",
    image: "/about/scout.jpeg",
    alt: "Scout the German Shorthaired Pointer",
  },
  {
    name: "Rogue",
    type: "German Shorthaired Pointer · SitGuru mascot energy",
    image: "/about/rogue.jpeg",
    alt: "Rogue the German Shorthaired Pointer, SitGuru mascot",
  },
  {
    name: "Delilah",
    type: "American Cocker Spaniel",
    image: "/about/delilah.jpeg",
    alt: "Delilah the American Cocker Spaniel",
  },
  {
    name: "Taco",
    type: "Cat",
    image: "/about/Taco.jpeg",
    alt: "Taco the cat",
  },
  {
    name: "Belle",
    type: "Cat",
    image: "/about/belle.jpeg",
    alt: "Belle the cat",
  },
];

const faqs = [
  {
    q: "Is SitGuru free to join?",
    a: "Yes. Pet Parents can create a free account, and independent providers can apply for a Guru profile for free. Gurus set their own service rates; review the booking details and applicable charges before confirming paid services.",
  },
  {
    q: "Can I use SitGuru if I already own a pet care business?",
    a: "Yes. SitGuru is designed to complement your existing business and website. You retain your brand, choose your services and availability, and use SitGuru as another way to connect with potential local clients.",
  },
  {
    q: "Does SitGuru guarantee bookings or employment?",
    a: "No. SitGuru is a marketplace for independent pet care providers, not a guarantee of employment, bookings or earnings. Discovery depends on local demand, profile suitability and availability.",
  },
  {
    q: "Where is SitGuru based, and can I find care near me?",
    a: "SitGuru is based in Quakertown, Bucks County, Pennsylvania, and is building local pet care communities across the United States. Search your location to see available services and independent providers.",
  },
  {
    q: "What is the difference between PetPerks and PawPerks?",
    a: "PetPerks is SitGuru's public referral rewards program. PawPerks is where Pet Parents track eligible rewards after signing in.",
  },
];

const aboutLinks = [
  ["Our story", "#our-story"],
  ["Our purpose", "#our-purpose"],
  ["TRUST Framework", "#trust-framework"],
  ["Who we serve", "#who-we-serve"],
  ["Trust in action", "#trust-in-action"],
  ["Growth opportunities", "#grow-with-sitguru"],
  ["Our journey", "#our-growth-journey"],
  ["Meet the team", "#meet-the-team"],
  ["FAQs", "#about-faq"],
] as const;

function SectionLabel({
  children,
  icon,
}: {
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center gap-2">
      {icon ? (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
          {icon}
        </span>
      ) : null}
      <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-800">
        {children}
      </p>
    </div>
  );
}

export default function AboutPage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-50 pb-[calc(6rem+env(safe-area-inset-bottom))] text-slate-950 sm:pb-0">
      <JsonLd data={aboutSchema()} />
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-emerald-200 bg-white/95 px-4 py-3 shadow-[0_-12px_35px_rgba(15,23,42,0.12)] backdrop-blur sm:hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-lg gap-2">
          <Link
            href="/signup"
            className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#0D5C3A] px-4 py-3 text-base font-black text-white shadow-lg shadow-emerald-900/20 transition hover:bg-[#09462C]"
          >
            Join Free
          </Link>
          <Link
            href="/become-a-guru"
            className="flex min-h-12 flex-1 items-center justify-center gap-1 rounded-full border border-emerald-200 bg-white px-4 py-3 text-base font-black text-emerald-900 transition hover:bg-emerald-50"
          >
            Become a Guru
          </Link>
        </div>
      </div>

      <section className="relative overflow-hidden" style={{ background: packDeepGradient }}>
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
          <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
          <PawPrint className="absolute right-[8%] top-16 h-16 w-16 rotate-12 text-white/10" />
          <Heart className="absolute bottom-20 left-[6%] h-10 w-10 text-white/10" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:px-8 lg:py-20">
          <div
            data-brand-green
            className="public-dark-section"
          >
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-black uppercase tracking-[0.16em] !text-white backdrop-blur">
              <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-white/50">
                <Image
                  src="/images/sitguru-logo-mark.png"
                  alt=""
                  fill
                  className="object-cover object-center"
                  sizes="28px"
                />
              </span>
              Trusted pet care made simple
            </div>

            <h1 className="mt-6 max-w-4xl text-4xl font-black leading-[1.02] tracking-[-0.045em] !text-white sm:text-5xl lg:text-6xl">
              Local pet care. One marketplace. Real community.
            </h1>

            <p className="mt-5 max-w-2xl text-base font-semibold leading-7 !text-emerald-50 sm:text-lg">
              SitGuru is a pet care marketplace that connects Pet Parents with independent pet sitters, dog walkers, boarding providers and other local pet care professionals. It is free to join, whether you are looking for care or growing your own pet care business.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/signup"
                className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-base font-black text-emerald-950 shadow-xl shadow-black/15 transition hover:bg-emerald-50 sm:w-auto"
              >
                Join SitGuru Free
                <ArrowRight size={18} />
              </Link>
              <Link
                href="/become-a-guru"
                className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-4 text-base font-black !text-white backdrop-blur transition hover:bg-white/15 sm:w-auto"
              >
                Become a Guru
                <PawPrint size={18} />
              </Link>
            </div>
          </div>

          <div className="rounded-[32px] border border-white/20 bg-white/10 p-4 shadow-2xl shadow-black/20 backdrop-blur sm:p-5">
            <div className="overflow-hidden rounded-[26px] bg-white">
              <div className="relative aspect-[5/4] w-full">
                <Image
                  src="/about/rogue.jpeg"
                  alt="Rogue, SitGuru’s energetic German Shorthaired Pointer mascot"
                  fill
                  priority
                  className="object-cover object-[center_30%]"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
              </div>
              <div className="bg-white p-5 sm:p-6">
                <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
                  Meet Rogue
                </p>
                <h2 className="mt-1 text-2xl font-black text-emerald-950">
                  Meet the inspiration behind SitGuru.
                </h2>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                  Rogue, our German Shorthaired Pointer, reminds us why a pet&apos;s personality, routine and wellbeing matter. SitGuru was built by Pet Parents who understand that responsibility.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["Pet Parents", "Gurus", "Ambassadors", "Partners"].map(
                    (label, index) => (
                      <span
                        key={label}
                        className={`rounded-full border px-3 py-1 text-xs font-black ${packTones[index].surface} ${packTones[index].ink}`}
                      >
                        {label}
                      </span>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <nav aria-label="Explore About SitGuru" className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
          {aboutLinks.map(([label, href]) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-full border border-sky-200 bg-sky-50 px-3 text-sm font-bold !text-sky-950 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2">
              {label}
            </Link>
          ))}
        </nav>
        <section id="our-story" className="scroll-mt-28 rounded-[32px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
            <div>
              <SectionLabel icon={<MapPin size={16} />}>Our story</SectionLabel>
              <h2 className="mt-2 text-3xl font-black tracking-tight !text-slate-950 sm:text-4xl">
                Why we built SitGuru
              </h2>
              <p className="mt-4 text-base font-semibold leading-7 text-slate-600">
                Founded by Jason and Danette Graff in Quakertown, Pennsylvania, SitGuru grew out of a simple belief: finding care for a beloved pet should be personal, local and straightforward.
              </p>
              <p className="mt-4 text-base font-semibold leading-7 text-slate-600">
                Pet care is often fragmented across social posts, referrals and individual websites. We bring discovery, communication, business tools and community together so families can compare care options and independent entrepreneurs can be discovered without losing their identity.
              </p>
            </div>

            <div className="rounded-[28px] border border-sky-200 p-5 sm:p-6" style={{ background: packGradient }}>
              <SectionLabel icon={<Heart size={16} />}>Our approach</SectionLabel>
              <h3 className="mt-2 text-2xl font-black !text-slate-950">More than a directory</h3>
              <p className="mt-4 text-base font-semibold leading-7 text-slate-700">Our aim is to bring local pet care together in one place, where technology supports human relationships, independent businesses and responsible care.</p>
              <Link href="#trust-framework" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0D5C3A] px-4 text-sm font-bold !text-white">
                Explore our TRUST Framework <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        <CorporateIdentity anchors />

        <section id="who-we-serve" className="scroll-mt-28">
          <div className="mb-5 max-w-3xl">
            <SectionLabel icon={<UsersRound size={16} />}>
              Who we serve
            </SectionLabel>
            <h2 className="mt-2 text-3xl font-black tracking-tight !text-slate-950 sm:text-4xl">
              Who can benefit from SitGuru?
            </h2>
            <p className="mt-3 text-base font-semibold leading-7 text-slate-600">
              From families finding a dog walker to entrepreneurs building a pet care business, each member has a role in our local community.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {audiences.map((audience, index) => (
              <article
                key={audience.title}
                className={`flex flex-col rounded-[28px] border p-5 shadow-sm sm:p-6 ${packTones[index].surface}`}
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl !text-white ${packTones[index].accent}`}>
                  {audience.icon}
                </div>
                <h3 className={`mt-4 text-xl font-black ${packTones[index].ink}`}>
                  {audience.title}
                </h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                  {audience.description}
                </p>
                <ul className="mt-4 flex-1 space-y-2">
                  {audience.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2 text-sm font-bold leading-6 text-slate-700"
                    >
                      <CheckCircle2
                        className={`mt-0.5 shrink-0 ${packTones[index].check}`}
                        size={15}
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={audience.href}
                  className={`mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black !text-white transition ${packTones[index].accent} ${packTones[index].hover}`}
                >
                  {audience.cta}
                  <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section id="trust-in-action" className="scroll-mt-28 rounded-[32px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="mb-6 max-w-3xl">
            <SectionLabel icon={<ShieldCheck size={16} />}>
              Trust in action
            </SectionLabel>
            <h2 className="mt-2 text-3xl font-black tracking-tight !text-slate-950 sm:text-4xl">
              How SitGuru helps you choose pet care with confidence
            </h2>
            <p className="mt-3 text-base font-semibold leading-7 text-slate-600">
              Our TRUST principles guide the tools we build, from discovery to care updates. Pet Parents and Gurus can make informed decisions together.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {trustPoints.map((item, index) => (
              <div
                key={item.title}
                className={`rounded-[26px] border p-5 ${packTones[index].surface}`}
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl !text-white ${packTones[index].accent}`}>
                  <BadgeCheck size={20} />
                </div>
                <h3 className={`mt-4 text-lg font-black ${packTones[index].ink}`}>
                  {item.title}
                </h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                  {item.description}
                </p>
                <Link href={item.href} className={`mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-black underline underline-offset-4 ${packTones[index].check}`}>
                  {item.cta} <ArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section id="grow-with-sitguru" className="scroll-mt-28 rounded-[32px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="mb-6 max-w-3xl">
            <SectionLabel icon={<Sparkles size={16} />}>
              Grow with SitGuru
            </SectionLabel>
            <h2 className="mt-2 text-3xl font-black tracking-tight !text-slate-950 sm:text-4xl">
              Build your own pet care business. Grow your skills.
            </h2>
            <p className="mt-3 text-base font-semibold leading-7 text-slate-600">
              We want to reduce barriers for solopreneurs, young entrepreneurs, women and minority entrepreneurs, and people from every background. Whether you offer pet care as a side business or already run a company, SitGuru can complement your business and help people discover your services.
            </p>
            <p className="mt-3 text-base leading-7 text-slate-700">
              Ava leads our social media and community growth team, including interns gaining practical experience in outreach, marketing and market research. Their work supports our growing community while helping students develop professional skills.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {growthPaths.map((path, index) => (
              <Link
                key={path.title}
                href={path.href}
                className={`group rounded-[26px] border p-5 transition hover:-translate-y-0.5 hover:shadow-md ${packTones[index].surface}`}
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl !text-white ${packTones[index].accent}`}>
                  {path.icon}
                </div>
                <h3 className={`mt-4 text-lg font-black ${packTones[index].ink}`}>
                  {path.title}
                </h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                  {path.description}
                </p>
                <span className={`mt-4 inline-flex items-center gap-1 text-sm font-black ${packTones[index].check}`}>
                  {path.cta}
                  <ArrowRight
                    size={15}
                    className="transition group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <SitGuruJourney />

        <SitGuruTeam />

        <section className="rounded-[32px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="max-w-3xl">
            <SectionLabel icon={<PawPrint size={16} />}>
              Meet the pets behind the mission
            </SectionLabel>
            <h2 className="mt-2 text-3xl font-black tracking-tight !text-slate-950 sm:text-4xl">
              Our pet family keeps the mission real.
            </h2>
            <p className="mt-4 text-base font-semibold leading-7 text-slate-600">
              SitGuru is personal because we are Pet Parents too. Scout and
              Rogue (our GSPs), Delilah, Taco, and Belle remind us daily that
              every pet has a unique personality, routine, and need for
              thoughtful care.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {pets.map((pet, index) => (
              <div
                key={pet.name}
                className={`overflow-hidden rounded-[24px] border ${packTones[index].surface}`}
              >
                <div className="relative aspect-[4/5]">
                  <Image
                    src={pet.image}
                    alt={pet.alt}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 20vw"
                  />
                </div>
                <div className="p-4">
                  <h3 className={`text-lg font-black ${packTones[index].ink}`}>
                    {pet.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-slate-600">
                    {pet.type}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="about-faq" className="scroll-mt-28 rounded-[32px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
              <HelpCircle size={22} />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-800">
                FAQ
              </p>
              <h2 className="text-2xl font-black tracking-tight !text-slate-950 sm:text-3xl">
                Quick answers about SitGuru
              </h2>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {faqs.map((item, index) => (
              <details
                key={item.q}
                className={`rounded-2xl border p-4 ${packTones[index % packTones.length].surface}`}
              >
                <summary className={`min-h-11 cursor-pointer rounded-md text-base font-black focus-visible:outline-2 focus-visible:outline-offset-2 ${packTones[index % packTones.length].ink}`}>
                  {item.q}
                </summary>
                <p className="mt-2 text-sm leading-6 !text-slate-700">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section
          data-brand-green
          className="public-dark-section rounded-[32px] p-6 text-white shadow-sm sm:p-8"
          style={{ background: packDeepGradient }}
        >
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] !text-emerald-100">
                Ready to join the pack?
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-tight !text-white sm:text-4xl">
                Find local pet care or grow your pet care business.
              </h2>
              <p className="mt-3 max-w-3xl text-base font-semibold leading-7 !text-white/85">
                Join the SitGuru community for free and discover opportunities to connect, care and grow.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-black text-emerald-950 transition hover:bg-emerald-50 sm:w-auto"
              >
                Join Free
                <ArrowRight size={17} />
              </Link>
              <Link
                href="/become-a-guru"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-black !text-white transition hover:bg-white/15 sm:w-auto"
              >
                Become a Guru
                <PawPrint size={17} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
