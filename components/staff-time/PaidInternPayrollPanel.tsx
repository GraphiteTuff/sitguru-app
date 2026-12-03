import Link from "next/link";
import { submitPaidInternPeriod } from "@/lib/staff-time/paid-intern-actions";
import type { PaidInternPayroll } from "@/lib/staff-time/paid-intern";
import { formatPeriodLabel } from "@/lib/staff-time/periods";
import { formatHours, formatUsdFromCents } from "@/lib/staff-time/money";
import { paymentStatusLabel } from "@/lib/staff-time/status";
import StatusChip from "@/components/staff-time/StatusChip";

export default function PaidInternPayrollPanel({ data, adminView = false }: { data: PaidInternPayroll; adminView?: boolean }) {
  return <section id="my-payments" className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-xs font-black uppercase tracking-wide text-emerald-800">Paid internship · Compensation</p>
        <h2 className="text-xl font-black text-slate-950">My Payments &amp; Hours</h2>
        <p className="mt-1 text-sm text-slate-600">Submit completed work by calendar pay period. Academic credit and grades are separate.</p>
      </div>
      <div className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-900">
        <p className="text-xs font-semibold">Current hourly rate</p>
        <p className="text-xl font-black">{data.currentRateCents == null ? "Not set" : formatUsdFromCents(data.currentRateCents)}</p>
        <p className="text-xs font-semibold capitalize">{data.engagement.paymentCadence} pay</p>
      </div>
    </div>
    {!data.eligible ? <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-950">HR must confirm contractor payment eligibility. Recorded hours remain available; no bank payment is initiated here. If classified as an employee, use the appropriate payroll workflow.</p> : null}
    {adminView ? <div className="flex flex-wrap gap-2">
      <Link className="rounded-xl bg-[#0D5C3A] px-4 py-3 text-sm font-black !text-white" href={"/admin/hr/people/payments?person="+encodeURIComponent(data.engagement.userId)}>Review &amp; Approve Hours</Link>
      <Link className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-black text-slate-900" href={"/admin/hr/onboarding?person="+encodeURIComponent(data.engagement.userId)}>HR compensation setup</Link>
    </div> : null}
    {data.periods.length === 0 ? <p className="text-sm text-slate-600">No payment periods yet. Log completed work below.</p> : null}
    {data.periods.map(p => <article id={p.id ? "period-"+p.id : undefined} key={p.start} className="scroll-mt-28 rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-black text-slate-950">{formatPeriodLabel({start:p.start,end:p.end})}</p>
          <p className="text-sm font-semibold text-slate-700">{formatHours(p.hours)} hrs · {p.missingRate && ["draft","needs_correction"].includes(p.status) ? "Rate needs review" : formatUsdFromCents(p.amountCents)}</p></div>
        <StatusChip status={p.status} label={paymentStatusLabel(p.status)}/>
      </div>
      {p.submittedAt ? <p className="mt-1 text-xs text-slate-600">Submitted {p.submittedAt.slice(0,10)}</p> : null}
      {p.approvedAt ? <p className="mt-1 text-xs text-emerald-800">Approved {p.approvedAt.slice(0,10)}</p> : null}
      {p.paidAt ? <p className="mt-1 text-xs text-emerald-800">Recorded paid {p.paidAt.slice(0,10)}</p> : null}
      {p.running ? <p className="mt-2 text-sm font-semibold text-amber-900">An unfinished timer needs correction before this period can be submitted.</p> : null}
      {p.outsideDates ? <p className="mt-2 text-sm text-amber-900">Some work dates are outside the HR engagement dates. Contact HR.</p> : null}
      {p.lateEntries ? <p className="mt-2 text-sm text-amber-900">Hours were added or changed after submission. Contact HR for reconciliation; do not submit twice.</p> : null}
      {p.correctionNote ? <p className="mt-2 text-sm text-amber-900">Correction requested: {p.correctionNote}</p> : null}
      {!adminView && p.canSubmit ? <form action={submitPaidInternPeriod} className="mt-3 grid gap-2">
        <input type="hidden" name="periodStart" value={p.start}/>
        <label className="flex gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" name="confirmHours" value="yes" required/>I confirm the completed work hours for this pay period are accurate.</label>
        <button className="min-h-11 rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white">Submit hours for payment review</button>
      </form> : null}
    </article>)}
  </section>;
}
