import Link from "next/link";
import { submitPaidInternPeriod } from "@/lib/staff-time/paid-intern-actions";
import type { PaidInternPayroll } from "@/lib/staff-time/paid-intern";
import { formatHours, formatUsdFromCents } from "@/lib/staff-time/money";
import { staffCategoryLabel } from "@/lib/staff-time/categories";
import MyTimePanel from "@/components/staff-time/MyTimePanel";

export default function PaidInternPayrollPanel({ data, adminView = false }: { data: PaidInternPayroll; adminView?: boolean }) {
  if (!adminView && data.engagement.employmentClassification !== "contractor") {
    return <section className="space-y-3 rounded-3xl border border-sky-200 bg-white p-5 text-slate-900">
      <h2 className="text-xl font-black">Academic timesheets</h2>
      <p>Log your hours below. Confirm each completed period for manager review.</p>
      {data.periods.map(p => <article key={p.start} id={p.id ? "period-"+p.id : undefined} className="rounded-2xl bg-sky-50 p-4">
        <h3 className="font-bold">{p.start} – {p.end} · {formatHours(p.hours)} hrs</h3>
        <p>{p.running ? "Finish your timer first." : p.lateEntries || p.outsideDates || p.missingRate ? "Contact your supervisor to reconcile these hours." : p.status === "paid" ? "Completed" : p.status.replaceAll("_", " ")}</p>
        {p.status === "needs_correction" && p.correctionNote ? <p className="mt-1 text-sm font-semibold text-amber-900">{p.correctionNote}</p> : null}
        <details><summary className="cursor-pointer py-2 font-semibold">Review entries</summary>
          {p.entries.map(e => <p key={e.id}>{e.workedOn} · {formatHours(e.hours)} hrs · {e.description}</p>)}
        </details>
        {p.canSubmit && <form action={submitPaidInternPeriod} className="grid gap-3">
          <input type="hidden" name="periodStart" value={p.start}/>
          <label><input type="checkbox" name="confirmHours" value="yes" required/> I confirm these hours are accurate.</label>
          <button className="min-h-11 rounded-xl bg-emerald-800 font-bold !text-white">Submit hours for review</button>
        </form>}
      </article>)}
    </section>;
  }
  const adminHref = "/admin/hr/people/payments?person="+encodeURIComponent(data.engagement.userId);
  const setupHref = "/admin/hr/onboarding?person="+encodeURIComponent(data.engagement.userId);
  const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-2xl px-4 text-sm font-black";
  const periodExtras = Object.fromEntries(data.periods.map(p => [p.id || "unsubmitted-"+p.start, (
    <div key={p.start} className="space-y-2">
      {p.running ? <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950">An unfinished timer needs correction before this period can be submitted.</p> : null}
      {p.missingRate ? <p className="text-sm font-semibold text-amber-900">Some work dates need an effective pay rate. Estimated pay may be incomplete.</p> : null}
      {p.outsideDates ? <p className="text-sm font-semibold text-amber-900">Some work dates are outside the engagement dates. Contact HR.</p> : null}
      {p.lateEntries ? <p className="text-sm font-semibold text-amber-900">Hours changed or were added after submission. HR must reconcile the difference; do not submit twice.</p> : null}
      {p.start !== data.dashboard.period.periodStart && p.entries.length ? <details className="rounded-xl border border-slate-200 p-3">
        <summary className="cursor-pointer text-sm font-black text-slate-800">Review {p.entries.length} time entries</summary>
        <ul className="mt-2 divide-y divide-slate-100">{p.entries.map(entry => <li key={entry.id} className="py-2 text-xs text-slate-700">
          <strong>{entry.workedOn} · {formatHours(entry.hours)} hrs · {staffCategoryLabel(entry.categorySlug)}</strong>
          <span className="ml-2 capitalize text-slate-500">{entry.status.replaceAll("_"," ")}</span><p className="mt-1">{entry.description}</p>
        </li>)}</ul>
      </details> : null}
      {!adminView && p.canSubmit ? <form action={submitPaidInternPeriod} className="grid gap-2 rounded-xl bg-emerald-50 p-3">
        <input type="hidden" name="periodStart" value={p.start}/>
        <label className="flex gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" name="confirmHours" value="yes" required/>I confirm the completed work hours for this pay period are accurate.</label>
        <button className={buttonClass+" bg-[#0D5C3A] !text-white"}>Submit Hours for Manager Review · {formatUsdFromCents(p.amountCents)}</button>
      </form> : null}
      {adminView && p.status !== "draft" && p.id ? <Link href={adminHref+"#period-"+p.id} className="inline-flex text-sm font-black text-emerald-800 underline">Open in Hours &amp; Payments →</Link> : null}
    </div>
  )]));
  return <section id="my-payments" className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4">
      <div><p className="text-xs font-black uppercase tracking-wide text-emerald-800">{data.engagement.employmentClassification==="unpaid_intern"?"Unpaid internship · Hours":"Paid internship · Compensation"}</p>
      <h2 className="text-2xl font-black text-slate-950">My Payments &amp; Hours</h2>
      <p className="text-sm text-slate-600">Your manager reviews weekly hours first; Admin finalizes them.</p></div>
      <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-black text-emerald-900">{data.currentRateCents == null ? "Rate not set" : formatUsdFromCents(data.currentRateCents)+"/hr"} · {data.engagement.paymentCadence} pay</p>
    </div>
    {!data.eligible ? <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-950">HR must confirm the applicable worker classification before contractor payments can be submitted. Recorded hours remain visible. Employee compensation requires the appropriate payroll process.</p> : null}
    <MyTimePanel data={data.dashboard} initiatives={[]} readOnly showAllPeriods periodExtras={periodExtras} quickActions={
      adminView ? <>
        <Link href={adminHref} className={buttonClass+" bg-[#0D5C3A] !text-white"}>Review &amp; Approve Hours</Link>
        <Link href="/admin/hr/people/payments" className={buttonClass+" border border-emerald-200 text-emerald-900"}>All Team Hours &amp; Payments</Link>
        <Link href={setupHref} className={buttonClass+" border border-slate-200 text-slate-900"}>HR compensation setup</Link>
      </> : <>
        <Link href="#recent-hours" className={buttonClass+" bg-[#0D5C3A] !text-white"}>Log Hours / Work Timer</Link>
        <Link href="#my-payments" className={buttonClass+" border border-emerald-200 text-emerald-900"}>My Payments</Link>
        <p className="text-xs text-slate-600">Use the internship time tools below. Submit completed weekly periods here for your manager’s review.</p>
      </>
    }/>
  </section>;
}
