import { internHelpFaqById } from "@/lib/internship/intern-help-faqs";
import {
  internHelpFaqFromStaffRecord,
  isStaffInternHelpFaqId,
  staffInternHelpFaqUuid,
  type InternHelpStaffFaqRecord,
} from "@/lib/internship/intern-help-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";

type StaffFaqRow = {
  id: string;
  builtin_id: string | null;
  question: string;
  answer: string;
  category: string;
  article_slug: string;
  keywords: string[] | null;
  status: string;
  created_at: string;
  updated_at: string;
};

function mapRow(row: StaffFaqRow): InternHelpStaffFaqRecord {
  return {
    id: String(row.id),
    builtinId: row.builtin_id ? String(row.builtin_id) : null,
    question: String(row.question || ""),
    answer: String(row.answer || ""),
    category: String(row.category || "Getting started"),
    articleSlug: String(row.article_slug || "student-guide"),
    keywords: Array.isArray(row.keywords) ? row.keywords.map(String) : [],
    status: row.status === "archived" ? "archived" : "published",
    createdAt: String(row.created_at || ""),
    updatedAt: String(row.updated_at || ""),
  };
}

export async function listStaffInternHelpFaqRecords() {
  try {
    const { data, error } = await supabaseAdmin
      .from("internship_help_faqs")
      .select(
        "id,builtin_id,question,answer,category,article_slug,keywords,status,created_at,updated_at",
      )
      .order("updated_at", { ascending: false });
    if (error || !data) return [] as InternHelpStaffFaqRecord[];
    return (data as StaffFaqRow[]).map(mapRow);
  } catch {
    return [] as InternHelpStaffFaqRecord[];
  }
}

export async function listPublishedInternHelpStaffFaqs() {
  const records = await listStaffInternHelpFaqRecords();
  return records
    .filter((row) => row.status === "published")
    .map(internHelpFaqFromStaffRecord);
}

export async function internHelpFaqIdAllowed(faqId: string) {
  if (internHelpFaqById(faqId)) return true;
  if (!isStaffInternHelpFaqId(faqId)) return false;
  const uuid = staffInternHelpFaqUuid(faqId);
  if (!uuid) return false;
  try {
    const { data, error } = await supabaseAdmin
      .from("internship_help_faqs")
      .select("id,status,builtin_id")
      .eq("id", uuid)
      .maybeSingle();
    if (error || !data) return false;
    return data.status === "published" && !data.builtin_id;
  } catch {
    return false;
  }
}
