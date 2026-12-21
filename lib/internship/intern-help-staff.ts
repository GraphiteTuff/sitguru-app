import { internHelpArticle, INTERN_HELP_ARTICLES } from "@/lib/internship/intern-help";
import { internHelpPath } from "@/lib/internship/intern-growth";
import {
  internHelpFaqById,
  type InternHelpFaq,
} from "@/lib/internship/intern-help-faqs";

export const STAFF_INTERN_HELP_FAQ_PREFIX = "staff:";

export const INTERN_HELP_FAQ_CATEGORIES = [
  "Getting started",
  "Weekly work",
  "Assignments",
  "Hours",
  "Messages",
  "Report",
  "Growth",
  "Content",
] as const;

export type InternHelpFaqCategory = (typeof INTERN_HELP_FAQ_CATEGORIES)[number];

export type InternHelpStaffFaqRecord = {
  id: string;
  builtinId: string | null;
  question: string;
  answer: string;
  category: string;
  articleSlug: string;
  keywords: string[];
  status: "published" | "archived";
  createdAt: string;
  updatedAt: string;
};

export type InternHelpStaffFaqInput = {
  id?: string;
  builtinId?: string | null;
  question: string;
  answer: string;
  category: string;
  articleSlug: string;
  keywords?: string;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isStaffInternHelpFaqId(id: string) {
  return id.startsWith(STAFF_INTERN_HELP_FAQ_PREFIX);
}

export function staffInternHelpFaqId(id: string) {
  return `${STAFF_INTERN_HELP_FAQ_PREFIX}${id}`;
}

export function staffInternHelpFaqUuid(id: string) {
  if (!isStaffInternHelpFaqId(id)) return "";
  const uuid = id.slice(STAFF_INTERN_HELP_FAQ_PREFIX.length);
  return UUID_PATTERN.test(uuid) ? uuid : "";
}

export function internHelpFaqCategoryAllowed(value: string) {
  return INTERN_HELP_FAQ_CATEGORIES.includes(value as InternHelpFaqCategory);
}

export function internHelpFaqArticleChoices() {
  return INTERN_HELP_ARTICLES.map((article) => ({
    slug: article.slug,
    title: article.title,
  }));
}

export function internHelpFaqKeywords(question: string, extra = "") {
  const words = `${question} ${extra}`
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 2);
  return [...new Set(words)].slice(0, 16);
}

export function validateInternHelpStaffFaq(input: InternHelpStaffFaqInput) {
  const question = String(input.question || "").trim();
  const answer = String(input.answer || "").trim();
  const category = String(input.category || "").trim();
  const articleSlug = String(input.articleSlug || "").trim() || "student-guide";
  const builtinId = String(input.builtinId || "").trim() || null;
  const id = String(input.id || "").trim();

  if (question.length < 8 || question.length > 180) {
    return { ok: false as const, error: "Write a question between 8 and 180 characters." };
  }
  if (answer.length < 20 || answer.length > 2000) {
    return { ok: false as const, error: "Write an answer between 20 and 2000 characters." };
  }
  if (!internHelpFaqCategoryAllowed(category)) {
    return { ok: false as const, error: "Choose a Success Center topic." };
  }
  if (!internHelpArticle(articleSlug)) {
    return { ok: false as const, error: "Choose an intern guide for this answer." };
  }
  if (builtinId && !internHelpFaqById(builtinId)) {
    return { ok: false as const, error: "That built-in question is not in Success Center." };
  }
  if (id && !UUID_PATTERN.test(id)) {
    return { ok: false as const, error: "That Success Center answer could not be updated." };
  }

  return {
    ok: true as const,
    value: {
      id: id || undefined,
      builtinId,
      question,
      answer,
      category,
      articleSlug,
      keywords: internHelpFaqKeywords(question, String(input.keywords || "")),
    },
  };
}

export function internHelpFaqFromStaffRecord(row: InternHelpStaffFaqRecord): InternHelpFaq {
  const builtin = row.builtinId ? internHelpFaqById(row.builtinId) : null;
  const slug = internHelpArticle(row.articleSlug)?.slug || builtin?.articleSlug || "student-guide";
  return {
    id: builtin ? builtin.id : staffInternHelpFaqId(row.id),
    question: row.question,
    answer: row.answer,
    category: row.category,
    articleSlug: slug,
    href: internHelpPath(slug),
    keywords: row.keywords.length ? row.keywords : builtin?.keywords || internHelpFaqKeywords(row.question),
    starterRank: builtin?.starterRank ?? 50,
  };
}

export function publishedInternHelpStaffFaqs(records: readonly InternHelpStaffFaqRecord[]) {
  return records
    .filter((row) => row.status === "published")
    .map(internHelpFaqFromStaffRecord);
}
