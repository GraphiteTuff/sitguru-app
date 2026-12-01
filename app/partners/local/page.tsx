import {
  Building2, Dog, HeartHandshake, Megaphone, PawPrint, QrCode, Scissors, Stethoscope, Store, Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { RelatedPartnerPrograms } from "@/components/partners/PartnerProgramLinks";
import PartnerApplicationForm from "@/components/partners/PartnerApplicationForm";
import { getHomepagePartnerSpotlight } from "@/lib/partners/homepage-spotlight";
import { getSpotlightHeadshot } from "@/lib/partners/spotlight-images";

export const metadata: Metadata = {
  title: "Local Partner Program | SitGuru",
  description: "Partner with SitGuru to connect local pet families with care. See how the program works, what approved partners receive, and how to apply.",
};

const partnerTypes = [
  { key: "pet-store", title: "Pet stores", option: "Pet Store", icon: Store },
  { key: "groomer", title: "Groomers", option: "Groomer", icon: Scissors },
  { key: "trainer", title: "Trainers", option: "Trainer", icon: Dog },
  { key: "rescue", title: "Rescues and shelters", option: "Rescue", icon: HeartHandshake },
  { key: "vet", title: "Veterinary practices", option: "Vet", icon: Stethoscope },
  { key: "pet-wellness", title: "Pet wellness providers", option: "Pet Wellness Provider", icon: PawPrint },
  { key: "apartments", title: "Apartment communities", option: "Apartment Community", icon: Building2 },
];

const applicationTypes = [
  ...partnerTypes.map(({ option }) => option),
  "Dog Daycare", "Pet Photographer", "Pet Event Organizer", "Other Local Business",
];

const steps = [
  { title: "Apply", description: "Tell us about your business, where you operate, and how you’d like to work together." },
  { title: "Get set up", description: "SitGuru reviews your application and follows up by email. If approved, you’ll get a partner page, a unique referral link, and a QR code." },
  { title: "Share and track", description: "Share your link or QR code with pet families. Use your dashboard to track visits, signups, bookings, and reward status." },
];

const benefits = [
  { title: "Your partner page and QR code", description: "Share a branded page online and use your QR code at checkout or at local events.", icon: QrCode },
  { title: "Co-branded marketing kit", description: "Get flyers, counter cards, and copy you can use to introduce SitGuru to your community.", icon: Megaphone },
  { title: "Referral reporting and support", description: "Follow referral activity and reward status from your partner dashboard. SitGuru can help with setup.", icon: Wallet },
];

const rewards = [
  { amount: "$25–$40", description: "per qualifying first completed booking" },
  { amount: "$50–$100", description: "per qualifying Guru referral" },
  { amount: "$10–$25", description: "rescue donation option" },
];

const questions = [
  { title: "Is there a fee to join?", answer: "There’s no fee to apply or join the Local Partner Program." },
  { title: "What happens after I apply?", answer: "SitGuru reviews your application and follows up using the contact email you provide. If approved, we’ll share your setup instructions, referral link, and marketing materials." },
  { title: "When are referral rewards paid?", answer: "Approved rewards are paid on a monthly schedule. Your partner terms determine which completed activity qualifies and what you earn." },
  { title: "Where can I find my link and QR code?", answer: "Once your approved business is linked to your account, sign in to the Partner Dashboard to see your referral materials and activity." },
];

const pageWidth = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10";
const sectionTitle = "text-3xl! leading-tight! font-black! tracking-tight! text-[#092e24]! sm:text-4xl!";
const textLink = "font-bold text-[#0D5C3A] underline decoration-[#8bbca4] underline-offset-4 hover:decoration-[#0D5C3A]";

export default async function LocalPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const [{ type }, spotlight] = await Promise.all([searchParams, getHomepagePartnerSpotlight()]);
  const selectedType = partnerTypes.find(({ key }) => key === type)?.option;
  const headshot = spotlight ? getSpotlightHeadshot(spotlight) : null;

  return (
    <main className="bg-[#f6faf7] text-slate-950">
      <section className="bg-[#083b2e] text-white">
        <div className={`${pageWidth} py-8 sm:py-12 lg:py-14`}>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm font-semibold text-emerald-50">
            <Link href="/partners" className="underline decoration-emerald-200/60 underline-offset-4 hover:decoration-white">Partners</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Local Partner Program</span>
          </nav>
          <div className="mt-7 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:gap-12">
            <div>
              <h1 className="max-w-xl text-4xl! leading-[1.05]! tracking-[-0.045em]! text-white! sm:text-5xl! xl:text-6xl!">
                Help local pet families find trusted care
              </h1>
              <p className="mt-5! max-w-xl text-lg leading-7 text-emerald-50 sm:text-xl sm:leading-8">
                Join SitGuru’s Local Partner Program to share pet sitting and dog walking with your community and earn rewards for qualifying referrals.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="#apply" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#d3f4a9] px-5 py-3 text-base font-bold text-[#113c28] hover:bg-[#e1fac5]">
                  Apply to partner
                </Link>
                <Link href="#how-it-works" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-100/60 px-5 py-3 text-base font-bold text-white hover:bg-white/10">
                  How it works
                </Link>
              </div>
              <p className="mt-5! text-sm font-semibold text-emerald-50">
                Already a partner? <Link href="/partners/dashboard" className="underline decoration-emerald-100/70 underline-offset-4 hover:decoration-white">Open your dashboard</Link>
              </p>
            </div>
            <Image src="/images/hero/sitguru-pet-care-signup-bandanas.jpg" alt="Two dogs wearing green SitGuru bandanas beside a person" width={1600} height={896} sizes="(min-width: 1280px) 555px, (min-width: 1024px) 45vw, 95vw" preload className="h-auto w-full rounded-3xl object-cover ring-1 ring-white/25" />
          </div>
        </div>
      </section>

      <section id="how-it-works" aria-labelledby="partner-process-title" className={`${pageWidth} scroll-mt-28 py-12 sm:py-16`}>
        <h2 id="partner-process-title" className={sectionTitle}>How local partnerships work</h2>
        <ol className="mt-7 grid gap-4 sm:grid-cols-3">
          {steps.map(({ title, description }, index) => (
            <li key={title} className="rounded-2xl border border-[#d5e7dc] bg-white p-5 sm:p-6">
              <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-full bg-[#e3f4e9] font-black text-[#0D5C3A]">{index + 1}</span>
              <h3 className="mt-4! text-xl! font-extrabold! text-[#092e24]!">{title}</h3>
              <p className="mt-2! text-base leading-7 text-slate-700">{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="partner-types-title" className="border-y border-[#d5e7dc] bg-white">
        <div className={`${pageWidth} grid items-start gap-7 py-12 sm:py-14 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1fr)] lg:gap-12`}>
          <div>
            <h2 id="partner-types-title" className={sectionTitle}>Who can apply</h2>
            <p className="mt-3! max-w-lg text-base leading-7 text-slate-700">
              Choose your business type to start an application. Daycares, pet photographers, event organizers, and other local businesses can apply too.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            {partnerTypes.map(({ key, title, icon: Icon }) => (
              <li key={key}>
                <Link href={`/partners/local?type=${key}#apply`} className="flex min-h-14 items-center gap-3 rounded-xl border border-[#d5e7dc] bg-[#f6faf7] px-4 py-2 font-bold text-[#0a4b36] hover:border-[#0D5C3A] hover:bg-[#eaf6ee]">
                  <Icon aria-hidden="true" className="size-5 shrink-0" /> {title}
                </Link>
              </li>
            ))}
            <li><Link href="#apply" className="flex min-h-14 items-center px-4 py-2 text-base font-bold text-[#0D5C3A] underline underline-offset-4">See all application types</Link></li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="partner-benefits-title" className={`${pageWidth} grid gap-8 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)] lg:gap-12`}>
        <div>
          <h2 id="partner-benefits-title" className={sectionTitle}>What approved partners receive</h2>
          <ul className="mt-6 flex flex-col gap-5">
            {benefits.map(({ title, description, icon: Icon }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e3f4e9] text-[#0D5C3A]"><Icon aria-hidden="true" className="size-5" /></span>
                <div>
                  <h3 className="text-lg! font-extrabold! text-[#092e24]!">{title}</h3>
                  <p className="mt-1! text-base leading-7 text-slate-700">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl bg-[#e7f5eb] p-6 sm:p-8">
          <h3 className="text-2xl! font-black! text-[#092e24]!">Referral rewards</h3>
          <dl className="mt-4 divide-y divide-[#c6dfcf]">
            {rewards.map(({ amount, description }) => (
              <div key={description} className="grid gap-0.5 py-3 min-[420px]:grid-cols-[7rem_1fr] min-[420px]:items-baseline min-[420px]:gap-3">
                <dt className="text-xl font-black text-[#0D5C3A]">{amount}</dt>
                <dd className="text-base text-slate-700">{description}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3! text-sm leading-6 text-slate-700">Your agreed partner terms and completed activity determine which rewards apply.</p>
        </div>
      </section>

      {spotlight && headshot ? (
        <section aria-labelledby="local-spotlight-title" className="border-y border-[#d5e7dc] bg-white">
          <div className={`${pageWidth} grid items-center gap-5 py-9 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-8 sm:py-10`}>
            {/* The uploaded headshot is served at its original aspect ratio. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={headshot.src} alt={headshot.alt} loading="lazy" className="h-auto max-h-40 w-auto max-w-full rounded-2xl sm:justify-self-center" />
            <div>
              <p className="text-sm font-extrabold tracking-wider text-[#0D5C3A] uppercase">{spotlight.eyebrow}</p>
              <h2 id="local-spotlight-title" className={`mt-1! ${sectionTitle}`}>{spotlight.title}</h2>
              <p className="mt-2! text-lg font-semibold text-slate-700">{spotlight.subtitle}</p>
              <Link href="/partners/spotlight/dr-gracyn-baldwin" className={`mt-4 inline-flex min-h-11 items-center ${textLink}`}>Read the partner spotlight</Link>
            </div>
          </div>
        </section>
      ) : null}

      <div className={`${pageWidth} grid items-start gap-8 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.67fr)] lg:gap-10`}>
        <section id="apply" aria-labelledby="local-partner-application-title" className="min-w-0 scroll-mt-28">
          <PartnerApplicationForm
            applicantType="local_partner"
            title="Apply to become a local partner"
            description="Tell us about your business and how to reach you. SitGuru will review your application and follow up by email."
            businessLabel="Business or organization name"
            typeLabel="Business type"
            typeOptions={applicationTypes}
            defaultBusinessType={selectedType}
            websiteLabel="Business website"
            websitePlaceholder="yourbusiness.com"
            submitLabel="Submit partner application"
          />
        </section>
        <section aria-label="Application questions">
          <h2 className={sectionTitle}>Local partner questions</h2>
          <div className="mt-5 divide-y divide-[#d5e7dc] rounded-2xl border border-[#d5e7dc] bg-white px-5">
            {questions.map(({ title, answer }) => (
              <details key={title} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-[#092e24] marker:hidden [&::-webkit-details-marker]:hidden">
                  {title} <span aria-hidden="true" className="text-lg text-[#0D5C3A] group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3! max-w-prose text-base leading-7 text-slate-700">{answer}</p>
              </details>
            ))}
          </div>
          <Link href="/contact" className={`mt-5 inline-flex min-h-11 items-center ${textLink}`}>Contact SitGuru about partnering</Link>
        </section>
      </div>
      <RelatedPartnerPrograms current="/partners/local" />
    </main>
  );
}
