import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/admin/access";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { internshipActorKind } from "@/lib/internship/manager-access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { loadPaidInternPayroll } from "@/lib/staff-time/paid-intern";
import { formatHours, formatUsdFromCents } from "@/lib/staff-time/money";
import { formatPeriodLabel } from "@/lib/staff-time/periods";
import { paymentStatusLabel } from "@/lib/staff-time/status";
import { GrowthPageFrame, GrowthCard } from "@/components/admin/growth/GrowthPageFrame";
import PersonFace from "@/components/portal/PersonFace";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value || "";
}

/** This initial desk is deliberately read-only. Never grant a manager finance actions. */
export default async function ManagerInternHoursPage({ searchParams }: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("manager");
  if (!access.ok) return access.ui;
  const actor = await getAdminIdentity();
  if (!actor || internshipActorKind({ role: actor.role, isSuperUser: actor.isSuperUser }) !== "manager") redirect("/manager");
  const { data: eligibility, error: eligibilityError } = await supabaseAdmin.from("internship_staff_eligibility")
    .select("can_manage_interns").eq("user_id",actor.id).maybeSingle();
  if (eligibilityError || !eligibility?.can_manage_interns) redirect("/manager");
  const params = searchParams ? await searchParams : {};
  const person = first(params.person);
  const { data: interns, error } = await supabaseAdmin.from("internship_interns")
    .select("id,user_id,full_name,preferred_name,avatar_url,status,portal_enabled")
    .eq("manager_user_id",actor.id).order("full_name");
  if (error) throw new Error("Assigned interns could not be loaded.");
  const roster = interns || [];
  const members = await Promise.all(roster.filter(intern=>!person || intern.id===person).map(async intern=>{
    const payroll = intern.user_id ? await loadPaidInternPayroll(String(intern.user_id),String(intern.id)) : null;
    const entries: { id: string; worked_on: string; duration_hours: number; status: string; description: string; timer_active: boolean }[] = [];
    if (!payroll) {
      for (let offset=0;;offset+=200) {
        const {data:rows,error:readError}=await supabaseAdmin.from("timekeeper_entries")
          .select("id,worked_on,duration_hours,status,description,timer_active")
          .eq("intern_id",intern.id).eq("subject_kind","intern")
          .order("worked_on",{ascending:false}).order("id").range(offset,offset+199);
        if(readError) throw new Error("Assigned intern hours could not be loaded.");
        for(const row of rows || []) entries.push({id:String(row.id),worked_on:String(row.worked_on),duration_hours:Number(row.duration_hours),status:String(row.status),description:String(row.description||""),timer_active:Boolean(row.timer_active)});
        if((rows||[]).length<200) break;
      }
    }
    return {intern,payroll,entries};
  }));
  const periods=members.flatMap(member=>member.payroll?.periods||[]);
  const draftHours=periods.filter(p=>p.status==="draft").reduce((sum,p)=>sum+p.hours,0)+members.flatMap(m=>m.entries).filter(e=>e.status==="draft"&&!e.timer_active).reduce((sum,e)=>sum+e.duration_hours,0);
  const submitted=periods.filter(p=>p.status==="submitted").length;
  const paid=periods.filter(p=>p.status==="paid").length;
  return <GrowthPageFrame variant="desk" kicker="Manager Portal · Team Management" title="Intern Hours & Approvals"
    detail="Review your assigned interns' recorded hours and payment history. Final approval and recording confirmed payments remain in Admin HQ."
    action={<Link href="/intern/manage" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-black text-[#0F2744]">Intern Team</Link>}>
    <GrowthCard>
      <form action="/manager/intern-hours" method="get" className="flex flex-wrap items-center gap-2">
        <label htmlFor="intern-person-filter" className="text-sm font-black">Team member</label>
        <select id="intern-person-filter" name="person" defaultValue={person} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm">
          <option value="">All assigned interns</option>
          {roster.map(i=><option key={i.id} value={i.id}>{i.preferred_name||i.full_name}</option>)}
        </select>
        <button className="min-h-11 rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white">View</button>
      </form>
    </GrowthCard>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Intern time totals">
      {[{label:"Assigned interns",value:roster.length,tone:"bg-blue-50 border-blue-200 text-blue-950"},{label:"Draft hours",value:formatHours(draftHours),tone:"bg-violet-50 border-violet-200 text-violet-950"},{label:"Submitted pay periods",value:submitted,tone:"bg-amber-50 border-amber-200 text-amber-950"},{label:"Recorded paid periods",value:paid,tone:"bg-emerald-50 border-emerald-200 text-emerald-950"}].map(card=><div key={card.label} className={"rounded-2xl border p-4 "+card.tone}><p className="text-xs font-black uppercase tracking-wide">{card.label}</p><p className="mt-2 text-3xl font-black tabular-nums">{card.value}</p></div>)}
    </section>
    <GrowthCard>
      <h2 className="text-lg font-black text-[#0F2744]">Team hours &amp; weekly periods</h2>
      <p className="mt-1 text-sm font-semibold text-slate-600">Payment review is read-only here until the two-step approval workflow is enabled. Academic weekly reviews remain available in Intern Team.</p>
      <div className="mt-4 space-y-3">{members.map(({intern,payroll,entries})=>{
        const name=String(intern.preferred_name||intern.full_name);
        return <article key={intern.id} className="rounded-2xl border border-slate-200 p-4">
          <div className="flex items-center gap-3"><PersonFace name={name} src={String(intern.avatar_url||"")} size="lg"/><div><h3 className="font-black text-[#0F2744]">{name}</h3><p className="text-xs font-semibold text-slate-600">{String(intern.status).replaceAll("_"," ")} · {payroll?.currentRateCents!=null?formatUsdFromCents(payroll.currentRateCents)+"/hr":"Rate not configured in staff ledger"}</p></div></div>
          {!intern.user_id?<p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-950">Account not linked yet.</p>:null}
          {payroll ? <div className="mt-3 space-y-2">{payroll.periods.filter(p=>p.hours>0||p.running||p.status!=="draft").map(p=><details key={p.start} className="rounded-xl border border-slate-200 p-3">
            <summary className="cursor-pointer text-sm font-black">{formatPeriodLabel({start:p.start,end:p.end})} · {formatHours(p.hours)} hrs · {formatUsdFromCents(p.amountCents)} · {paymentStatusLabel(p.status)}</summary>
            {p.running?<p className="mt-2 text-xs font-bold text-amber-900">Unfinished timer needs correction.</p>:null}
            {p.lateEntries?<p className="mt-2 text-xs font-bold text-amber-900">New or changed hours require Admin reconciliation.</p>:null}
            <ul className="mt-2 divide-y divide-slate-100">{p.entries.map(e=><li key={e.id} className="py-2 text-xs"><strong>{e.workedOn} · {formatHours(e.hours)} hrs</strong><p>{e.description}</p></li>)}</ul>
          </details>)}</div>:<div className="mt-3 space-y-2">
            {entries.length?entries.map(e=><div key={e.id} className="rounded-xl border border-slate-200 p-3 text-xs"><strong>{e.worked_on} · {formatHours(e.duration_hours)} hrs · {e.status.replaceAll("_"," ")}</strong><p>{e.description}</p>{e.timer_active?<p className="font-bold text-amber-900">Timer active</p>:null}</div>):<p className="text-sm text-slate-600">No recorded hours.</p>}
          </div>}
          <Link className="mt-3 inline-block text-sm font-black text-blue-700" href="/intern/manage">Open academic weekly reviews →</Link>
        </article>;
      })}{!members.length?<p className="text-sm text-slate-600">No assigned interns match this selection.</p>:null}</div>
    </GrowthCard>
  </GrowthPageFrame>;
}
