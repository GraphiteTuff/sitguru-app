import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";
import { FinanceModule, FinanceMetric, FinanceNotice, FinanceTable, financeMoney } from "@/components/admin/financials/FinanceModule";
import { loadFinanceBankActivity } from "@/lib/admin/financials/bank-activity";
import { bankAmount } from "@/lib/admin/financials/reporting-integrity";
import { supabaseAdmin } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
export default async function VendorExpensePage() {
  if (!await getFinanceAdminIdentity()) return null;
  const [bank,manual] = await Promise.all([loadFinanceBankActivity(),supabaseAdmin.from("expense_ledger").select("id,expense_date,category,vendor,description,amount,payment_method").order("expense_date",{ascending:false}).limit(1000)]);
  const group = new Map<string,number>();
  for (const row of bank.expenses) {const key=row.sitguru_category || "Other Expense";group.set(key,(group.get(key)||0)+bankAmount(row.amount));}
  return <FinanceModule title="Vendor & Operating Expenses" subtitle="Review categorized posted business-bank expenses and separately recorded manual expenses. Vendor credits reduce bank expenses." actions={[{label:"Review bank categories",href:"/admin/financials/plaid?filter=needs_review"},{label:"Record manual expense in P&L",href:"/admin/financials/profit-loss"},{label:"Staff & contractor payments",href:"/admin/financials/payroll"},{label:"Reconciliation",href:"/admin/financials/reconciliation"}]}>
    <FinanceNotice>Manual expenses may overlap bank, processor, growth or HR records; they are shown separately and are not combined into a certified expense total. Active bank history excludes superseded connections. {bank.failed?"Bank source unavailable. ":""}{bank.truncated?"Bank record limit reached; amounts are incomplete. ":""}{manual.error?"Manual expense source unavailable.":""}</FinanceNotice>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><FinanceMetric label="Reviewed posted bank expenses" value={bank.failed?"Unavailable":financeMoney(bank.expenseTotal)} detail="All loaded active-connection USD expense transactions."/><FinanceMetric label="Manual expense records" value={manual.error?"Unavailable":financeMoney((manual.data||[]).reduce((sum,row)=>sum+bankAmount(row.amount),0))} detail="Separate source, not added to bank total." tone="sky"/><FinanceMetric label="Needs category review" value={bank.failed?"Unavailable":String(bank.needsReview.length)} detail="Review transfers, unknown deposits and uncategorized spend." tone="amber"/></div>
    <FinanceTable columns={["Bank expense category","Net recorded amount"]} rows={[...group.entries()].sort((a,b)=>b[1]-a[1]).map(([name,amount])=>[name,financeMoney(amount)])} empty="No reviewed bank expenses loaded."/>
    <FinanceTable columns={["Date","Bank description","Category","Amount"]} rows={bank.expenses.slice(0,100).map((row)=>[row.date||"—",row.merchant_name||row.name||"Bank transaction",row.sitguru_category||"—",financeMoney(bankAmount(row.amount))])} empty="No bank expense detail available."/>
    <FinanceTable columns={["Expense date","Vendor","Category","Description","Amount","Payment method"]} rows={(manual.data||[]).map((row)=>[row.expense_date||"—",row.vendor||"—",row.category||"—",row.description||"—",financeMoney(bankAmount(row.amount)),row.payment_method||"—"])} empty={manual.error?"Manual expense data unavailable.":"No manual expenses recorded."}/>
  </FinanceModule>;
}
