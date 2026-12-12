import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";
import { FinanceModule, FinanceMetric, FinanceNotice, FinanceTable, financeMoney } from "@/components/admin/financials/FinanceModule";
import { loadFinanceBankActivity } from "@/lib/admin/financials/bank-activity";
import { bankAmount } from "@/lib/admin/financials/reporting-integrity";
import { supabaseAdmin } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
export default async function BudgetActualPage() {
  if (!await getFinanceAdminIdentity()) return null;
  const [bank,scenario] = await Promise.all([loadFinanceBankActivity(),supabaseAdmin.from("proforma_assumptions").select("scenario_name,monthly_marketing_spend,monthly_software_spend,monthly_admin_spend,monthly_insurance_spend,monthly_legal_spend,other_monthly_expenses,updated_at").eq("is_active",true).order("updated_at",{ascending:false}).limit(1).maybeSingle()]);
  const month = new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",timeZone:"America/New_York"}).formatToParts(new Date());
  const monthKey = month.find((p)=>p.type==="year")?.value+"-"+month.find((p)=>p.type==="month")?.value;
  const actual = bank.expenses.filter((row)=>row.date?.startsWith(monthKey));
  const plan = scenario.data;
  const rows = [
    ["Marketing / Advertising","monthly_marketing_spend"],
    ["Software / SaaS","monthly_software_spend"],
    ["Office / Supplies","monthly_admin_spend"],
    ["Insurance","monthly_insurance_spend"],
    ["Legal / Professional","monthly_legal_spend"],
    ["Other Expense","other_monthly_expenses"],
  ] as const;
  const comparisons = rows.map(([category,key])=>{const budget = plan?bankAmount(plan[key]):null; const amount = actual.filter((row)=>row.sitguru_category===category).reduce((sum,row)=>sum+bankAmount(row.amount),0);return [category,budget===null?"Not set":financeMoney(budget),bank.failed?"Unavailable":financeMoney(amount),bank.failed||budget===null?"—":financeMoney(budget-amount)]});
  const mappedCategories = new Set<string>(rows.map(([category])=>category));
  const unmapped = actual.filter((row)=>!mappedCategories.has(row.sitguru_category||""));
  return <FinanceModule title="Budget vs. Recorded Bank Spend" subtitle="Current month-to-date reviewed bank expenses compared with the active Pro Forma monthly operating budget. This is a planning view, not a complete actuals statement." actions={[{label:"Manage forecast assumptions",href:"/admin/financials/pro-forma"},{label:"Profit & Loss",href:"/admin/financials/profit-loss"},{label:"Vendor expenses",href:"/admin/financials/vendors"}]}>
    <FinanceNotice>Full-month budget compared to month-to-date posted bank activity for {monthKey}. Manual and off-bank expenses, pending transactions, unreconciled records and unmatched categories are not assigned to budget lines. {bank.failed?"Bank data unavailable. ":""}{bank.truncated?"Bank history may be incomplete. ":""}{scenario.error?"Budget source unavailable.":!plan?"No active forecast saved.":""}</FinanceNotice>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><FinanceMetric label="Active scenario" value={plan?.scenario_name||"Not set"} detail="From Pro Forma."/><FinanceMetric label="Reviewed bank expense MTD" value={bank.failed?"Unavailable":financeMoney(actual.reduce((sum,row)=>sum+bankAmount(row.amount),0))} detail="Not total P&L expenses." tone="sky"/><FinanceMetric label="Spend outside mapped categories" value={bank.failed?"Unavailable":financeMoney(unmapped.reduce((sum,row)=>sum+bankAmount(row.amount),0))} detail="Review contractors, fees and other separate categories." tone="amber"/></div>
    <FinanceTable columns={["Operating category","Monthly budget","Bank spend MTD","Budget less bank spend"]} rows={comparisons} empty="No budget data."/>
    <FinanceTable columns={["Unmapped category","Date","Description","Bank amount"]} rows={unmapped.map((row)=>[row.sitguru_category||"Uncategorized",row.date||"—",row.merchant_name||row.name||"Bank transaction",financeMoney(bankAmount(row.amount))])} empty="No unmapped reviewed expense records in this month."/>
  </FinanceModule>;
}
