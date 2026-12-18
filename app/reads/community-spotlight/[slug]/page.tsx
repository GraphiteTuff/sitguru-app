import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Heart, ArrowUpRight } from "lucide-react";
import TrackPageView from "@/components/reads/TrackPageView";
import { COMMUNITY_SPOTLIGHTS, getSpotlight, spotlightHref } from "@/lib/reads/community-spotlights";

type PageProps = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return COMMUNITY_SPOTLIGHTS.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const story = getSpotlight((await params).slug);
  if (!story) return { title: "Community Spotlight not found" };
  const title = story.name + ": " + story.title + " | SitGuru";
  const url = "https://www.sitguru.com" + spotlightHref(story);
  return {
    title, description: story.summary, alternates: { canonical: url },
    openGraph: { type: "article", title, description: story.summary, url },
    twitter: { card: "summary", title, description: story.summary }
  };
}

export default async function SpotlightStoryPage({ params }: PageProps) {
  const story = getSpotlight((await params).slug);
  if (!story) notFound();
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <TrackPageView eventName="page_view" metadata={{ surface: "community_spotlight_story", story: story.slug }} />
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#0D5C3A]">
        <Link href="/reads" className="hover:underline">Reads &amp; Listens</Link>
        <span aria-hidden="true">/</span>
        <Link href="/reads/community-spotlight" className="hover:underline">Community Spotlight</Link>
      </nav>
      <article className="mt-4 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
        <header className="bg-gradient-to-br from-[#153957] via-[#174B70] to-[#0D5C3A] px-6 py-8 sm:px-10 sm:py-12">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider !text-emerald-200"><Heart className="h-5 w-5" aria-hidden="true" /> {story.category}</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight tracking-tight !text-white sm:text-5xl">{story.title}</h1>
          <p className="mt-4 text-xl font-bold !text-white">{story.name}</p>
          <p className="mt-1 text-sm font-semibold !text-emerald-100">{story.organization}</p>
          <p className="mt-5 max-w-2xl text-base leading-7 !text-slate-100">{story.summary}</p>
        </header>
        <div className="px-6 py-7 sm:px-10 sm:py-9">
          <p className="text-xs font-bold text-slate-500">SitGuru editorial · {story.publishedOn}</p>
          <div className="mt-6 grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_220px]">
            <div className="min-w-0 space-y-5 text-base leading-8 text-slate-700">
              {story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
            {story.companions && (
              <aside aria-labelledby="companions-heading" className="min-w-0 self-start rounded-2xl bg-[#F0F7F5] p-4">
                <h2 id="companions-heading" className="text-lg font-black text-[#0D5C3A]">Three special companions</h2>
                <dl className="mt-3 space-y-3">
                  {story.companions.map((companion) => (
                    <div key={companion.name} className="rounded-xl bg-white p-3">
                      <dt className="font-black text-[#0F2744]">{companion.name}</dt>
                      <dd className="mt-1 text-sm leading-5 text-slate-600">{companion.description}</dd>
                    </div>
                  ))}
                </dl>
              </aside>
            )}
          </div>
          <footer className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="text-lg font-black text-[#0F2744]">Sources &amp; further reading</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{story.sourceNote}</p>
            <ul className="mt-4 space-y-3">
              {story.sources.map((source) => (
                <li key={source.href}><a href={source.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#0D5C3A] underline-offset-4 hover:underline">{source.label} <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" /></a></li>
              ))}
            </ul>
          </footer>
        </div>
      </article>
      <Link href="/reads/community-spotlight" className="mt-6 inline-flex min-h-11 items-center rounded-full border border-emerald-200 bg-white px-5 text-sm font-bold text-[#0D5C3A] hover:border-emerald-500">← More community stories</Link>
    </div>
  );
}
