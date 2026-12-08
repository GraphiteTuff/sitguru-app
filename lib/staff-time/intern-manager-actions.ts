"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAdminIdentity } from "@/lib/admin/access";
import { internshipActorKind } from "@/lib/internship/manager-access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { mapEngagement } from "@/lib/staff-time/mappers";
import { formatHours, formatUsdFromCents } from "@/lib/staff-time/money";
import { publishStaffTimeEvent, SITGURU_DOMAIN_EVENTS } from "@/lib/realtime/publish-staff-time";
import { publishLiveSignals, stableEventId } from "@/lib/realtime/publish-live-signal";

const desk="/manager/intern-hours";
function bounce(kind:"ok"|"error",message:string):never {
  redirect(desk+"?"+new URLSearchParams({[kind]:message}).toString());
}

export async function reviewAssignedInternPeriod(formData:FormData) {
  const actor=await getAdminIdentity();
  if (!actor || internshipActorKind({role:actor.role,isSuperUser:actor.isSuperUser})!=="manager") redirect("/manager");
  const periodId=String(formData.get("periodId")||"");
  const submittedAt=String(formData.get("submittedAt")||"");
  const action=String(formData.get("action")||"");
  const note=String(formData.get("note")||"").trim();
  if(!/^[0-9a-f-]{36}$/i.test(periodId)||!submittedAt||!["approve","return"].includes(action)||(action==="return"&&note.length<4)) bounce("error","Choose a submitted timesheet and enter a correction reason if needed.");
  const {data,error}=await supabaseAdmin.rpc("staff_time_manager_review_period",{p_period_id:periodId,p_actor_id:actor.id,p_expected_submission:submittedAt,p_action:action,p_note:note});
  if(error||data!==true) bounce("error","Review could not be saved. Verify this is an unchanged submission from your assigned intern.");
  try {
    const {data:period}=await supabaseAdmin.from("staff_payment_periods").select("id,engagement_id,total_hours,amount_cents,updated_at").eq("id",periodId).single();
    if(period) {
      const {data:row}=await supabaseAdmin.from("staff_engagements").select("*").eq("id",period.engagement_id).single();
      if(row) {
        const engagement=mapEngagement(row as Record<string,unknown>);
        if(action==="approve"){
          await publishStaffTimeEvent({engagement,eventType:SITGURU_DOMAIN_EVENTS.TIME_PERIOD_SUBMITTED,resourceType:"staff_payment_periods",resourceId:periodId,scope:"payments",actorUserId:actor.id,resourceVersion:String(period.updated_at),notify:true,notifyTitle:"Manager-approved hours ready for final review",notifyBody:engagement.displayName+" · "+formatHours(Number(period.total_hours))+" hours · "+formatUsdFromCents(Number(period.amount_cents)),notifyHref:"/admin/hr/people/payments?person="+encodeURIComponent(engagement.userId)+"#period-"+periodId});
        }
        await publishLiveSignals({eventType:action==="approve"?"time.period.manager_approved":"time.period.manager_returned",eventId:stableEventId([periodId,action,String(period.updated_at)]),recipientUserIds:[engagement.userId,actor.id],notifyRecipientUserIds:[engagement.userId],actorUserId:actor.id,scope:"payments",resourceType:"staff_payment_periods",resourceId:periodId,notify:true,notifyTitle:action==="approve"?"Your manager approved your hours":"Your manager requested a correction",notifyBody:action==="approve"?"Your hours are awaiting final Admin review.":note,notifyHref:"/intern/time#period-"+periodId,paths:[desk,"/intern/time","/admin/hr/people/payments"]});
      }
    }
  } catch { console.warn("[intern-hours] review saved; notification unavailable"); }
  revalidatePath(desk);
  revalidatePath("/intern/time");
  revalidatePath("/admin/hr/people/payments");
  bounce("ok",action==="approve"?"Manager approved. Sent to Admin HQ for final review.":"Returned to intern for correction.");
}
