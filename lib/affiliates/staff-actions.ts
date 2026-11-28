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

const centsOrBasisPoints = (minimum: number, maximum: number) =>
  z.string().regex(/^\d{1,7}$/).transform(Number).pipe(z.number().int().min(minimum).max(maximum));

const agreementSchema = intakeRevision.omit({ note: true }).extend({
  title: z.string().trim().min(1).max(160),
  terms: z.string().trim().min(1).max(20_000),
  rate_basis_points: centsOrBasisPoints(0, 10_000),
  attribution_days: centsOrBasisPoints(1, 365),
  hold_days: centsOrBasisPoints(1, 365),
  minimum_payout_cents: centsOrBasisPoints(0, 1_000_000),
});

export async function submitAffiliateStaffForm(form: FormData) {
  const portal = form.get("portal") === "admin" ? "admin" : "manager";
  const path = portal === "admin" ? "/admin/affiliates" : "/manager/affiliates";
  const actor = await getAffiliateStaff(portal);
  if (!actor) redirect(path);
  if (form.get("intent") === "update_visibility") {
    if (portal !== "admin" || !actor.isSuperUser) redirect(path + "?result=invalid");
    const revision = z.coerce.number().int().positive().safeParse(form.get("revision"));
    if (!revision.success) redirect(path + "?result=invalid");
    const { error } = await supabaseAdmin.rpc("update_affiliate_publisher_visibility", {
      actor: actor.id, expected_revision: revision.data,
      internal_enabled: form.get("internal_enabled") === "yes",
      public_enabled: form.get("public_enabled") === "yes",
      enrollment_enabled: form.get("enrollment_enabled") === "yes",
    });
    if (error) {
      console.error("[affiliate visibility]", error.code);
      const result = error.code === "40001" ? "conflict" : error.code === "22023" ? "invalid_visibility" : "write_failed";
      redirect(path + "?result=" + result);
    }
    redirect(path + "?result=saved");
  }
  if (!(await getAffiliatePublisherControls()).internal_visibility) redirect(path);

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

  if (form.get("intent") === "account_status") {
    if (portal !== "admin") redirect(path + "?result=invalid");
    const parsed = intakeRevision.omit({ note: true }).extend({
      next_status: z.enum(["active", "paused"]),
    }).safeParse(Object.fromEntries(form));
    if (!parsed.success) redirect(path + "?result=invalid");

    const { intake, revision, next_status } = parsed.data;
    const { error } = await supabaseAdmin.rpc("set_affiliate_publisher_account_status", {
      intake, actor: actor.id, expected_revision: revision, next_status,
    });
    if (error) {
      console.error("[affiliate account status]", error.code);
      const result = error.code === "40001" ? "conflict" : error.code === "42501" ? "agreement_required" : "write_failed";
      redirect(path + "?result=" + result + "&case=" + intake);
    }
    redirect(path + "?result=saved&case=" + intake);
  }

  if (form.get("intent") === "publish_agreement") {
    if (portal !== "admin") redirect(path + "?result=invalid");
    const parsed = agreementSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) redirect(path + "?result=invalid");

    const { intake, revision, ...agreement } = parsed.data;
    const { error } = await supabaseAdmin.rpc("publish_affiliate_publisher_agreement", {
      intake, actor: actor.id, expected_revision: revision, agreement,
    });
    if (error) {
      console.error("[affiliate agreement publication]", error.code);
      const result = {
        "40001": "conflict",
        "P0002": "verified_account_required",
        "23505": "existing_account",
      }[error.code] ?? "write_failed";
      redirect(path + "?result=" + result + "&case=" + intake);
    }
    redirect(path + "?result=saved&case=" + intake);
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
