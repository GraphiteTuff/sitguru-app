"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { validateInternHelpStaffFaq } from "@/lib/internship/intern-help-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";

const PAGE = "/manager/intern-help";

function bounce(kind: "ok" | "error", message: string): never {
  redirect(`${PAGE}?${kind}=${encodeURIComponent(message)}`);
}

async function requireStaffFaqEditor() {
  const access = await requireGrowthWorkplace("manager");
  if (!access.ok) bounce("error", "Manager access is required.");
  return access.actor;
}

function refreshHelp() {
  revalidatePath(PAGE);
  revalidatePath("/intern/help");
}

export async function saveInternHelpStaffFaq(formData: FormData) {
  const actor = await requireStaffFaqEditor();
  const checked = validateInternHelpStaffFaq({
    id: String(formData.get("id") || ""),
    builtinId: String(formData.get("builtinId") || ""),
    question: String(formData.get("question") || ""),
    answer: String(formData.get("answer") || ""),
    category: String(formData.get("category") || ""),
    articleSlug: String(formData.get("articleSlug") || ""),
    keywords: String(formData.get("keywords") || ""),
  });
  if (!checked.ok) bounce("error", checked.error);

  const now = new Date().toISOString();
  const payload = {
    builtin_id: checked.value.builtinId,
    question: checked.value.question,
    answer: checked.value.answer,
    category: checked.value.category,
    article_slug: checked.value.articleSlug,
    keywords: checked.value.keywords,
    status: "published",
    updated_by: actor.id,
    updated_at: now,
  };

  try {
    if (checked.value.id) {
      const { error } = await supabaseAdmin
        .from("internship_help_faqs")
        .update(payload)
        .eq("id", checked.value.id);
      if (error) bounce("error", "Could not save that Success Center answer.");
    } else if (checked.value.builtinId) {
      const { data: existing } = await supabaseAdmin
        .from("internship_help_faqs")
        .select("id")
        .eq("builtin_id", checked.value.builtinId)
        .maybeSingle();
      if (existing?.id) {
        const { error } = await supabaseAdmin
          .from("internship_help_faqs")
          .update(payload)
          .eq("id", existing.id);
        if (error) bounce("error", "Could not save that Success Center answer.");
      } else {
        const { error } = await supabaseAdmin.from("internship_help_faqs").insert({
          ...payload,
          created_by: actor.id,
          created_at: now,
        });
        if (error) bounce("error", "Could not save that Success Center answer.");
      }
    } else {
      const { error } = await supabaseAdmin.from("internship_help_faqs").insert({
        ...payload,
        created_by: actor.id,
        created_at: now,
      });
      if (error) bounce("error", "Could not save that Success Center answer.");
    }
  } catch {
    bounce("error", "Success Center answers need the staff FAQ table before they can be saved.");
  }

  refreshHelp();
  bounce("ok", "Saved. Interns can see this answer in Success Center.");
}

export async function setInternHelpStaffFaqStatus(formData: FormData) {
  const actor = await requireStaffFaqEditor();
  const id = String(formData.get("id") || "").trim();
  const status = String(formData.get("status") || "") === "archived" ? "archived" : "published";
  if (!id) bounce("error", "Choose a Success Center answer.");

  try {
    const { error } = await supabaseAdmin
      .from("internship_help_faqs")
      .update({
        status,
        updated_by: actor.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) bounce("error", "Could not update that Success Center answer.");
  } catch {
    bounce("error", "Success Center answers need the staff FAQ table before they can be updated.");
  }

  refreshHelp();
  bounce(
    "ok",
    status === "archived"
      ? "Hidden from interns. You can restore it later."
      : "Restored. Interns can see this answer again.",
  );
}
