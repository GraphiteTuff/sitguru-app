import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { submitPublisherFinanceAction } from "@/lib/affiliates/finance-actions";

const statusText = {
  booking_unavailable: "Booking unavailable.",
  booking_incomplete: "The booking must be completed.",
  customer_review: "Review the booking customer records.",
  attribution_unavailable: "No eligible publisher signup is recorded for this customer.",
  compensation_review: "Review existing commission records for this booking.",
  multiple_completed_bookings: "Review which paid booking completed first.",
  payment_review: "Exactly one verified Stripe or PayPal payment is required.",
  refund_or_dispute_review: "A refund or dispute requires reconciliation.",
  paypal_cost_unavailable: "A verified PayPal capture with a reconciled processing cost is required.",
  stripe_fee_unavailable: "A matching settled Stripe fee record is required.",
} as const;

const evidence = z.object({
  status: z.literal("evidence_matched"),
  payment_provider: z.enum(["stripe", "paypal"]),
  platform_revenue_cents: z.number().int().nonnegative(),
  processing_cost_cents: z.number().int().nonnegative(),
  candidate_commission_cents: z.number().int().nonnegative(),
  rate_basis_points: z.number().int().nonnegative(),
  hold_days: z.number().int().positive(),
});

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export async function PublisherBookingPreflight({ booking, accrualEnabled }: { booking?: string; accrualEnabled: boolean }) {
  const bookingId = z.string().uuid().safeParse(booking);
  const result = bookingId.success ? await supabaseAdmin.rpc("inspect_affiliate_publisher_booking", { target_booking: bookingId.data }) : null;
  const match = evidence.safeParse(result?.data);
  const status = typeof result?.data?.status === "string" ? result.data.status : "";
  const review = Object.hasOwn(statusText, status) ? statusText[status as keyof typeof statusText] : null;

  return (
    <section className="min-w-0 space-y-3 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6">
      <h2 className="text-xl font-bold">Booking reconciliation</h2>
      <form action="/admin/affiliates" className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 grow text-sm font-semibold">
          Booking ID
          <input name="booking" defaultValue={bookingId.success ? bookingId.data : ""} maxLength={36} required
            className="mt-1 block min-h-11 w-full rounded-lg border border-emerald-200 px-3 font-normal" />
        </label>
        <button className="min-h-11 rounded-lg bg-emerald-800 px-3 font-semibold !text-white">Check payment evidence</button>
      </form>
      {booking && !bookingId.success && <p role="alert">Enter a valid booking ID.</p>}
      {result && !match.success && <p role="status">{review || "Payment evidence is temporarily unavailable."}</p>}
      {match.success && (
        <div className="space-y-2 rounded-xl bg-emerald-50 p-3">
          <p className="font-semibold">Payment and processing cost matched</p>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div><dt>Marketplace Support</dt><dd className="font-bold">{currency.format(match.data.platform_revenue_cents / 100)}</dd></div>
            <div><dt>{match.data.payment_provider === "paypal" ? "PayPal" : "Stripe"} processing cost</dt><dd className="font-bold">{currency.format(match.data.processing_cost_cents / 100)}</dd></div>
            <div><dt>Commission estimate</dt><dd className="font-bold">{currency.format(match.data.candidate_commission_cents / 100)}</dd></div>
            <div><dt>Agreement hold</dt><dd className="font-bold">{match.data.hold_days} days</dd></div>
          </dl>
          {accrualEnabled && bookingId.success && match.data.candidate_commission_cents > 0 && (
            <form action={submitPublisherFinanceAction}>
              <input type="hidden" name="intent" value="post" />
              <input type="hidden" name="booking" value={bookingId.data} />
              <button className="inline-flex min-h-11 items-center rounded-lg bg-emerald-800 px-3 font-semibold !text-white">Post pending commission</button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
