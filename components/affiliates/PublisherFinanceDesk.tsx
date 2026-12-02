import { submitPublisherFinanceAction } from "@/lib/affiliates/finance-actions";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";
import { supabaseAdmin } from "@/lib/supabase/admin";

const action = "inline-flex min-h-11 items-center rounded-lg border border-emerald-200 px-3 font-semibold text-emerald-900";
const input = "min-h-11 w-full rounded-lg border border-emerald-200 bg-white px-3";
const messages: Record<string, string> = {
  saved: "Program controls updated.",
  posted: "Commission posted to the ledger.",
  already_posted: "This booking already has a publisher commission.",
  approved: "Commission approved.",
  on_hold: "Commission on hold for payment review.",
  reversed: "Commission reversed. Its audit history and prior entries are preserved.",
  paid_requires_review: "This paid commission has a payment change requiring Finance review.",
  settlement_hold: "The agreement hold is still in effect.",
  batch_approved: "Payout batch approved for manual settlement.",
  batch_exists: "An approved or paid batch already exists for this recipient this month.",
  minimum_not_met: "The approved balance has not reached the required payout minimum.",
  paid: "Confirmed payout recorded.",
  duplicate_payment_reference: "This transfer reference is already attached to a paid batch.",
  disabled: "This operation is disabled in Program controls.",
  controls_unavailable: "Only a Super Admin can change these settings. Tracking also requires the server signing key.",
  separate_finance_reviewer_required: "A separate Finance reviewer must record payment confirmation.",
  payment_review: "Review the booking payment evidence before continuing.",
  review_required: "Review the details before continuing.",
  invalid: "Enter the required details and try again.",
};

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
type Claim = { ledger_id: string; booking_id: string; affiliate_id: string; amount_cents: number; payable_after: string; payout_id: string | null; commission_ledger?: { status: string } | { status: string }[] };
type Batch = { id: string; recipient_name: string | null; status: string; amount: number };

export async function PublisherFinanceDesk({ outcome, isSuperUser }: { outcome?: string; isSuperUser: boolean }) {
  const [controls, claimsResult, batchesResult] = await Promise.all([
    getAffiliatePublisherControls(),
    supabaseAdmin.from("affiliate_publisher_commission_claims")
      .select("ledger_id,booking_id,affiliate_id,amount_cents,payable_after,payout_id,commission_ledger(status)")
      .order("posted_at", { ascending: false }).limit(25),
    supabaseAdmin.from("partner_payouts").select("id,recipient_name,status,amount")
      .eq("payout_type", "affiliate").eq("admin_notes", "Affiliate Publisher commission batch")
      .order("created_at", { ascending: false }).limit(20),
  ]);
  const claims = (claimsResult.data ?? []) as Claim[];
  const batches = (batchesResult.data ?? []) as Batch[];
  const message = outcome && Object.hasOwn(messages, outcome) ? messages[outcome] :
    outcome ? "Review payment evidence before continuing." : "";

  return (
    <section id="publisher-finance" className="min-w-0 space-y-5 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6">
      <h2 className="text-xl font-bold">Commission and payout review</h2>
      {message && <p role="status" className="rounded-lg bg-emerald-50 p-3">{message}</p>}
      {isSuperUser && controls.revision > 0 && (
        <form action={submitPublisherFinanceAction} className="space-y-2 rounded-xl border border-emerald-100 p-3">
          <input type="hidden" name="intent" value="switches" />
          <input type="hidden" name="revision" value={controls.revision} />
          {[["tracking", "Referral tracking", controls.referral_tracking], ["accrual", "Commission accrual", controls.commission_accrual], ["payouts", "Manual payout processing", controls.payout_processing]].map(([name, label, checked]) => (
            <label key={String(name)} className="flex min-h-11 items-center gap-2 font-semibold">
              <input type="checkbox" name={String(name)} value="yes" defaultChecked={Boolean(checked)} className="size-5 accent-emerald-800" />{String(label)}
            </label>
          ))}
          <button type="submit" className={action}>Save financial controls</button>
        </form>
      )}
      {(claimsResult.error || batchesResult.error) && <p role="alert">Finance records are temporarily unavailable.</p>}
      {!claimsResult.error && claims.length === 0 && <p>No publisher commissions have been posted.</p>}
      {claims.map((claim) => {
        const ledger = Array.isArray(claim.commission_ledger) ? claim.commission_ledger[0] : claim.commission_ledger;
        return (
          <div key={claim.ledger_id} className="min-w-0 space-y-2 rounded-xl border border-emerald-100 p-3">
            <p className="font-bold">{money.format(claim.amount_cents / 100)} · {ledger?.status.replaceAll("_", " ") || "Status unavailable"}</p>
            <p className="break-all text-sm">Booking {claim.booking_id}</p>
            <p className="text-sm">Hold ends {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(claim.payable_after))} UTC</p>
            <form action={submitPublisherFinanceAction} className="flex flex-wrap gap-2">
              <input type="hidden" name="ledger" value={claim.ledger_id} />
              <input type="hidden" name="affiliate" value={claim.affiliate_id} />
              {controls.commission_accrual && ["pending", "on_hold"].includes(ledger?.status || "") && <button name="intent" value="approve" className={action}>Approve commission</button>}
              {ledger?.status !== "reversed" && <button name="intent" value="reconcile" className={action}>Recheck payment</button>}
              {controls.payout_processing && ledger?.status === "approved" && <button name="intent" value="batch" className={action}>Approve monthly payout batch</button>}
            </form>
          </div>
        );
      })}
      {batches.map((batch) => (
        <div key={batch.id} className="min-w-0 space-y-2 rounded-xl bg-emerald-50 p-3">
          <h3 className="break-words font-bold">{batch.recipient_name || "Publisher"} · {money.format(batch.amount)} · {batch.status}</h3>
          {controls.payout_processing && batch.status === "approved" && (
            <form action={submitPublisherFinanceAction} className="grid items-end gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <input type="hidden" name="intent" value="record_payment" />
              <input type="hidden" name="batch" value={batch.id} />
              <label className="text-sm font-semibold">Payment method
                <select name="method" className={input} required><option value="stripe">Stripe</option><option value="paypal">PayPal</option><option value="bank_transfer">Bank transfer</option><option value="check">Check</option></select>
              </label>
              <label className="text-sm font-semibold">Confirmed transfer reference<input name="reference" className={input} minLength={6} maxLength={120} required /></label>
              <label className="text-sm font-semibold">Confirmed amount in cents<input name="received_cents" inputMode="numeric" maxLength={12} className={input} required /></label>
              <button className={action}>Record confirmed payment</button>
            </form>
          )}
        </div>
      ))}
    </section>
  );
}
