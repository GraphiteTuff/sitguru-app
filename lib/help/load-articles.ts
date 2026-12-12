// lib/help/load-articles.ts
/**
 * Merge static HELP_ARTICLES with published DB help_center_articles rows.
 */

import { supabaseAdmin } from "@/utils/supabase/admin";
import {
  HELP_ARTICLES,
  type HelpArticle,
  type HelpAudience,
  type HelpCategory,
} from "@/lib/help/articles";

function mapDbArticle(row: Record<string, unknown>): HelpArticle | null {
  const slug = String(row.slug || "").trim();
  const title = String(row.title || "").trim();
  const summary = String(row.summary || "").trim();
  if (!slug || !title || !summary) return null;

  const category = String(row.category || "Pet Parent Support") as HelpCategory;
  const audience = String(row.audience || "all") as HelpAudience;

  return {
    slug,
    href: String(row.href || `/help/insights/${slug}`),
    title,
    summary,
    audience:
      audience === "parent" ||
      audience === "guru" ||
      audience === "ambassador" ||
      audience === "all"
        ? audience
        : "all",
    category: [
      "Pet Parent Support",
      "Guru Success & Training Hub",
      "Billing & Refunds",
      "Account & Profiles",
      "Booking & Cancellations",
      "Trust & Safety",
      "Careers & Internships",
    ].includes(category)
      ? category
      : "Pet Parent Support",
    tags: Array.isArray(row.tags)
      ? row.tags.map((t) => String(t))
      : ["chat-insight"],
    keywords: Array.isArray(row.keywords)
      ? row.keywords.map((k) => String(k))
      : [],
  };
}

export async function loadMergedHelpArticles(options: { allPublished?: boolean } = {}): Promise<HelpArticle[]> {
  // Only public, published Help Center metadata. Existing Help page retains its
  // normal 200-article limit; the Guru Success Center can request the full index.
  const records: Record<string, unknown>[] = [];
  try {
    const pageSize = 100;
    for (let offset = 0; options.allPublished || offset < 200; offset += pageSize) {
      const { data, error } = await supabaseAdmin
        .from("help_center_articles")
        .select("slug,href,title,summary,audience,category,tags,keywords,is_published")
        .eq("is_published", true)
        .order("updated_at", { ascending: false })
        .order("slug", { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (error || !data) break;
      records.push(...data as Record<string, unknown>[]);
      if (data.length < pageSize) break;
    }
  } catch {
    // Keep static content and any published pages already retrieved.
  }

  const merged = new Map(HELP_ARTICLES.map(article => [article.slug, article]));
  for (const row of records) {
    if (row.is_published !== true) continue;
    const article = mapDbArticle(row);
    if (article && !merged.has(article.slug)) merged.set(article.slug, article);
  }
  return [...merged.values()];
}

export async function loadPublishedInsightArticle(slug: string) {
  const clean = String(slug || "").trim();
  if (!clean) return null;
  try {
    const { data } = await supabaseAdmin
      .from("help_center_articles")
      .select("*")
      .eq("slug", clean)
      .eq("is_published", true)
      .maybeSingle();
    return data as Record<string, unknown> | null;
  } catch {
    return null;
  }
}
