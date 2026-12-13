import "server-only";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { updateCreatorPayment } from "@/app/admin/hr/people/payments/creator-actions";

const money = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const date = (iso: string, monthOnly = false) => new Date(iso).toLocaleDateString("en-US", {
  month: "long", year: "numeric", ...(monthOnly ? {} : { day: "numeric" }), timeZone: "UTC",
});

export default async function CreatorPaymentHistory({ admin = false, syncPeriods = true }: { admin?: boolean; syncPeriods?: boolean }) {
  const sync = syncPeriods ? await db.rpc("ensure_wave_payment_periods") : {error:null};
  const { data, error } = await db.from("creator_payment_periods").select("*")
    .eq("creator_slug", "coach-t").order("period", { ascending: false });
  return <section id="creator-payments" className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50 p-5 text-slate-900">
    <h2 className="text-xl font-bold">Coach T · Creator payments</h2>
    {sync.error || error ? <p role="alert">Payment history is temporarily unavailable.</p> : data?.map(row => {
      const earnings = row.membership_count * row.membership_rate_cents;
      return <article key={row.period} className="space-y-2 rounded-xl bg-white p-4">
        <h3 className="font-bold">{date(row.period, true)} · {money(row.base_cents + earnings)}</h3>
        <p>{row.paid_at ? "Paid" : row.approved_at ? "Ready to pay" : "Awaiting approval"} · Due {date(row.due_date)}</p>
        <p className="text-sm">Creator payment {money(row.base_cents)} · Membership earnings {money(earnings)}</p>
        {row.paid_at && <p className="break-all text-sm">Recorded {date(row.paid_at)} · PayPal {row.paypal_reference}</p>}
        {admin && !row.paid_at && <form action={updateCreatorPayment} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="period" value={row.period}/>
          {row.approved_at ? <label>Completed PayPal transaction ID<input className="block rounded border p-2" name="reference" required maxLength={128}/></label>
            : <label>Verified paid memberships<input className="block w-24 rounded border p-2" type="number" name="count" defaultValue="0" min="0" max="1000000" required/></label>}
          <button className="rounded-lg bg-violet-800 px-4 py-2 font-bold !text-white" name="operation" value={row.approved_at ? "paid" : "approve"}>{row.approved_at ? "Record payment" : "Approve amount"}</button>
        </form>}
      </article>;
    })}
  </section>;
}
