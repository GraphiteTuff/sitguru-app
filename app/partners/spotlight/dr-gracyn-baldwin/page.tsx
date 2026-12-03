import SocialCardActions from "@/components/social/SocialCardActions";
import { publicSocialMetadata, socialCardPath, SOCIAL_SITE } from "@/lib/social-cards/metadata";
import { getSpotlightSocialCard } from "@/lib/social-cards/spotlight";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getHomepagePartnerSpotlight } from "@/lib/partners/homepage-spotlight";
import { ANNABELS_TOUCH_LOGO, ANNABELS_TOUCH_LOGO_ALT, getSpotlightHeadshot } from "@/lib/partners/spotlight-images";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return publicSocialMetadata(await getSpotlightSocialCard("dr-gracyn-baldwin"));
}

export default async function DrBaldwinSpotlightPage() {
  const item = await getHomepagePartnerSpotlight();
  if (!item) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="text-3xl font-black">Partner spotlight coming soon</h1>
        <p className="mt-4! text-slate-600">Our team is preparing the feature.</p>
        <Link className="mt-5 inline-block text-emerald-800 underline" href="/partners">Explore SitGuru partners</Link>
      </main>
    );
  }

  const headshot = getSpotlightHeadshot(item);
  const startsWithMeet = item.title.startsWith("Meet ");
  const paragraphs = (item.article_body || item.description).trim().split(/\r?\n(?:[^\S\r\n]*\r?\n)+/);

  return (
    <main className="bg-linear-to-b from-[#eaf6ef] via-white via-[18rem] to-white">
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-14 sm:px-7 sm:pt-8 sm:pb-20">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-bold text-[#0D5C3A] hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">
          <ArrowLeft aria-hidden="true" className="size-4" /> SitGuru homepage
        </Link>
        <article aria-labelledby="partner-spotlight-title">
          <header className="mt-3 rounded-3xl border border-[#d6e9dd] bg-white px-4 py-6 shadow-sm sm:p-8 lg:p-10">
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#0D5C3A] uppercase sm:text-sm">{item.eyebrow}</p>
            <div className="mt-4 grid grid-cols-[clamp(3.5rem,22vw,10.5rem)_minmax(0,1fr)] items-center gap-3 sm:gap-6 lg:gap-8">
              {/* The original file controls its intrinsic aspect ratio. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={headshot.src} alt={headshot.alt} className="h-auto max-h-60 w-auto max-w-full justify-self-center rounded-xl shadow-sm sm:rounded-2xl" />
              <div className="min-w-0 border-l border-[#0D5C3A] pl-3 break-words sm:pl-6 lg:pl-8">
                <h1 id="partner-spotlight-title" className="text-[clamp(1.0625rem,5.9vw,1.875rem)]! leading-[1.08]! tracking-[-0.045em]! text-slate-950! sm:text-[clamp(1.875rem,4.5vw,3.5rem)]!">
                  {startsWithMeet ? <><span className="block">Meet </span>{item.title.slice(5)}</> : item.title}
                </h1>
                <p className="mt-2! text-[clamp(0.75rem,3.7vw,1rem)] leading-tight font-semibold text-[#0D5C3A] sm:text-xl">{item.subtitle}</p>
              </div>
            </div>
            <SocialCardActions title={item.title + " on SitGuru"} url={SOCIAL_SITE + "/partners/spotlight/dr-gracyn-baldwin"} imageHref={socialCardPath("spotlight","dr-gracyn-baldwin","portrait")} includeLink />
          </header>

          <div className="mt-7 grid items-start gap-7 sm:mt-9 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="flex min-w-0 flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="max-w-prose whitespace-pre-line text-[0.9375rem] leading-7 text-slate-700 first:text-base first:leading-7 first:font-semibold first:text-slate-900 sm:text-base sm:leading-8 sm:first:text-lg sm:first:leading-8">
                  {paragraph}
                </p>
              ))}
            </div>

            <aside aria-labelledby="first-visit-heading" className="overflow-hidden rounded-3xl border border-[#d6e9dd] bg-[#f0f8f3] shadow-sm">
              <div className="flex justify-center border-b border-[#d6e9dd] bg-white px-4">
                <Image src={ANNABELS_TOUCH_LOGO} alt={ANNABELS_TOUCH_LOGO_ALT} width={600} height={400} sizes="(min-width: 1280px) 336px, (min-width: 1024px) 304px, 360px" className="h-auto w-full max-w-88" />
              </div>
              <div className="p-5 sm:p-6">
                <h2 id="first-visit-heading" className="text-xl! font-extrabold! tracking-tight! text-[#0D5C3A]!">Plan a first visit</h2>
                <p className="mt-3! text-sm leading-6 text-slate-700">Veterinary approval and proof of a current rabies vaccination are required before animal chiropractic visits. Discuss your pet’s needs with their veterinarian.</p>
                <a href={item.secondary_href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0D5C3A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#09482d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">
                  {item.secondary_label} <ArrowUpRight aria-hidden="true" className="size-4" />
                </a>
              </div>
            </aside>
          </div>
        </article>
      </div>
    </main>
  );
}
