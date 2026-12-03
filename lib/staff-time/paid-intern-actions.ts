"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAdminIdentity } from "@/lib/admin/access";

function bounce(path: string, kind: "ok" | "error", message: string): never {
  const [base, search] = path.split("?");
  const params = new URLSearchParams(search || "");
  params.set(kind, message);
  redirect(base + "?" + params.toString());
}

export async function submitPaidInternPeriod(formData: FormData) {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/intern/login?next=/intern/time");
  const periodStart = String(formData.get("periodStart") || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(periodStart)) bounce("/intern/time","error","Choose a valid payment period.");
  if (formData.get("confirmHours") !== "yes") bounce("/intern/time","error","Confirm the hours before submitting.");
  // Only the authenticated user's UUID is accepted. The RPC checks engagement, intern
  // identity, rate, source rows, timer status and payment-period state in one transaction.
  const { data, error } = await supabaseAdmin.rpc("submit_paid_intern_period", {
    p_actor_id: user.id, p_period_start: periodStart,
  });
  if (error || data !== true) {
    console.warn("[paid-intern] payroll submission rejected", error?.code);
    bounce("/intern/time","error","Payment submission could not be confirmed. Check classification, rates, unfinished timers and existing payment status, or contact HR.");
  }
  revalidatePath("/intern/time");
  revalidatePath("/admin/hr/people/payments");
  revalidatePath("/admin/hr");
  revalidatePath("/admin/growth/preview/" + user.id);
  bounce("/intern/time","ok","Hours submitted for payment review. Academic hours remain separate.");
}

/** Record an explicit HR decision, never infer worker classification from a pay rate or title. */
export async function confirmPaidInternContractor(formData: FormData) {
  const actor = await getAdminIdentity();
  if (!actor?.canAccessAdmin || (!actor.isSuperUser && !["founder","owner","hr_admin"].includes(actor.role))) {
    redirect("/admin");
  }
  const userId = String(formData.get("userId") || "");
  if (!/^[0-9a-f-]{36}$/i.test(userId) || userId === actor.id) redirect("/admin/hr/onboarding");
  const back = "/admin/hr/onboarding?person=" + encodeURIComponent(userId);
  if (formData.get("confirmClassification") !== "yes") bounce(back,"error","Confirm the classification review first.");
  const { data: intern, error: internError } = await supabaseAdmin.from("internship_interns")
    .select("id").eq("user_id",userId).maybeSingle();
  const { data: engagement, error } = await supabaseAdmin.from("staff_engagements")
    .select("id,notes,updated_at,employment_classification").eq("user_id",userId).eq("status","active").maybeSingle();
  if (internError || error || !intern || !engagement || engagement.employment_classification !== "pending_review") {
    bounce(back,"error","No active paid-intern classification awaiting review.");
  }
  const now = new Date().toISOString();
  const note = "Contractor classification explicitly confirmed by authorized HR actor " + actor.id + " on " + now + ".";
  const { data: updated, error: writeError } = await supabaseAdmin.from("staff_engagements")
    .update({ employment_classification: "contractor", notes: [engagement.notes,note].filter(Boolean).join("\n"), updated_at: now })
    .eq("id",engagement.id).eq("employment_classification","pending_review").eq("updated_at",engagement.updated_at).select("id").maybeSingle();
  if (writeError || !updated) bounce(back,"error","Classification was not saved; refresh and review again.");
  revalidatePath("/admin/hr/onboarding");
  revalidatePath("/admin/hr/people/payments");
  revalidatePath("/intern/time");
  bounce(back,"ok","Contractor classification recorded. The intern may now submit eligible hours for payment review.");
}
