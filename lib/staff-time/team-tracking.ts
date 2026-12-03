import { supabaseAdmin } from "@/lib/supabase/admin";
import { mapEngagement, mapPeriod, mapTimeEntry } from "@/lib/staff-time/mappers";
import { listCompensationRates } from "@/lib/staff-time/engagement";
import { loadPaidInternPayroll } from "@/lib/staff-time/paid-intern";
import { calculatePeriodTotals, currentRate } from "@/lib/staff-time/rates";
import type { StaffTimeEntry } from "@/lib/staff-time/types";

type DraftPeriod = {
  start: string; end: string; hours: number; amountCents: number;
  entries: StaffTimeEntry[]; running: boolean; missingRate: boolean;
  outsideDates: boolean;
};

/** Financial administrators only. Reads source drafts; never creates payment periods or approves hours. */
export async function loadPaidTeamTracking(person?: string) {
  const query = supabaseAdmin.from("staff_engagements").select("*").eq("status","active").order("display_name",{ascending:true});
  if(person) query.eq("user_id",person);
  const {data:rows,error} = await query;
  if(error) throw new Error("Paid team engagements could not be loaded.");
  const engagements = (rows||[]).map(row=>mapEngagement(row as Record<string,unknown>));
  const today = new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  return Promise.all(engagements.map(async engagement=>{
    const [{data:intern,error:internError},rates] = await Promise.all([
      supabaseAdmin.from("internship_interns").select("id").eq("user_id",engagement.userId).maybeSingle(),
      listCompensationRates(engagement.id),
    ]);
    if(internError) throw new Error("Could not verify paid team role.");
    const rate = currentRate(rates,today);
    let drafts: DraftPeriod[]=[];
    let latePeriods: {start:string;end:string;id:string|null}[]=[];
    if(intern){
      const payroll=await loadPaidInternPayroll(engagement.userId,String(intern.id));
      if(!payroll) throw new Error("Could not load active paid-intern engagement.");
      drafts=payroll.periods.filter(p=>p.status==="draft"&&(p.hours>0||p.running)).map(p=>({
        start:p.start,end:p.end,hours:p.hours,amountCents:p.amountCents,entries:p.entries,running:p.running,missingRate:p.missingRate,outsideDates:p.outsideDates,
      }));
      latePeriods=payroll.periods.filter(p=>p.lateEntries).map(p=>({start:p.start,end:p.end,id:p.id}));
    }else{
      // Only draft ledger records are included; submitted and later records use the same canonical queue as Ava.
      for(let offset=0;;offset+=200){
        const {data:periodRows,error:periodError}=await supabaseAdmin.from("staff_payment_periods").select("*")
          .eq("engagement_id",engagement.id).eq("status","draft").order("period_start",{ascending:false}).order("id",{ascending:true}).range(offset,offset+199);
        if(periodError) throw new Error("Draft payment periods could not be loaded.");
        for(const row of periodRows||[]){
          const period=mapPeriod(row as Record<string,unknown>);
          const entries:StaffTimeEntry[]=[];
          for(let entryOffset=0;;entryOffset+=200){
            const {data:entryRows,error:entryError}=await supabaseAdmin.from("staff_time_entries").select("*")
              .eq("payment_period_id",period.id).eq("engagement_id",engagement.id).order("worked_on",{ascending:false}).order("id",{ascending:true}).range(entryOffset,entryOffset+199);
            if(entryError) throw new Error("Draft time entries could not be loaded.");
            entries.push(...(entryRows||[]).map(entry=>mapTimeEntry(entry as Record<string,unknown>)));
            if((entryRows||[]).length<200) break;
          }
          const running=entries.some(e=>Boolean(e.timerStartedAt&&!e.timerStoppedAt));
          const completed=entries.filter(e=>!(e.timerStartedAt&&!e.timerStoppedAt));
          const totals=calculatePeriodTotals(completed,rates);
          if(totals.totalHours>0||running) drafts.push({start:period.periodStart,end:period.periodEnd,hours:totals.totalHours,amountCents:totals.amountCents,entries,running,missingRate:totals.missingRateDates.length>0,outsideDates:completed.some(e=>Boolean((engagement.startOn&&e.workedOn<engagement.startOn)||(engagement.endOn&&e.workedOn>engagement.endOn)))});
        }
        if((periodRows||[]).length<200) break;
      }
    }
    return {engagement:{id:engagement.id,userId:engagement.userId,displayName:engagement.displayName,title:engagement.title,classification:engagement.employmentClassification,cadence:engagement.paymentCadence},isIntern:Boolean(intern),rateCents:rate?.hourlyRateCents??null,drafts,latePeriods};
  }));
}
export type PaidTeamTracking = Awaited<ReturnType<typeof loadPaidTeamTracking>>;
