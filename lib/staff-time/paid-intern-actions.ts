"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAdminIdentity } from "@/lib/admin/access";
import { mapEngagement } from "@/lib/staff-time/mappers";
import { formatHours, formatUsdFromCents } from "@/lib/staff-time/money";
import { publishLiveSignals, stableEventId } from "@/lib/realtime/publish-live-signal";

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
  // The transaction has already committed. A notification outage cannot undo or
  // falsely report the successful submission; the authoritative queue remains available.
  try {
    const { data: engagementRow, error: engagementError } = await supabaseAdmin.from("staff_engagements")
      .select("*").eq("user_id",user.id).maybeSingle();
    if (engagementError || !engagementRow) throw new Error("Engagement receipt missing");
    const engagement = mapEngagement(engagementRow as Record<string, unknown>);
    const { data: period, error: periodError } = await supabaseAdmin.from("staff_payment_periods")
      .select("id,period_start,period_end,total_hours,amount_cents,submitted_at")
      .eq("engagement_id",engagement.id).eq("period_start",periodStart).maybeSingle();
    if (periodError || !period) throw new Error("Payment receipt missing");
    const hoursLabel = formatHours(Number(period.total_hours));
    const amountLabel = formatUsdFromCents(Number(period.amount_cents));
    const submittedAt = String(period.submitted_at);
    const {data:intern,error:internError}=await supabaseAdmin.from("internship_interns").select("manager_user_id").eq("user_id",user.id).single();
    if(internError||!intern?.manager_user_id) throw new Error("Assigned manager unavailable");
    const managerId=String(intern.manager_user_id);
    const {data:eligibility}=await supabaseAdmin.from("internship_staff_eligibility").select("can_manage_interns").eq("user_id",managerId).maybeSingle();
    if(!eligibility?.can_manage_interns) throw new Error("Assigned manager unavailable");
    const paths=["/manager/intern-hours","/intern/time","/admin/hr/people/payments"];
    await publishLiveSignals({eventType:"time.period.intern_submitted",eventId:stableEventId([String(period.id),submittedAt,"manager"]),recipientUserIds:[managerId],actorUserId:user.id,scope:"payments",resourceType:"staff_payment_periods",resourceId:String(period.id),notify:true,notifyTitle:"Review "+engagement.displayName+"'s hours",notifyBody:hoursLabel+" hours · "+amountLabel+" · "+period.period_start+" through "+period.period_end,notifyHref:"/manager/intern-hours",paths});
    await publishLiveSignals({eventType:"time.period.intern_submission_confirmed",eventId:stableEventId([String(period.id),submittedAt,"receipt"]),recipientUserIds:[user.id],actorUserId:null,scope:"payments",resourceType:"staff_payment_periods",resourceId:String(period.id),notify:true,notifyTitle:"Your hours were submitted",notifyBody:"Your timesheet is awaiting manager review.",notifyHref:"/intern/time#period-"+period.id,paths});
  } catch {
    console.warn("[paid-intern] submission saved; receipt notification failed");
  }
  revalidatePath("/intern/time");
  revalidatePath("/manager/intern-hours");
  revalidatePath("/admin/hr/people/payments");
  revalidatePath("/admin/hr");
  revalidatePath("/admin/growth/preview/" + user.id);
  bounce("/intern/time","ok","Hours submitted to your manager for review.");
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

/** Founder/HR must explicitly configure zero-rate timekeeping; never infer from a missing rate. */
export async function configureUnpaidInternTimekeeping(formData:FormData) {
  const actor=await getAdminIdentity();
  if(!actor?.canAccessAdmin||(!actor.isSuperUser&&!["founder","owner","hr_admin"].includes(actor.role))) redirect("/admin");
  const back="/admin/hr/onboarding";
  const internId=String(formData.get("internId")||"");
  if(!/^[0-9a-f-]{36}$/i.test(internId)||formData.get("confirmUnpaid")!=="yes") bounce(back,"error","Confirm the selected unpaid internship.");
  const {data:intern,error}=await supabaseAdmin.from("internship_interns").select("id,user_id,status,approval_status,notes,updated_at").eq("id",internId).maybeSingle();
  if(error||!intern||intern.approval_status!=="approved"||!["active","accepted","approved","awaiting_onboarding"].includes(intern.status)) bounce(back,"error","Choose an approved intern.");
  if(intern.user_id){
    const {data:existing,error:engagementError}=await supabaseAdmin.from("staff_engagements").select("id,employment_classification").eq("user_id",intern.user_id).maybeSingle();
    if(engagementError||(existing&&existing.employment_classification!=="unpaid_intern")) bounce(back,"error","Existing compensation must be reviewed separately; it was not changed.");
  }
  const now=new Date().toISOString();
  const {data:saved,error:saveError}=await supabaseAdmin.from("internship_interns").update({unpaid_timekeeping:true,updated_at:now,notes:[intern.notes,"Zero-rate timekeeping explicitly confirmed by "+actor.id+" on "+now].filter(Boolean).join("\n")}).eq("id",intern.id).eq("updated_at",intern.updated_at).select("id").maybeSingle();
  if(saveError||!saved) bounce(back,"error","Configuration could not be saved. Refresh and retry.");
  revalidatePath(back);
  revalidatePath("/manager/intern-hours");
  revalidatePath("/intern/time");
  bounce(back,"ok","Unpaid timekeeping configured at $0.00/hr. The ledger activates when the linked intern signs in.");
}
