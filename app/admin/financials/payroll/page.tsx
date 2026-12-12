import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";
import { FinanceModule, FinanceMetric, FinanceNotice, FinanceTable, financeMoney } from "@/components/admin/financials/FinanceModule";
export const dynamic = "force-dynamic";
import { supabaseAdmin } from "@/lib/supabase/admin";

export default async function StaffPaymentsPage() {
  if (!await getFinanceAdminIdentity()) return null;
  const [paymentResult, engagementResult] = await Promise.all([
    supabaseAdmin.from("staff_payment_records").select("id,engagement_id,status,amount_cents,currency,paid_on,initiated_on,expense_category,payment_method").order("created_at",{ascending:false}).limit(1000),
    supabaseAdmin.from("staff_engagements").select("id,display_name,title,employment_classification,w9_status").limit(1000),
  ]);
  const failed = Boolean(paymentResult.error || engagementResult.error);
  const records = paymentResult.data || [];
  const engagements = new Map((engagementResult.data || []).map((row)=>[row.id,row]));
  const usd = records.filter((row)=>row.currency === "USD");
  const paid = usd.filter((row)=>row.status === "paid");
  const datedPaid = paid.filter((row)=>row.paid_on);
  const totals = (rows: typeof records)=>rows.reduce((sum,row)=>sum+Number(row.amount_cents || 0),0)/100;
  const rows = records.map((row)=>{const staff = engagements.get(row.engagement_id);return [staff?.display_name || "Unmatched engagement",staff?.employment_classification || "Review classification",row.paid_on || "No paid date",row.status,row.currency === "USD" ? financeMoney(Number(row.amount_cents || 0)/100) : `${row.currency} ${(Number(row.amount_cents || 0)/100).toFixed(2)}`,row.expense_category || "Review category",staff?.w9_status || "Not recorded"]});
  return <FinanceModule title="Staff & Contractor Payments" subtitle="Live HR payment records, separate from Guru payouts and partner commissions. Amounts represent HR-recorded payments and are not automatically added to bank expenses a second time." actions={[{label:"HR administration",href:"/admin/hr"},{label:"Categorize bank payments",href:"/admin/financials/plaid?filter=needs_review"},{label:"Profit & Loss",href:"/admin/financials/profit-loss"},{label:"Tax reports",href:"/admin/financials/tax-reports"}]}>
    {failed ? <FinanceNotice>One or more HR sources failed to load. Totals are unavailable until source access is restored.</FinanceNotice> : null}
    <FinanceNotice>Compare payment references, amounts and paid dates against bank activity before marking expenses reconciled or preparing contractor tax reports. {paid.length-datedPaid.length} paid USD records have no paid date. {records.length >= 1000 ? "Record limit reached; use HR for the complete history." : ""}</FinanceNotice>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><FinanceMetric label="HR recorded paid (USD)" value={failed?"Unavailable":financeMoney(totals(paid))} detail="All loaded USD records marked paid."/><FinanceMetric label="Paid with verified date field" value={failed?"Unavailable":financeMoney(totals(datedPaid))} detail="Date present; bank matching still required." tone="sky"/><FinanceMetric label="Paid date missing" value={failed?"Unavailable":String(paid.length-datedPaid.length)} detail="Confirm payment date in HR." tone="amber"/></div>
    <FinanceTable columns={["Staff member","Classification","Paid date","HR status","Amount","Expense category","W-9 status"]} rows={rows} empty={failed?"Payment records unavailable.":"No staff payment records found."}/>
  </FinanceModule>;
}
