import type { Metadata } from "next";
import {publicHttps} from "@/lib/creators/model";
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
    openGraph:{title:item.title+" · Heard on SitGuru",description:item.podcast?.show_name||"SitGuru Podcasts",url:"https://www.sitguru.com/reads/podcasts/"+slug,images:["https://www.sitguru.com/api/reads/share/episode/"+slug]},
    twitter:{card:"summary_large_image",title:item.title+" · Heard on SitGuru",images:["https://www.sitguru.com/api/reads/share/episode/"+slug]},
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

  const creatorSource=item.tags?.some(t=>t.startsWith("creator-network:"))?publicHttps(item.external_url):null;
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <DetailShell
        item={item}
        backHref="/reads/podcasts"
        backLabel="All podcasts"
        eventName="podcast_view"
      >
        <div className="mt-5 rounded-xl border border-violet-200 bg-[#FAF8FF] p-4">
          {item.podcast?.youtube_video_id && /^[a-zA-Z0-9_-]{11}$/.test(item.podcast.youtube_video_id) ? <iframe title={item.title} src={episode.player+"?playsinline=1&controls=1"} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="aspect-video w-full rounded-xl border-0"/> : episode.audioUrl||episode.player?<ReadsListenButton episode={episode}/>:<p className="text-sm text-slate-600">This episode does not have supported public playback media yet.</p>}
          {creatorSource&&<a href={creatorSource} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-bold !text-[#166534]">Listen at the original source ↗</a>}
        </div>
      </DetailShell>
    </>
  );
}
