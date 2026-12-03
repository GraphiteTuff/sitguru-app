import { supabaseAdmin } from "@/lib/supabase/admin";
import { mapEngagement, mapPeriod } from "@/lib/staff-time/mappers";
import { listCompensationRates } from "@/lib/staff-time/engagement";
import { rateForWorkDate, currentRate } from "@/lib/staff-time/rates";
import { paymentPeriodContaining } from "@/lib/staff-time/periods";

const completedStatuses = new Set(["draft", "returned", "submitted", "manager_recommended", "founder_approved", "locked"]);

export async function loadPaidInternPayroll(userId: string, internId: string) {
  // Call only after checking self-ownership or privileged HR authorization.
  const { data: row, error } = await supabaseAdmin.from("staff_engagements")
    .select("*").eq("user_id", userId).eq("status", "active").maybeSingle();
  if (error) throw new Error("Could not load paid engagement");
  if (!row) return null;
  const engagement = mapEngagement(row as Record<string, unknown>);
  const [{ data: source, error: sourceError }, { data: periods, error: periodError }, rates, { data: copies, error: copyError }] = await Promise.all([
    supabaseAdmin.from("timekeeper_entries").select("id,worked_on,duration_hours,status,timer_active")
      .eq("owner_user_id", userId).eq("intern_id", internId).eq("subject_kind", "intern"),
    supabaseAdmin.from("staff_payment_periods").select("*").eq("engagement_id", engagement.id),
    listCompensationRates(engagement.id),
    supabaseAdmin.from("staff_time_entries").select("id,payment_period_id,hours,worked_on").eq("engagement_id", engagement.id),
  ]);
  if (sourceError || periodError || copyError) throw new Error("Could not load paid intern hours");
  const today = new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const current = currentRate(rates, today);
  const mapped = (periods || []).map((item) => mapPeriod(item as Record<string, unknown>));
  const byStart = new Map(mapped.map((p) => [p.periodStart, p]));
  const copied = new Map((copies || []).map((item) => [String(item.id),item]));
  type Group = { start: string; end: string; hours: number; running: boolean; missingRate: boolean; outsideDates: boolean; uncopied: number; rateGroups: Map<string, { hours: number; cents: number }> };
  const groups = new Map<string, Group>();
  const groupFor = (start: string, end: string): Group => {
    const existing = groups.get(start);
    if (existing) return existing;
    const group = { start, end, hours: 0, running: false, missingRate: false, outsideDates: false, uncopied: 0, rateGroups: new Map<string, { hours: number; cents: number }>() };
    groups.set(start, group);
    return group;
  };
  for (const p of mapped) groupFor(p.periodStart, p.periodEnd);
  for (const item of source || []) {
    const workedOn = String(item.worked_on);
    if (workedOn > today) continue;
    const { start, end } = paymentPeriodContaining(workedOn, engagement.periodAnchorOn, engagement.paymentCadence);
    const group = groupFor(start, end);
    if (item.timer_active || item.status === "running") { group.running = true; continue; }
    const hours = Math.round(Number(item.duration_hours) * 100);
    if (hours <= 0 || !completedStatuses.has(String(item.status))) continue;
    group.hours += hours;
    const snapshot = copied.get(String(item.id));
    if (!snapshot || Number(snapshot.hours) !== Number(item.duration_hours) || String(snapshot.worked_on) !== workedOn) group.uncopied += 1;
    if ((engagement.startOn && workedOn < engagement.startOn) || (engagement.endOn && workedOn > engagement.endOn)) group.outsideDates = true;
    const rate = rateForWorkDate(rates, workedOn);
    if (!rate || rate.hourlyRateCents <= 0) { group.missingRate = true; continue; }
    const rateGroup = group.rateGroups.get(rate.id) || { hours: 0, cents: rate.hourlyRateCents };
    rateGroup.hours += hours;
    group.rateGroups.set(rate.id, rateGroup);
  }
  const eligible = engagement.employmentClassification === "contractor" && engagement.currency === "USD" && ["weekly", "biweekly"].includes(engagement.paymentCadence);
  return {
    engagement,
    currentRateCents: current?.hourlyRateCents ?? null,
    eligible,
    periods: [...groups.values()].sort((a,b) => b.start.localeCompare(a.start)).map((group) => {
      const period = byStart.get(group.start);
      const status = period?.status || "draft";
      const editable = ["draft","needs_correction"].includes(status);
      return {
        id: period?.id || null, start: group.start, end: group.end, hours: editable ? group.hours / 100 : period?.totalHours || 0,
        amountCents: editable ? [...group.rateGroups.values()].reduce((sum, r) => sum + Math.round(r.hours * r.cents / 100), 0) : period?.amountCents || 0,
        status, running: group.running, missingRate: group.missingRate, outsideDates: group.outsideDates,
        lateEntries: !editable && group.uncopied > 0,
        correctionNote: period?.correctionNote || "", paidAt: period?.paidAt || null, approvedAt: period?.approvedAt || null, submittedAt: period?.submittedAt || null,
        canSubmit: eligible && editable && group.hours > 0 && !group.running && !group.missingRate && !group.outsideDates,
      };
    }),
  };
}

export type PaidInternPayroll = NonNullable<Awaited<ReturnType<typeof loadPaidInternPayroll>>>;
