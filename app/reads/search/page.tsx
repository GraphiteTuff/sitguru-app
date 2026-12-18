import type { Metadata } from "next";
import Link from "next/link";
import { searchSpotlights, spotlightHref } from "@/lib/reads/community-spotlights";
import ReadsPodcastSpotlight from "@/components/reads/ReadsPodcastSpotlight";
import {COACH_T} from "@/lib/reads/featured-creator";
import ContentCard from "@/components/reads/ContentCard";
import TrackPageView from "@/components/reads/TrackPageView";
import { searchReads } from "@/lib/reads/queries";
import type { ReadsContentType } from "@/lib/reads/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search | SitGuru Reads & Listens",
  description: "Search books, authors, podcasts, magazines, and topics.",
  alternates: { canonical: "https://www.sitguru.com/reads/search" },
};

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ReadsSearchPage({ searchParams }: PageProps) {
  const params = (await searchParams) || {};
  const q = typeof params.q === "string" ? params.q : "";
  const format =
    typeof params.format === "string"
      ? (params.format as ReadsContentType | "all")
      : "all";
  const topic = typeof params.topic === "string" ? params.topic : undefined;
  const featured = params.featured === "1";
  const newest = params.newest === "1";
  const teamPick = params.teamPick === "1";

  const { results, topics } = await searchReads({
    q: q || undefined,
    format,
    topic,
    featured: featured || undefined,
    newest: newest || undefined,
    teamPick: teamPick || undefined,
    limit: 48,
  });

  const stories = q.trim() && format === "all" && !topic && !teamPick ? searchSpotlights(q) : [];
  const showCreator=Boolean(q.trim())&&["all","author","expert"].includes(format)&&!topic&&!teamPick&&[COACH_T.name,COACH_T.displayName,COACH_T.featureLabel,"War2Wisdom"].join(" ").toLowerCase().includes(q.trim().toLowerCase());
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <TrackPageView
        eventName="search"
        metadata={{ q, format, topic, featured, newest, teamPick }}
      />
      <h1 className="text-4xl font-black tracking-tight text-[#0F2744]">
        Search Reads &amp; Listens
      </h1>
      <form className="mt-6 grid min-w-0 grid-cols-1 gap-3 rounded-[1.5rem] border border-slate-200/80 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <label className="sr-only" htmlFor="reads-search">
          Search books, authors, podcasts, magazines, topics
        </label>
        <input
          id="reads-search"
          name="q"
          defaultValue={q}
          placeholder="Search books, authors, podcasts, magazines, topics…"
          className="min-w-0 max-w-full rounded-full border border-slate-200 px-4 py-2.5 text-sm font-semibold"
        />
        <select
          name="format"
          defaultValue={format}
          className="min-w-0 max-w-full rounded-full border border-slate-200 px-3 py-2.5 text-sm font-semibold"
          aria-label="Format"
        >
          <option value="all">All formats</option>
          <option value="book">Books</option>
          <option value="magazine">Magazines</option>
          <option value="podcast">Podcasts</option>
          <option value="video">Videos</option>
          <option value="author">Authors</option>
        </select>
        <select
          name="topic"
          defaultValue={topic || ""}
          className="min-w-0 max-w-full rounded-full border border-slate-200 px-3 py-2.5 text-sm font-semibold"
          aria-label="Topic"
        >
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t.id} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-full bg-[#166534] px-4 py-2.5 text-sm font-black text-white"
        >
          Search
        </button>
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" name="featured" value="1" defaultChecked={featured} />
          Featured
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" name="newest" value="1" defaultChecked={newest} />
          Newest
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" name="teamPick" value="1" defaultChecked={teamPick} />
          Team Pick
        </label>
      </form>

      {showCreator&&<div className="mt-4"><ReadsPodcastSpotlight/></div>}
      {!results.length&&!showCreator&&!stories.length&&<p className="mt-4 rounded-xl border border-dashed bg-white p-5 text-sm text-slate-600">No published resources match your search. Try another phrase or format.</p>}
      {stories.length > 0 && <section className="mt-5" aria-label="Community Spotlight results"><h2 className="text-xl font-black text-[#0F2744]">Community Spotlight</h2><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{stories.map((story) => <article key={story.slug} className="rounded-2xl border border-emerald-200 bg-white p-5"><p className="text-xs font-bold text-[#0D5C3A]">{story.organization}</p><h3 className="mt-2 text-lg font-black text-[#0F2744]"><Link href={spotlightHref(story)} className="hover:underline">{story.name}: {story.title}</Link></h3><p className="mt-2 text-sm leading-6 text-slate-600">{story.summary}</p><Link href={spotlightHref(story)} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[#0D5C3A] hover:underline">Read the story →</Link></article>)}</div></section>}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {results.map((item) => (
          <ContentCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
