import { NextRequest, NextResponse } from "next/server";
import { internDocumentationModeEnabled } from "@/lib/internship/documentation-mode";
import { internHelpFaqById } from "@/lib/internship/intern-help-faqs";
import { isStaffInternHelpFaqId, staffInternHelpFaqUuid } from "@/lib/internship/intern-help-staff";
import {
  internHelpFaqIdAllowed,
  listPublishedInternHelpStaffFaqs,
} from "@/lib/internship/intern-help-staff-store";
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

function previewAllowed() {
  if (internDocumentationModeEnabled()) return true;
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.SITGURU_LOCAL_PREVIEW === "true" &&
    !process.env.VERCEL
  );
}

async function requireInternFaqAccess(req: NextRequest) {
  if (previewAllowed()) return { ok: true as const };
  const resolved = await resolveRequestUser(req);
  if (!resolved) return { ok: false as const, status: 401, error: "Sign in required." };
  const intern = await findInternByAccount({
    userId: resolved.user.id,
    email: resolved.user.email,
  });
  if (!intern) return { ok: false as const, status: 403, error: "Intern account required." };
  if (!internOnboardingComplete(await getInternOnboarding(intern.id))) {
    return { ok: false as const, status: 403, error: "Complete intern onboarding first." };
  }
  return { ok: true as const };
}

async function readCounts() {
  try {
    const { data, error } = await supabaseAdmin
      .from("internship_help_faq_stats")
      .select("faq_id,ask_count");
    if (error || !data) return {};
    const counts: Record<string, number> = {};
    for (const row of data) {
      const id = String(row.faq_id || "");
      if (!internHelpFaqById(id) && !isStaffInternHelpFaqId(id)) continue;
      counts[id] = Number(row.ask_count) || 0;
    }
    return counts;
  } catch {
    return {};
  }
}

export function OPTIONS(req: NextRequest) {
  return optionsWithMobileCors(req);
}

export async function GET(req: NextRequest) {
  const access = await requireInternFaqAccess(req);
  if (!access.ok) return json(req, { error: access.error }, access.status);
  return json(req, {
    ok: true,
    counts: await readCounts(),
    faqs: await listPublishedInternHelpStaffFaqs(),
  });
}

export async function POST(req: NextRequest) {
  const access = await requireInternFaqAccess(req);
  if (!access.ok) return json(req, { error: access.error }, access.status);

  const body = (await req.json().catch(() => null)) as { faqId?: string } | null;
  const faqId = String(body?.faqId || "").trim();
  const previewStaffId =
    previewAllowed() && isStaffInternHelpFaqId(faqId) && Boolean(staffInternHelpFaqUuid(faqId));
  if (!previewStaffId && !(await internHelpFaqIdAllowed(faqId))) {
    return json(req, { error: "Choose a help question." }, 400);
  }

  try {
    const { data: existing } = await supabaseAdmin
      .from("internship_help_faq_stats")
      .select("ask_count")
      .eq("faq_id", faqId)
      .maybeSingle();
    const nextCount = (Number(existing?.ask_count) || 0) + 1;
    const { error } = await supabaseAdmin.from("internship_help_faq_stats").upsert({
      faq_id: faqId,
      ask_count: nextCount,
      last_asked_at: new Date().toISOString(),
    });
    if (error) return json(req, { ok: true, counts: await readCounts(), stored: false });
    return json(req, { ok: true, counts: await readCounts(), stored: true });
  } catch {
    return json(req, { ok: true, counts: {}, stored: false });
  }
}
