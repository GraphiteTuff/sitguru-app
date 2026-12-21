import { NextRequest, NextResponse } from "next/server";
import { saveOwnAssignmentProgress } from "@/lib/internship/assignment-progress-service";
import { isPortalUserId } from "@/lib/internship/manager-access";
import { internOnboardingComplete } from "@/lib/internship/onboarding";
import { findInternByAccount, getInternOnboarding } from "@/lib/internship/queries";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  mobileCorsHeaders,
  optionsWithMobileCors,
  resolveRequestUser,
} from "@/lib/supabase/request-auth";

export const dynamic = "force-dynamic";

function json(req: NextRequest, body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { ...mobileCorsHeaders(req), "Cache-Control": "private, no-store" },
  });
}

function text(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

export function OPTIONS(req: NextRequest) {
  return optionsWithMobileCors(req);
}

export async function POST(req: NextRequest) {
  const resolved = await resolveRequestUser(req);
  if (!resolved) return json(req, { error: "Sign in required." }, 401);

  const formData = await req.formData().catch(() => null);
  if (!formData) return json(req, { error: "Invalid draft." }, 400);

  const intern = await findInternByAccount({
    userId: resolved.user.id,
    email: resolved.user.email,
  });
  if (!intern) return json(req, { error: "Intern account required." }, 403);
  if (!internOnboardingComplete(await getInternOnboarding(intern.id))) {
    return json(req, { error: "Complete intern onboarding first." }, 403);
  }

  const kind = text(formData.get("kind"));
  if (kind === "assignment") {
    const assignmentId = text(formData.get("assignmentId") || formData.get("id"));
    if (!isPortalUserId(assignmentId)) return json(req, { error: "Choose an assignment." }, 400);
    const result = await saveOwnAssignmentProgress({
      intern,
      userId: resolved.user.id,
      assignmentId,
      intent: "save",
      formData,
    });
    return result.ok
      ? json(req, { ok: true, message: result.message })
      : json(req, { error: result.error }, result.status);
  }

  if (kind === "checkin") {
    const weekOf = text(formData.get("weekOf"));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekOf)) return json(req, { error: "Choose a week." }, 400);
    const payload = {
      intern_id: intern.id,
      week_of: weekOf,
      accomplished: text(formData.get("accomplished")),
      data_showed: text(formData.get("dataShowed")),
      didnt_work: text(formData.get("didntWork")),
      changing_next_week: text(formData.get("changingNextWeek")),
      final_section: text(formData.get("finalSection")),
      contribution_added: text(formData.get("contributionAdded")),
      hours_logged: text(formData.get("hoursLogged")) ? Number(text(formData.get("hoursLogged"))) : null,
      intern_reported_kpi: text(formData.get("internReportedKpi")),
      review_status: "draft",
    };
    const { data: existing } = await supabaseAdmin
      .from("internship_weekly_reviews")
      .select("id,review_status")
      .eq("intern_id", intern.id)
      .eq("week_of", weekOf)
      .maybeSingle();
    if (existing?.review_status && existing.review_status !== "draft" && existing.review_status !== "") {
      return json(req, { ok: true, message: "This check-in is already submitted." });
    }
    const { error } = existing?.id
      ? await supabaseAdmin.from("internship_weekly_reviews").update(payload).eq("id", existing.id)
      : await supabaseAdmin.from("internship_weekly_reviews").insert(payload);
    if (error) return json(req, { error: error.message }, 400);
    return json(req, { ok: true, message: "Check-in draft saved." });
  }

  return json(req, { error: "Unknown draft type." }, 400);
}
