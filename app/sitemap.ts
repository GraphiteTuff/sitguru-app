import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/config/site";
import { loadSeoGuruDirectory } from "@/lib/gurus/public-search-server";
import { indexableLocalPages } from "@/lib/seo/local-care";
import {
  allHelpPaths,
  HELP_SEO_CONFIG,
  helpArticlePaths,
  helpHubPaths,
} from "@/lib/help/config";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_CONFIG.productionOrigin;
  const now = new Date();

  const core: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/find-care`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/why-sitguru`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/become-a-guru`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/partners`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/programs`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/reads`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/reads/books`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/reads/magazines`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${baseUrl}/reads/podcasts`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${baseUrl}/reads/videos`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${baseUrl}/reads/authors`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${baseUrl}/reads/team-picks`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/reads/topics`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/reads/partner`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.65,
    },
  ];

  const helpIndex: MetadataRoute.Sitemap = helpHubPaths().map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: HELP_SEO_CONFIG.changeFrequency,
    priority:
      path === "/help"
        ? HELP_SEO_CONFIG.indexPriority
        : HELP_SEO_CONFIG.hubPriority,
  }));

  const helpArticles: MetadataRoute.Sitemap = helpArticlePaths().map(
    (path) => ({
      url: `${baseUrl}${path}`,
      lastModified: now,
      changeFrequency: HELP_SEO_CONFIG.changeFrequency,
      priority: HELP_SEO_CONFIG.articlePriority,
    }),
  );

  // Deduplicate by URL (hubs + articles + core)
  const byUrl = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of [...core, ...helpIndex, ...helpArticles]) {
    byUrl.set(entry.url, entry);
  }

  // Ensure every help path from the catalog is present
  for (const path of allHelpPaths()) {
    const url = `${baseUrl}${path}`;
    if (!byUrl.has(url)) {
      byUrl.set(url, {
        url,
        lastModified: now,
        changeFrequency: HELP_SEO_CONFIG.changeFrequency,
        priority: HELP_SEO_CONFIG.articlePriority,
      });
    }
  }

  const directory = await loadSeoGuruDirectory();
  byUrl.set(baseUrl + "/pet-care", {url:baseUrl+"/pet-care",changeFrequency:"weekly",priority:0.9});
  for (const page of indexableLocalPages(directory)) {
    const url = baseUrl + page.path;
    byUrl.set(url,{url,changeFrequency:"weekly",priority:0.85});
  }
  for (const guru of directory) {
    const url = baseUrl + "/guru/" + guru.slug;
    byUrl.set(url,{url,changeFrequency:"weekly",priority:0.8});
  }
  return Array.from(byUrl.values());
}
