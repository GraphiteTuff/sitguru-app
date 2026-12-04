import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DetailShell from "@/components/reads/DetailShell";
import ReadsListenButton from "@/components/reads/ReadsListenButton";
import {toHomepageEpisodes} from "@/lib/reads/homepage-podcast";
import { fetchContentBySlug } from "@/lib/reads/queries";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await fetchContentBySlug("podcast", slug);
  if (!item) return { title: "Podcast not found" };
  return {
    title: `${item.title} | SitGuru Reads`,
    description: item.editorial_summary || item.description || undefined,
    alternates: {
      canonical: `https://www.sitguru.com/reads/podcasts/${item.slug}`,
    },
  };
}

export default async function PodcastDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const item = await fetchContentBySlug("podcast", slug);
  if (!item) notFound();
  const episode=toHomepageEpisodes([item])[0];
  if(!episode)notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "PodcastEpisode",
    name: item.title,
    description: item.editorial_summary || item.description,
    duration: item.podcast?.duration_seconds
      ? `PT${Math.round(item.podcast.duration_seconds / 60)}M`
      : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DetailShell
        item={item}
        backHref="/reads/podcasts"
        backLabel="All podcasts"
        eventName="podcast_view"
      >
        <div className="mt-5 rounded-xl border border-violet-200 bg-[#FAF8FF] p-4">
          {episode.audioUrl||episode.player?<ReadsListenButton episode={episode}/>:<p className="text-sm text-slate-600">This episode does not have supported public playback media yet.</p>}
        </div>
      </DetailShell>
    </>
  );
}
