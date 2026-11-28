"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getAffiliateStaff } from "@/lib/affiliates/staff";
import { getAffiliatePublisherControls, researchFields } from "@/lib/affiliates/program";
import { supabaseAdmin } from "@/lib/supabase/admin";

const intakeRevision = z.object({
  intake: z.string().uuid(),
  revision: z.coerce.number().int().positive(),
  note: z.string().trim().min(1).max(3000),
});
const reviewSchema = intakeRevision.extend({ status: z.enum(["prospect", "received", "review", "information_requested"]) });
const decisionSchema = intakeRevision.extend({ decision: z.enum(["approved", "rejected"]) });

export async function submitAffiliateStaffForm(form: FormData) {
  const portal = form.get("portal") === "admin" ? "admin" : "manager";
  const path = portal === "admin" ? "/admin/affiliates" : "/manager/affiliates";
  const actor = await getAffiliateStaff(portal);
  if (!actor || !(await getAffiliatePublisherControls()).internal_visibility) redirect(path);

  if (form.get("intent") === "prospect") {
    const fields = z.object({
      organization: z.string().trim().min(1).max(140),
      note: z.string().trim().min(1).max(3000),
    }).safeParse(Object.fromEntries(form));
    if (!fields.success) redirect(path + "?result=invalid");

    const { data, error } = await supabaseAdmin.rpc("add_affiliate_publisher_prospect", {
      organization: fields.data.organization,
      actor: actor.id,
      note: fields.data.note,
    });
    if (error) {
      console.error("[affiliate prospect]", error.code);
      redirect(path + "?result=write_failed");
    }
    if (!data) redirect(path + "?result=duplicate");
    redirect(path + "?result=saved&case=" + encodeURIComponent(data));
  }

  if (form.get("intent") === "decision") {
    if (portal !== "admin") redirect(path + "?result=invalid");
    const parsed = decisionSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) redirect(path + "?result=invalid");
    const { intake, revision, decision, note } = parsed.data;

    const { error } = await supabaseAdmin.rpc("decide_affiliate_publisher_application", {
      intake, actor: actor.id, expected_revision: revision, decision, note,
    });
    if (error) {
      console.error("[affiliate decision]", error.code);
      redirect(path + "?result=" + (error.code === "40001" ? "conflict" : "write_failed") + "&case=" + intake);
    }
    redirect(path + "?result=saved&case=" + intake);
  }

  if (form.get("intent") !== "review") redirect(path + "?result=invalid");
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(path + "?result=invalid");

  const { intake, revision, status, note } = parsed.data;
  const research: Record<string, string> = {};
  for (const [key] of researchFields) {
    const value = form.get("research_" + key);
    if (typeof value !== "string") continue;
    if (value.length > 2000) redirect(path + "?result=invalid&case=" + intake);
    research[key] = value.trim();
  }
  const { error } = await supabaseAdmin.rpc("record_affiliate_publisher_review", {
    intake, actor: actor.id, expected_revision: revision,
    next_status: status, review_note: note, research_updates: research,
  });
  if (error) {
    console.error("[affiliate review]", error.code);
    redirect(path + "?result=" + (error.code === "40001" ? "conflict" : "write_failed") + "&case=" + intake);
  }
  redirect(path + "?result=saved&case=" + intake);
}
