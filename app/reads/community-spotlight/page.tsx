import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart, Mail } from "lucide-react";
import TrackPageView from "@/components/reads/TrackPageView";
import { COMMUNITY_SPOTLIGHTS, spotlightHref } from "@/lib/reads/community-spotlights";

const title = "Community Spotlight | SitGuru Reads & Listens";
const description = "Meet the students, volunteers, pet care professionals and animal advocates making a difference in our communities.";
const canonical = "https://www.sitguru.com/reads/community-spotlight";

export const metadata: Metadata = {
  title, description, alternates: { canonical },
  openGraph: { title, description, url: canonical, type: "website" },
  twitter: { card: "summary", title, description },
};

export default function CommunitySpotlightPage() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <TrackPageView eventName="page_view" metadata={{ surface: "community_spotlight" }} />
      <Link href="/reads" className="inline-flex min-h-11 items-center text-sm font-bold text-[#0D5C3A] hover:underline">← Reads &amp; Listens</Link>
      <header className="mt-3 overflow-hidden rounded-[2rem] bg-[#153957] px-6 py-9 sm:px-10 sm:py-12">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider !text-emerald-200"><Heart aria-hidden="true" className="h-5 w-5" /> SitGuru community</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-black tracking-tight !text-white sm:text-5xl">Community Spotlight</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 !text-slate-100">{description}</p>
      </header>
      <section aria-labelledby="stories-heading" className="mt-8">
        <h2 id="stories-heading" className="text-2xl font-black text-[#0F2744]">Inspiring stories</h2>
        <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COMMUNITY_SPOTLIGHTS.map((story) => (
            <article key={story.slug} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="bg-gradient-to-br from-[#174B70] to-[#0D5C3A] p-6">
                <p className="text-sm font-bold !text-emerald-100">{story.category}</p>
                <h3 className="mt-4 text-3xl font-black leading-tight !text-white">{story.name}</h3>
                <p className="mt-2 text-sm !text-slate-100">{story.organization}</p>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold text-slate-500">{story.publishedOn}</p>
                <h4 className="mt-2 text-xl font-black text-[#0F2744]">{story.title}</h4>
                <p className="mt-3 text-sm leading-6 text-slate-600">{story.summary}</p>
                <Link href={spotlightHref(story)} className="mt-5 inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-[#0D5C3A] px-4 text-sm font-bold !text-white hover:bg-[#09462C]">Read {story.name.split(" ")[0]}&apos;s story <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8">
        <h2 className="text-2xl font-black text-[#0D5C3A]">Who inspires you?</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">Nominate a student, volunteer, trainer, caregiver or animal advocate. Tell us what makes their story special. Please include only information you have permission to share.</p>
        <a href="mailto:support@sitguru.com?subject=Community%20Spotlight%20nomination" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0D5C3A] px-5 text-sm font-bold !text-white"><Mail className="h-4 w-4" aria-hidden="true" /> Email a nomination</a>
      </section>
    </div>
  );
}
