import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  DEMO_CONTENT,
  DEMO_TEAM,
  DEMO_TEAM_PICKS,
  DEMO_TOPICS,
} from "./demo-data";
import { readsTeamAvatar } from "./team";
import {isPublishedPublic,readsSearchTerm} from "./public-presentation";
import { AVA_BOOK, AVA_BOOK_ID, isAvaBook, mergeAvaBook, mergeAvaBookPick } from "./curated-ava-book";
import type {
  ReadsContent,
  ReadsContentDetail,
  ReadsContentType,
  ReadsSearchFilters,
  ReadsTeamMember,
  ReadsTeamPick,
  ReadsTopic,
} from "./types";

type ContentRow = ReadsContent & {
  reads_books?: unknown;
  reads_publications?: unknown;
  reads_podcasts?: unknown;
  reads_videos?: unknown;
  reads_people?: unknown;
};

function asSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] || null : value;
}

function mapDetail(row: ContentRow): ReadsContentDetail {
  return {
    ...row,
    book: asSingle(row.reads_books as never) as ReadsContentDetail["book"],
    publication: asSingle(
      row.reads_publications as never,
    ) as ReadsContentDetail["publication"],
    podcast: asSingle(
      row.reads_podcasts as never,
    ) as ReadsContentDetail["podcast"],
    video: asSingle(row.reads_videos as never) as ReadsContentDetail["video"],
    person: asSingle(row.reads_people as never) as ReadsContentDetail["person"],
  };
}

const DETAIL_SELECT = `
  *,
  reads_books (*),
  reads_publications (*),
  reads_podcasts (*),
  reads_videos (*),
  reads_people (*)
`;

async function publicClient() {
  return createClient();
}

function tableMissing(error: { message?: string; code?: string } | null) {
  if (!error) return false;
  const msg = String(error.message || "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

/** Public episode candidates for the homepage and the creator's episode picker. */
export async function homepagePodcastCatalog(creatorSlug?: string) {
  const client = await publicClient();
  const items: ReadsContentDetail[] = [];
  const pageSize = 250;
  for (let offset = 0; ; offset += pageSize) {
    let query = client.from("reads_content").select("*, reads_podcasts!inner(*)")
      .eq("content_type", "podcast").eq("status", "published").eq("visibility", "public")
      .or(`published_at.is.null,published_at.lte.${new Date().toISOString()}`);
    if (creatorSlug) query = query.contains("tags", ["creator-network:" + creatorSlug]);
    const {data, error} = await query.order("id").range(offset, offset + pageSize - 1);
    if (error) throw new Error("Podcast catalog unavailable");
    const batch = (data as ContentRow[]).map(mapDetail);
    items.push(...(creatorSlug ? batch : await hydrateTopics(batch)));
    if (data.length < pageSize) return items;
  }
}

export async function fetchReadsTopics(): Promise<ReadsTopic[]> {
  try {
    const supabase = await publicClient();
    const { data, error } = await supabase
      .from("reads_topics")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (error || !data?.length) {
      if (error && !tableMissing(error)) console.error(error.message);
      return DEMO_TOPICS;
    }
    return data as ReadsTopic[];
  } catch {
    return DEMO_TOPICS;
  }
}

export async function fetchPublishedContent(
  filters: ReadsSearchFilters = {},
): Promise<ReadsContentDetail[]> {
  try {
    const supabase = await publicClient();
    let query = supabase
      .from("reads_content")
      .select(DETAIL_SELECT)
      .eq("status", "published")
      .eq("visibility", "public");

    if (filters.format === "podcast") {
      query = query.or(`published_at.is.null,published_at.lte.${new Date().toISOString()}`);
    }
    if (filters.format && filters.format !== "all") {
      query = query.eq("content_type", filters.format);
    }
    if (filters.featured) {
      query = query.eq("featured", true);
    }
    if (filters.audience) {
      query = query.contains("audience", [filters.audience]);
    }
    const term=readsSearchTerm(filters.q);
    if(filters.q&&!term)return [];
    if(term){query=query.or(`title.ilike.%${term}%,subtitle.ilike.%${term}%,description.ilike.%${term}%,editorial_summary.ilike.%${term}%`);}
    if (filters.topic) {
      const topicIds = await resolveTopicContentIds(filters.topic);
      if (!topicIds.length) return filterDemo(filters);
      query = query.in("id", topicIds);
    }

    query = query
      .order(filters.newest ? "published_at" : "featured", {
        ascending: false,
      })
      .order("published_at", { ascending: false })
      .order("id", { ascending: true })
      .range(
        filters.offset || 0,
        (filters.offset || 0) + (filters.limit || 48) - 1,
      );

    const { data, error } = await query;
    if (error || !data) {
      if (error && !tableMissing(error)) console.error(error.message);
      return filterDemo(filters);
    }
    if (!data.length) return filterDemo(filters);
    const mapped = (data as ContentRow[]).filter(row=>isPublishedPublic(row)).map(mapDetail);
    return mergeAvaBook(await hydrateTopics(mapped), filters);
  } catch {
    return filterDemo(filters);
  }
}

// Only the existing explicitly curated founder selection is retained outside
// development. Other fixture records must never appear as public endorsements.
const allowDemo = process.env.NODE_ENV !== "production" && process.env.READS_ENABLE_DEMO_CONTENT === "true";
const publicFallbackContent = () => allowDemo ? [...DEMO_CONTENT] : DEMO_CONTENT.filter(item=>item.id==="demo-book-the-forever-dog");
const publicFallbackPicks = () => allowDemo ? DEMO_TEAM_PICKS : DEMO_TEAM_PICKS.filter(pick=>pick.id==="demo-pick-jason-forever-dog");
function filterDemo(filters: ReadsSearchFilters): ReadsContentDetail[] {
  let rows = publicFallbackContent();
  if (filters.format && filters.format !== "all") {
    rows = rows.filter((r) => r.content_type === filters.format);
  }
  if (filters.featured) rows = rows.filter((r) => r.featured);
  if (filters.q) {
    const q = filters.q.toLowerCase();
    rows = rows.filter((r) =>
      [r.title, r.subtitle, r.description, r.editorial_summary]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }
  if (filters.topic) {
    rows = rows.filter((r) =>
      (r.topics || []).some((t) => t.slug === filters.topic),
    );
  }
  return mergeAvaBook(rows, filters).slice(0, filters.limit || 48);
}

async function curatedOrDemoBySlug(
  type: ReadsContentType,
  slug: string,
): Promise<ReadsContentDetail | null> {
  if (isAvaBook(type, slug)) {
    return {
      ...AVA_BOOK,
      team_picks: await fetchTeamPicksForContent(AVA_BOOK_ID),
    };
  }
  return publicFallbackContent().find((item) => item.content_type === type && item.slug === slug) || null;
}

export async function fetchContentBySlug(
  type: ReadsContentType,
  slug: string,
): Promise<ReadsContentDetail | null> {
  try {
    const supabase = await publicClient();
    const { data, error } = await supabase
      .from("reads_content")
      .select(DETAIL_SELECT)
      .eq("content_type", type)
      .eq("slug", slug)
      .eq("status", "published")
      .eq("visibility", "public")
      .maybeSingle();

    if (error || !data) {
      if (error && !tableMissing(error)) console.error(error.message);
      return curatedOrDemoBySlug(type, slug);
    }

    if(!isPublishedPublic(data as ContentRow))return null;
    const detail = mapDetail(data as ContentRow);
    const related = await fetchRelatedContent(detail.id);
    const topics = await fetchTopicsForContent(detail.id);
    const teamPicks = await fetchTeamPicksForContent(detail.id);
    return { ...detail, related, topics, team_picks: teamPicks };
  } catch {
    return curatedOrDemoBySlug(type, slug);
  }
}

export async function fetchTopicsForContent(
  contentId: string,
): Promise<ReadsTopic[]> {
  if (contentId.startsWith("demo-")) {
    return (
      DEMO_CONTENT.find((c) => c.id === contentId)?.topics || DEMO_TOPICS.slice(0, 2)
    );
  }
  const supabase = await publicClient();
  const { data, error } = await supabase
    .from("reads_content_topics")
    .select("topic_id, reads_topics (*)")
    .eq("content_id", contentId);
  if (error || !data) return [];
  return data
    .map((row) => asSingle(row.reads_topics as never) as ReadsTopic | null)
    .filter(Boolean) as ReadsTopic[];
}

export async function fetchRelatedContent(
  contentId: string,
): Promise<ReadsContent[]> {
  if (contentId.startsWith("demo-")) {
    return publicFallbackContent().filter((c) => c.id !== contentId).slice(0, 4);
  }
  const supabase = await publicClient();
  const { data, error } = await supabase
    .from("reads_relationships")
    .select("to_content_id, reads_content:to_content_id (*)")
    .eq("from_content_id", contentId)
    .order("display_order", { ascending: true })
    .limit(12);
  if (error || !data) return [];
  return data
    .map((row) => asSingle(row.reads_content as never) as ReadsContent | null)
    .filter((row) => isPublishedPublic(row)) as ReadsContent[];
}

export async function fetchFeaturedByType(
  featureType: string,
): Promise<ReadsContentDetail | null> {
  const rows = await fetchPublishedContent({ featured: true, limit: 24 });
  return (
    rows.find((r) => r.feature_type === featureType) ||
    rows.find((r) => r.content_type === featureType.replace("featured_", "").replace("_of_the_month", "").replace("_spotlight", "")) ||
    null
  );
}

function withTeamAvatar<T extends { slug?: string | null; avatar_url?: string | null; full_name?: string | null }>(
  member: T,
): T {
  const avatar = readsTeamAvatar(member);
  return avatar ? { ...member, avatar_url: avatar } : member;
}

export async function fetchTeamMembers(): Promise<ReadsTeamMember[]> {
  try {
    const supabase = await publicClient();
    const { data, error } = await supabase
      .from("reads_team_members")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (error || !data?.length) return DEMO_TEAM;
    return (data as ReadsTeamMember[]).map(withTeamAvatar);
  } catch {
    return DEMO_TEAM;
  }
}

async function withApprovedAvaPick(picks: ReadsTeamPick[]): Promise<ReadsTeamPick[]> {
  const members = await fetchTeamMembers();
  const ava = members.find((member) =>
    member.slug === "ava-venezia" ||
    member.full_name.trim().toLowerCase() === "ava venezia",
  ) || DEMO_TEAM.find((member) => member.slug === "ava-venezia");
  return ava ? mergeAvaBookPick(picks, ava) : picks;
}

export async function fetchTeamPicks(filters?: {
  memberSlug?: string;
  format?: ReadsContentType;
  topic?: string;
}): Promise<ReadsTeamPick[]> {
  try {
    const supabase = await publicClient();
    const { data, error } = await supabase
      .from("reads_team_picks")
      .select(
        `
        *,
        team_member:reads_team_members (*),
        content:reads_content (${DETAIL_SELECT})
      `,
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .limit(100);

    if (error || !data?.length) {
      return filterTeamPicks(await withApprovedAvaPick(publicFallbackPicks()), filters);
    }

    const mapped = data.map((row) => {
      const teamMember = asSingle(row.team_member as never) as
        | ReadsTeamMember
        | null;
      const contentRow = asSingle(row.content as never) as ContentRow | null;
      return {
        ...(row as ReadsTeamPick),
        team_member: teamMember ? withTeamAvatar(teamMember) : undefined,
        content: contentRow ? mapDetail(contentRow) : undefined,
      };
    });
    return filterTeamPicks(await withApprovedAvaPick(mapped.filter(pick=>isPublishedPublic(pick.content))), filters);
  } catch {
    return filterTeamPicks(await withApprovedAvaPick(publicFallbackPicks()), filters);
  }
}

function filterTeamPicks(
  picks: ReadsTeamPick[],
  filters?: {
    memberSlug?: string;
    format?: ReadsContentType;
    topic?: string;
  },
) {
  let rows = picks;
  if (filters?.memberSlug) {
    rows = rows.filter((p) => p.team_member?.slug === filters.memberSlug);
  }
  if (filters?.format) {
    rows = rows.filter((p) => p.content?.content_type === filters.format);
  }
  if (filters?.topic) {
    rows = rows.filter((p) =>
      (p.content as ReadsContentDetail | undefined)?.topics?.some(
        (t) => t.slug === filters.topic,
      ),
    );
  }
  return rows;
}

export async function fetchTeamPicksForContent(contentId: string) {
  const picks = await fetchTeamPicks();
  return picks.filter((p) => p.content_id === contentId);
}

export async function fetchTopicBySlug(slug: string) {
  const topics = await fetchReadsTopics();
  return topics.find((t) => t.slug === slug) || null;
}

export async function fetchLandingBundle() {
  const [topics, content, teamPicks, team] = await Promise.all([
    fetchReadsTopics(),
    fetchPublishedContent({ limit: 48 }),
    fetchTeamPicks(),
    fetchTeamMembers(),
  ]);

  const books = content.filter((c) => c.content_type === "book");
  const magazines = content.filter((c) => c.content_type === "magazine");
  const podcasts = content.filter((c) => c.content_type === "podcast");
  const videos = content.filter((c) => c.content_type === "video");
  const authors = content.filter(
    (c) => c.content_type === "author" || c.content_type === "expert",
  );

  return {
    topics,
    team,
    teamPicks,
    books,
    magazines,
    podcasts,
    videos,
    authors,
    bookOfTheMonth:
      books.find((b) => b.feature_type === "book_of_the_month") || books[0] || null,
    magazineSpotlight:
      magazines.find((m) => m.feature_type === "magazine_spotlight") ||
      magazines[0] ||
      null,
    featuredPodcast:
      podcasts.find((p) => p.feature_type === "featured_podcast") ||
      podcasts[0] ||
      null,
    featuredAuthor:
      authors.find((a) => a.feature_type === "featured_author") ||
      authors[0] ||
      null,
    isDemo: allowDemo && content.some((c) => c.id.startsWith("demo-") && c.id !== "demo-book-the-forever-dog"),
  };
}

/** Staff listing — service role, never expose drafts publicly. */
export async function fetchStaffContent(options?: {
  status?: string;
  contentType?: string;
  createdBy?: string;
  assignedInternId?: string;
  limit?: number;
}) {
  let query = supabaseAdmin
    .from("reads_content")
    .select(DETAIL_SELECT)
    .order("updated_at", { ascending: false })
    .limit(options?.limit || 100);

  if (options?.status) query = query.eq("status", options.status);
  if (options?.contentType) query = query.eq("content_type", options.contentType);
  if (options?.createdBy) query = query.eq("created_by", options.createdBy);
  if (options?.assignedInternId) {
    query = query.eq("assigned_intern_id", options.assignedInternId);
  }

  const { data, error } = await query;
  if (error) {
    if (!tableMissing(error)) console.error(error.message);
    return [] as ReadsContentDetail[];
  }
  return ((data || []) as ContentRow[]).map(mapDetail);
}

export async function fetchStaffKpis(options?: { createdBy?: string }) {
  const rows = await fetchStaffContent({
    createdBy: options?.createdBy,
    limit: 500,
  });

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const partners = await supabaseAdmin
    .from("reads_partners")
    .select("id,status,escalated_to_admin")
    .limit(500);

  const partnerRows = partners.data || [];

  return {
    needsReview: rows.filter((r) => r.status === "submitted").length,
    drafts: rows.filter((r) => r.status === "draft").length,
    scheduled: rows.filter((r) => r.status === "scheduled").length,
    publishedThisMonth: rows.filter(
      (r) =>
        r.status === "published" &&
        r.published_at &&
        r.published_at >= monthStart,
    ).length,
    changesRequested: rows.filter((r) => r.status === "changes_requested")
      .length,
    partnerLeads: partnerRows.filter((p) =>
      ["new", "under_review", "contacted"].includes(String(p.status)),
    ).length,
    activePartners: partnerRows.filter((p) => p.status === "active_partner")
      .length,
    escalations: partnerRows.filter((p) => p.escalated_to_admin).length,
  };
}

async function resolveTopicContentIds(topicSlug: string) {
  try {
    const supabase = await publicClient();
    const { data: topic } = await supabase
      .from("reads_topics")
      .select("id")
      .eq("slug", topicSlug)
      .eq("is_active", true)
      .maybeSingle();
    if (!topic?.id) return [] as string[];

    const { data: links } = await supabase
      .from("reads_content_topics")
      .select("content_id")
      .eq("topic_id", topic.id)
      .limit(500);
    return (links || []).map((row) => String(row.content_id));
  } catch {
    return [] as string[];
  }
}

async function hydrateTopics(rows: ReadsContentDetail[]) {
  if (!rows.length) return rows;
  try {
    const ids = rows.map((row) => row.id).filter((id) => !id.startsWith("demo-"));
    if (!ids.length) return rows;

    const supabase = await publicClient();
    const { data } = await supabase
      .from("reads_content_topics")
      .select("content_id, reads_topics (*)")
      .in("content_id", ids);
    if (!data?.length) return rows;

    const byContent = new Map<string, ReadsTopic[]>();
    for (const row of data) {
      const topic = asSingle(row.reads_topics as never) as ReadsTopic | null;
      if (!topic) continue;
      const list = byContent.get(String(row.content_id)) || [];
      list.push(topic);
      byContent.set(String(row.content_id), list);
    }

    return rows.map((row) => ({
      ...row,
      topics: byContent.get(row.id) || row.topics || [],
    }));
  } catch {
    return rows;
  }
}

export async function searchReads(filters: ReadsSearchFilters) {
  const [content, topics, teamPicks] = await Promise.all([
    fetchPublishedContent({ ...filters, limit: filters.limit || 36 }),
    fetchReadsTopics(),
    filters.teamPick ? fetchTeamPicks() : Promise.resolve([]),
  ]);

  let results = content;
  if (filters.teamPick) {
    const pickIds = new Set(teamPicks.map((pick) => pick.content_id));
    results = results.filter((item) => pickIds.has(item.id));
  }

  return {
    results,
    topics,
    teamPicks,
  };
}

export type CommunityRecommendationRow = {
  id: string;
  source: "guru" | "pet_parent";
  quote: string;
  submitter_display_name: string;
  submitter_role_label: string;
  status: string;
  content?: ReadsContentDetail | null;
};

/**
 * Public Guru / Pet Parent picks. Only `published` rows are returned (RLS + filter).
 * Empty until community submissions are reviewed and approved.
 * Format / search predicates are applied in the query before the limit window.
 */
export async function fetchCommunityRecommendations(filters?: {
  source?: "guru" | "pet_parent";
  format?: ReadsContentType;
  q?: string;
}): Promise<CommunityRecommendationRow[]> {
  try {
    const supabase = await publicClient();
    const needsContentInner = Boolean(filters?.format || filters?.q);
    const contentSelect = needsContentInner
      ? `content:reads_content!inner (${DETAIL_SELECT})`
      : `content:reads_content (${DETAIL_SELECT})`;

    let query = supabase
      .from("reads_community_recommendations")
      .select(
        `
        id,
        source,
        quote,
        submitter_display_name,
        submitter_role_label,
        status,
        ${contentSelect}
      `,
      )
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(48);

    if (filters?.source) {
      query = query.eq("source", filters.source);
    }
    if (filters?.format) {
      query = query.eq("content.content_type", filters.format);
    }
    if (filters?.q) {
      const term = filters.q.replace(/[%(),]/g, " ").trim();
      if (term) {
        query = query.or(
          `quote.ilike.%${term}%,submitter_display_name.ilike.%${term}%,content.title.ilike.%${term}%`,
        );
      }
    }

    const { data, error } = await query;
    if (error || !data?.length) {
      if (error && !tableMissing(error)) console.error(error.message);
      return [];
    }

    return data.map((row) => {
      const contentRow = asSingle(row.content as never) as ContentRow | null;
      return {
        id: String(row.id),
        source: row.source as "guru" | "pet_parent",
        quote: String(row.quote || ""),
        submitter_display_name: String(row.submitter_display_name || ""),
        submitter_role_label: String(row.submitter_role_label || ""),
        status: String(row.status || ""),
        content: contentRow && isPublishedPublic(contentRow) ? mapDetail(contentRow) : null,
      };
    }).filter(row=>row.content!==null);
  } catch {
    return [];
  }
}
