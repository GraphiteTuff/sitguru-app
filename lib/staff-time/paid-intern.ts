import { supabaseAdmin } from "@/lib/supabase/admin";
import { mapEngagement, mapPeriod, mapTimeEntry } from "@/lib/staff-time/mappers";
import { listCompensationRates } from "@/lib/staff-time/engagement";
import { rateForWorkDate, currentRate, weeklyHoursSummary } from "@/lib/staff-time/rates";
import { paymentPeriodContaining, formatPeriodLabel, weekBoundsContaining } from "@/lib/staff-time/periods";
import { formatUsdFromCents } from "@/lib/staff-time/money";
import { listPaymentHistory, annualPaidTotalCents } from "@/lib/staff-time/queries";
import type { MyTimeDashboard, StaffPaymentPeriod, StaffTimeEntry } from "@/lib/staff-time/types";
import { isStaffTimeCategory } from "@/lib/staff-time/categories";

async function readPages<T>(fetchPage:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:unknown}>):Promise<T[]> {
  const rows:T[]=[];
  for(let offset=0;;offset+=200){
    const result=await fetchPage(offset,offset+199);
    if(result.error) throw new Error("Could not load complete paid intern hours");
    rows.push(...(result.data||[]));
    if((result.data||[]).length<200) return rows;
  }
}

const completedStatuses = new Set(["draft", "returned", "submitted", "manager_recommended", "founder_approved", "locked"]);

export async function loadPaidInternPayroll(userId: string, internId: string) {
  // Call only after checking self-ownership, assigned manager scope or privileged HR authorization.
  const { data: row, error } = await supabaseAdmin.from("staff_engagements")
    .select("*").eq("user_id", userId).eq("status", "active").maybeSingle();
  if (error) throw new Error("Could not load paid engagement");
  if (!row || !row.employment_classification) return null;
  const engagement = mapEngagement(row as Record<string, unknown>);
  const [source, periods, rates, copies] = await Promise.all([
    readPages((from,to)=>supabaseAdmin.from("timekeeper_entries").select("id,worked_on,duration_hours,status,timer_active,category_slug,description,started_at,ended_at,created_at,updated_at")
      .eq("owner_user_id",userId).eq("intern_id",internId).eq("subject_kind","intern").order("id",{ascending:true}).range(from,to)),
    readPages((from,to)=>supabaseAdmin.from("staff_payment_periods").select("*").eq("engagement_id",engagement.id).order("id",{ascending:true}).range(from,to)),
    listCompensationRates(engagement.id),
    readPages((from,to)=>supabaseAdmin.from("staff_time_entries").select("*").eq("engagement_id",engagement.id).order("id",{ascending:true}).range(from,to)),
  ]);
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
  const currentRange = paymentPeriodContaining(today, engagement.periodAnchorOn, engagement.paymentCadence);
  groupFor(currentRange.start,currentRange.end);
  for (const p of mapped) groupFor(p.periodStart, p.periodEnd);
  const entriesByStart = new Map<string, StaffTimeEntry[]>();
  const loggedEntries: StaffTimeEntry[] = [];
  for (const item of source || []) {
    const workedOn = String(item.worked_on);
    if (workedOn > today) continue;
    const { start, end } = paymentPeriodContaining(workedOn, engagement.periodAnchorOn, engagement.paymentCadence);
    const group = groupFor(start, end);
    const running = Boolean(item.timer_active) || item.status === "running";
    const hours = Math.round(Number(item.duration_hours) * 100);
    if (!running && (hours <= 0 || !completedStatuses.has(String(item.status)))) continue;
    const category = String(item.category_slug || "");
    const categoryCandidate = category === "content-social" ? "social_content" : category.replaceAll("-","_");
    const entry: StaffTimeEntry = {
      id: String(item.id), engagementId: engagement.id, userId, paymentPeriodId: byStart.get(start)?.id || null,
      workedOn, hours: running ? 0 : hours / 100, categorySlug: isStaffTimeCategory(categoryCandidate) ? categoryCandidate : "other_approved",
      description: String(item.description || ""), growthInitiativeId: null, status: running ? "running" : String(item.status),
      timerStartedAt: item.started_at || null, timerStoppedAt: item.ended_at || null,
      createdAt: String(item.created_at || ""), updatedAt: String(item.updated_at || ""),
    };
    loggedEntries.push(entry);
    const list = entriesByStart.get(start) || [];
    list.push(entry); entriesByStart.set(start,list);
    if (running) { group.running = true; continue; }
    group.hours += hours;
    const snapshot = copied.get(String(item.id));
    if (!snapshot || Number(snapshot.hours) !== Number(item.duration_hours) || String(snapshot.worked_on) !== workedOn) group.uncopied += 1;
    if ((engagement.startOn && workedOn < engagement.startOn) || (engagement.endOn && workedOn > engagement.endOn)) group.outsideDates = true;
    const rate = rateForWorkDate(rates, workedOn);
    if (!rate || (engagement.employmentClassification === "unpaid_intern" ? rate.hourlyRateCents !== 0 : rate.hourlyRateCents <= 0)) { group.missingRate = true; continue; }
    const rateGroup = group.rateGroups.get(rate.id) || { hours: 0, cents: rate.hourlyRateCents };
    rateGroup.hours += hours;
    group.rateGroups.set(rate.id, rateGroup);
  }
  const eligible = ["contractor","unpaid_intern"].includes(engagement.employmentClassification) && engagement.currency === "USD" && ["weekly", "biweekly"].includes(engagement.paymentCadence);
  const periodsView = [...groups.values()].sort((a,b) => b.start.localeCompare(a.start)).map((group) => {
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
        entries: (editable ? entriesByStart.get(group.start) || [] : (copies || []).filter(row => String(row.payment_period_id) === period?.id).map(row => mapTimeEntry(row as Record<string,unknown>))).sort((a,b) => b.workedOn.localeCompare(a.workedOn)),
      };
    });
  // Presentation-only draft IDs never enter the existing staff mutation actions.
  const displayPeriods: StaffPaymentPeriod[] = periodsView.map(p => ({
    id: p.id || "unsubmitted-"+p.start, engagementId: engagement.id, periodStart:p.start,periodEnd:p.end,
    totalHours:p.hours,amountCents:p.amountCents,status:p.status,currency:engagement.currency,
    submittedAt:p.submittedAt,approvedAt:p.approvedAt,paidAt:p.paidAt,readyAt:null,needsCorrectionAt:null,
    correctionNote:p.correctionNote,updatedAt:"",
  }));
  const currentPeriod = displayPeriods.find(p => p.periodStart === currentRange.start)!;
  const [paymentHistory, annualPaidCents] = engagement.employmentClassification !== "contractor" ? [[], 0] as const : await Promise.all([listPaymentHistory(engagement.id),annualPaidTotalCents(engagement.id,Number(today.slice(0,4)))]);
  const week = weekBoundsContaining(today);
  const weekSummary = weeklyHoursSummary(loggedEntries.filter(e => e.workedOn>=week.start && e.workedOn<=week.end),engagement.expectedWeeklyMinHours,engagement.expectedWeeklyMaxHours);
  const dashboard: MyTimeDashboard = {
    engagement:{...engagement,notes:""},currentRateCents:current?.hourlyRateCents || 0,
    currentRateLabel:current ? formatUsdFromCents(current.hourlyRateCents)+"/hr" : "Rate not set",
    week:{weekStart:week.start,weekEnd:week.end,expectedMin:engagement.expectedWeeklyMinHours,expectedMax:engagement.expectedWeeklyMaxHours,...weekSummary},
    period:currentPeriod,periodLabel:formatPeriodLabel(currentRange),
    entries:periodsView.find(p=>p.start===currentRange.start)?.entries || [],recentPeriods:displayPeriods,
    estimatedPaymentLabel:formatUsdFromCents(currentPeriod.amountCents),
    payments:paymentHistory.filter(p=>p.status==="paid").map(p=>({...p,notes:"",externalReference:""})),
    annualPaidCents,annualPaidLabel:formatUsdFromCents(annualPaidCents),
    w9StatusLabel:engagement.w9Status==="received" ? "Received" : engagement.w9Status==="not_applicable" ? "Not applicable" : "Not on file",
  };
  return {engagement,currentRateCents:current?.hourlyRateCents ?? null,eligible,periods:periodsView,dashboard};
}

export type PaidInternPayroll = NonNullable<Awaited<ReturnType<typeof loadPaidInternPayroll>>>;
