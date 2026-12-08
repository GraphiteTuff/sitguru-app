"use client";

import {
  approvePaymentPeriod,
  recordStaffPaymentPaid,
  returnPaymentPeriod,
} from "@/lib/staff-time/actions";
import { formatHours, formatUsdFromCents } from "@/lib/staff-time/money";
import { staffCategoryLabel } from "@/lib/staff-time/categories";
import { paymentStatusLabel } from "@/lib/staff-time/status";
import type { StaffEngagement, StaffPaymentPeriod, StaffTimeEntry, StaffPaymentRecord } from "@/lib/staff-time/types";
import StatusChip from "@/components/staff-time/StatusChip";
import PersonFace, { InternName } from "@/components/portal/PersonFace";
import { GrowthCard } from "@/components/admin/growth/GrowthPageFrame";
import { formatPeriodLabel } from "@/lib/staff-time/periods";

export type QueueItem = {
  period: StaffPaymentPeriod;
  engagement: StaffEngagement;
  statusLabel: string;
  entries?: StaffTimeEntry[];
  payment?: StaffPaymentRecord | null;
  recoveredByAdmin?: boolean;
  isIntern?: boolean;
};

export default function AdminPaymentQueue({
  items,
  notice,
  mode = "all",
  canAct = true,
  avatars = {},
}: {
  items: QueueItem[];
  notice?: { kind: "ok" | "error"; message: string } | null;
  /** hours = approvals only; payments = ACH recording only; all = both */
  mode?: "all" | "hours" | "payments";
  canAct?: boolean;
  avatars?: Record<string,string>;
}) {
  const ready = items.filter((item) =>
    ["approved", "ready_for_payment", "processing"].includes(item.period.status),
  );
  const submitted = items.filter((item) => ["submitted","manager_approved"].includes(item.period.status));
  const finalized = items.filter((item) => item.period.status === "finalized");
  const corrections = items.filter((item) => item.period.status === "needs_correction");
  const paidPeriods = items.filter((item) => item.period.status === "paid");
  const showHours = mode === "all" || mode === "hours";
  const showPayments = mode === "all" || mode === "payments";

  return (
    <div className="space-y-4">
      {notice ? (
        <p
          className={`rounded-2xl px-4 py-3 text-sm font-bold ${
            notice.kind === "ok"
              ? "bg-emerald-50 text-emerald-950"
              : "bg-rose-50 text-rose-950"
          }`}
        >
          {notice.message}
        </p>
      ) : null}

      <div id="approvals" className="scroll-mt-28" />
      {showHours ? (
      <GrowthCard>
        <h2 className="text-lg font-black text-slate-950">Team Hours Approvals</h2>
        <p className="mt-1 text-sm font-semibold text-slate-600">
          Staff submissions and intern periods appear here. Interns require assigned-manager approval before Admin finalization.
        </p>
        <div className="mt-4 space-y-3">
          {submitted.map((item) => (
            <article
              id={`period-${item.period.id}`}
              key={item.period.id}
              className="scroll-mt-32 rounded-[1.4rem] border border-amber-100 bg-amber-50/40 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <PersonFace name={item.engagement.displayName} src={avatars[item.engagement.userId]} size="lg" />
                  <div className="min-w-0"><p className="text-lg font-black text-slate-950">
                    {item.engagement.displayName}
                  </p>
                  <p className="text-sm font-semibold text-slate-600">
                    {formatPeriodLabel({
                      start: item.period.periodStart,
                      end: item.period.periodEnd,
                    })}{" "}
                    · {formatHours(item.period.totalHours)} hrs ·{" "}
                    {formatUsdFromCents(item.period.amountCents)}
                  </p></div>
                </div>
                <StatusChip status={item.period.status} label={item.recoveredByAdmin ? "Received for Review" : item.statusLabel} />
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-600">{item.recoveredByAdmin ? "Administratively received" : "Submitted"}: {item.period.submittedAt ? new Date(item.period.submittedAt).toLocaleString("en-US", { timeZone: "America/New_York" }) : "Timestamp unavailable"} · {item.engagement.paymentCadence} cadence</p>
              {item.recoveredByAdmin ? <p className="mt-1 text-xs font-semibold text-amber-900">Previously saved work was administratively received for review at the founder&apos;s request. The original submission wasn&apos;t confirmed by the system; see audit history.</p> : null}
              {item.entries?.length ? <details className="mt-3 rounded-xl border border-amber-200 bg-white/75 p-3"><summary className="cursor-pointer text-sm font-black text-slate-800">Review {item.entries.length} time entries</summary><ul className="mt-2 space-y-2">{item.entries.map((entry) => <li key={entry.id} className="border-t border-slate-200 py-2 text-xs text-slate-700"><strong>{entry.workedOn} · {formatHours(entry.hours)} hrs · {staffCategoryLabel(entry.categorySlug)}</strong><p className="mt-1">{entry.description}</p></li>)}</ul></details> : <p className="mt-2 text-sm font-semibold text-amber-900">No time entry details found. Verify before approving.</p>}
{canAct && (!item.isIntern || item.period.status === "manager_approved") ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <form action={approvePaymentPeriod}>
                  <input type="hidden" name="periodId" value={item.period.id} />
                  <button
                    type="submit"
                    disabled={!item.entries?.length || item.period.totalHours <= 0 || (item.engagement.employmentClassification === "unpaid_intern" ? item.period.amountCents !== 0 : item.period.amountCents <= 0)}
                    title={!item.entries?.length || item.period.totalHours <= 0 || (item.engagement.employmentClassification === "unpaid_intern" ? item.period.amountCents !== 0 : item.period.amountCents <= 0) ? "Verify submitted time entries and an active rate before approval" : "Approve hours for payment"}
                    className="inline-flex min-h-11 items-center rounded-2xl px-4 text-sm font-black !text-white disabled:cursor-not-allowed disabled:opacity-50"
                    style={{ background: "#0D5C3A" }}
                  >
                    {item.engagement.employmentClassification === "unpaid_intern" ? "Finalize Hours" : "Approve"}
                  </button>
                </form>
                <form action={returnPaymentPeriod} className="flex min-w-[16rem] flex-1 flex-wrap gap-2">
                  <input type="hidden" name="periodId" value={item.period.id} />
                  <input
                    name="correctionNote"
                    required
                    placeholder="What needs correction?"
                    className="min-h-11 min-w-[12rem] flex-1 rounded-2xl border border-amber-200 px-3 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-11 items-center rounded-2xl border border-amber-300 px-4 text-sm font-black text-amber-950"
                  >
                    Needs Correction
                  </button>
                </form>
              </div>
              ) : <p className="mt-3 text-xs font-semibold text-slate-500">{item.isIntern && item.period.status === "submitted" ? "Awaiting assigned-manager approval." : "Read-only. Authorized Finance or HR administrators can approve or request corrections."}</p>}
            </article>
          ))}
          {!submitted.length ? (
            <p className="text-sm font-semibold text-slate-500">No submitted periods.</p>
          ) : null}
        </div>
      </GrowthCard>
      ) : null}

      <div id="payment-queue" className="scroll-mt-28" />
      {showPayments ? (
      <GrowthCard>
        <h2 className="text-lg font-black text-slate-950">Approved Payments · Ready to Pay</h2>
        <p className="mt-1 text-sm font-semibold text-slate-600">
          SitGuru calculates the amount. Record Business ACH only after the bank transfer is confirmed. A bank confirmation/reference is required. Approving hours does not send money.
        </p>
        <div className="mt-4 space-y-4">
          {ready.map((item) => (
            <article
              id={`period-${item.period.id}`}
              key={item.period.id}
              className="scroll-mt-32 rounded-[1.4rem] border border-emerald-100 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <PersonFace name={item.engagement.displayName} src={avatars[item.engagement.userId]} size="lg" />
                  <div className="min-w-0"><p className="text-lg font-black text-slate-950">
                    {item.engagement.displayName}
                  </p>
                  <p className="text-sm font-semibold text-slate-600">
                    {formatPeriodLabel({
                      start: item.period.periodStart,
                      end: item.period.periodEnd,
                    })}{" "}
                    · {formatHours(item.period.totalHours)} approved hours ·{" "}
                    {formatUsdFromCents(item.period.amountCents)} · Business ACH
                  </p></div>
                </div>
                <StatusChip
                  status={item.period.status}
                  label={paymentStatusLabel(item.period.status)}
                />
              </div>
              {canAct ? (
              <form action={recordStaffPaymentPaid} className="mt-4 grid gap-3 md:grid-cols-2">
                <input type="hidden" name="periodId" value={item.period.id} />
                <label className="grid gap-1 text-sm font-semibold">
                  Amount
                  <input
                    name="amountDollars"
                    required
                    defaultValue={(item.period.amountCents / 100).toFixed(2)}
                    readOnly
                    title="Approved payable amount; resolve any discrepancy before recording bank settlement"
                    className="min-h-11 rounded-2xl border border-emerald-100 px-3"
                  />
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  Payment Date
                  <input
                    type="date"
                    name="paidOn"
                    required
                    className="min-h-11 rounded-2xl border border-emerald-100 px-3"
                  />
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  Payment Method
                  <select
                    name="paymentMethod"
                    defaultValue="manual_bank_ach"
                    className="min-h-11 rounded-2xl border border-emerald-100 px-3"
                  >
                    <option value="manual_bank_ach">Business ACH</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  External / Bank Reference
                  <input
                    name="externalReference"
                    required
                    minLength={4}
                    className="min-h-11 rounded-2xl border border-emerald-100 px-3"
                    placeholder="Confirmed Navy Federal ACH reference"
                  />
                </label>
                <label className="grid gap-1 text-sm font-semibold md:col-span-2">
                  Notes
                  <input
                    name="notes"
                    className="min-h-11 rounded-2xl border border-emerald-100 px-3"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center rounded-2xl px-4 text-sm font-black !text-white md:col-span-2 md:justify-self-start"
                  style={{ background: "#0D5C3A" }}
                >
                  Record Confirmed ACH as Paid
                </button>
              </form>
              ) : <p className="mt-3 text-xs font-semibold text-slate-500">Read-only financial information.</p>}
            </article>
          ))}
          {!ready.length ? (
            <p className="text-sm font-semibold text-slate-500">No payments ready.</p>
          ) : null}
        </div>
      </GrowthCard>
      ) : null}

      <div id="paid-history" className="scroll-mt-28" />
      {(showHours || showPayments) && paidPeriods.length > 0 ? (
        <GrowthCard>
          <h2 className="text-lg font-black text-slate-950">Recent Paid Periods</h2>
          <div className="mt-3 space-y-2">{paidPeriods.map((item) => (
            <div id={`period-${item.period.id}`} key={item.period.id} className="scroll-mt-32 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 p-3 text-sm font-semibold">
              <div className="flex min-w-0 items-center gap-3"><PersonFace name={item.engagement.displayName} src={avatars[item.engagement.userId]} size="md" /><div className="min-w-0">
                <p>{item.engagement.displayName} · {formatPeriodLabel({start:item.period.periodStart,end:item.period.periodEnd})} · {formatHours(item.period.totalHours)} hours · {formatUsdFromCents(item.period.amountCents)}</p>
                {item.payment ? <p className="mt-1 text-xs text-slate-600">Paid {item.payment.paidOn || "Date unavailable"} · Confirmed bank ACH · Reference {item.payment.externalReference || "Not recorded"}</p> :
                  <p className="mt-1 text-xs font-semibold text-rose-700">Missing ACH reconciliation record — administrator review required</p>}
              </div></div>
              <StatusChip status="paid" label="Paid" />
            </div>
          ))}</div>
        </GrowthCard>
      ) : null}

      {showHours && finalized.length ? <GrowthCard><h2 className="text-lg font-black text-slate-950">Finalized · No Payment Required</h2><ul className="mt-3 space-y-2">{finalized.map(item=><li key={item.period.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm"><InternName name={item.engagement.displayName} src={avatars[item.engagement.userId]}/><span>{formatPeriodLabel({start:item.period.periodStart,end:item.period.periodEnd})} · {formatHours(item.period.totalHours)} hrs · $0.00</span><StatusChip status="finalized" label="Finalized"/></li>)}</ul></GrowthCard>:null}
      <div id="corrections" className="scroll-mt-28" />
      {showHours && corrections.length ? (
        <GrowthCard>
          <h2 className="text-lg font-black text-slate-950">Needs Correction</h2>
          <ul className="mt-3 space-y-2 text-sm font-semibold text-slate-700">
            {corrections.map((item) => (
              <li id={`period-${item.period.id}`} key={item.period.id} className="scroll-mt-32 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <div className="flex flex-wrap items-center gap-2 font-black"><InternName name={item.engagement.displayName} src={avatars[item.engagement.userId]} size="md" /><span>· {formatPeriodLabel({start:item.period.periodStart,end:item.period.periodEnd})}</span></div>
                <p className="text-xs">{formatHours(item.period.totalHours)} hrs · {formatUsdFromCents(item.period.amountCents)} · Needs correction</p>
                <p className="mt-1">{item.period.correctionNote}</p>
                {item.entries?.length ? <details className="mt-2"><summary className="cursor-pointer text-xs font-bold">Review returned time entries</summary><ul className="mt-2 space-y-1">{item.entries.map(entry=><li key={entry.id} className="text-xs">{entry.workedOn} · {formatHours(entry.hours)} hrs · {entry.description}</li>)}</ul></details> : null}
                <p className="mt-2 text-xs text-amber-900">Awaiting corrected worker submission. No payment can be recorded.</p>
              </li>
            ))}
          </ul>
        </GrowthCard>
      ) : null}
    </div>
  );
}
