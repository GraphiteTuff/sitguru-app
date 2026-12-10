import type { Metadata } from "next";
import MediaDiscoveryShell from "@/components/reads/MediaDiscoveryShell";
import { READS_CATEGORY_CONFIG } from "@/lib/reads/category-config";
import { featuredFirst, filterBySegment } from "@/lib/reads/browse-filters";
import { readSearchParam } from "@/lib/reads/page-search";
import {
  fetchPublishedContent,
  fetchReadsTopics,
  fetchTeamPicks,
} from "@/lib/reads/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Videos | SitGuru Reads & Listens",
  description:
    "Curated YouTube learning with featured clips, topics, and creator spotlights.",
  alternates: { canonical: "https://www.sitguru.com/reads/videos" },
};

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const params = (await searchParams) || {};
  const q = readSearchParam(params, "q");
  const audience = readSearchParam(params, "audience");
  const topic = readSearchParam(params, "topic");
  const featuredOnly = readSearchParam(params, "featured") === "1";
  const segment = readSearchParam(params, "segment");
  const library = readSearchParam(params, "library");

  const [itemsRaw, topics, teamPicks] = await Promise.all([
    fetchPublishedContent({
      format: "video",
      q,
      audience,
      topic,
      featured: featuredOnly || undefined,
      limit: 48,
    }),
    fetchReadsTopics(),
    fetchTeamPicks({ format: "video" }),
  ]);

  const items = featuredFirst(filterBySegment(itemsRaw, segment));
  const featured = items.filter((item) => item.featured).slice(0, 8);
  const spotlight =
    items.find((item) => item.feature_type === "featured_video") ||
    featured[0] ||
    items[0] ||
    null;

  return (
    <MediaDiscoveryShell
      config={READS_CATEGORY_CONFIG.videos}
      items={items}
      featured={featured.length ? featured : items.slice(0, 4)}
      topics={topics}
      teamPicks={teamPicks}
      spotlight={spotlight}
      searchParams={{
        library,
        q,
        audience,
        topic,
        featured: featuredOnly ? "1" : undefined,
        segment,
      }}
    />
  );
}
