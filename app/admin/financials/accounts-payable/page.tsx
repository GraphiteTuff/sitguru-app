import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";
import { FinanceModule, FinanceMetric, FinanceNotice, FinanceTable, financeMoney } from "@/components/admin/financials/FinanceModule";
export const dynamic = "force-dynamic";
import { getBalanceSheetData } from "@/lib/admin/financials/balance-sheet-data";
export default async function PayablesPage() {
  if (!await getFinanceAdminIdentity()) return null;
  const balance = await getBalanceSheetData();
  return <FinanceModule title="Accounts Payable & Liabilities" subtitle="Outstanding obligations from the shared balance sheet. Vendor bills and actual due dates must be reconciled before an aging schedule can be certified." actions={[{label:"Balance Sheet",href:"/admin/financials/balance-sheet"},{label:"Staff payments",href:"/admin/financials/payroll"},{label:"Guru payouts",href:"/admin/financials/payouts"},{label:"Reconciliation",href:"/admin/financials/reconciliation"}]}>
    <FinanceNotice>These reported balances do not constitute a full list of unpaid invoices. Review contractor obligations, processor liabilities, sales-tax remittances, referral eligibility and external bills separately before payment.</FinanceNotice>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><FinanceMetric label="Current liabilities" value={financeMoney(balance.totals.totalCurrentLiabilities)} detail="Reported current obligations."/><FinanceMetric label="Long-term liabilities" value={financeMoney(balance.totals.totalLongTermLiabilities)} detail="Reported long-term obligations." tone="sky"/><FinanceMetric label="Total liabilities" value={financeMoney(balance.totals.totalLiabilities)} detail="Same total as the Balance Sheet." tone="violet"/></div>
    <FinanceTable columns={["Liability account","Amount","Source","Notes"]} rows={[...balance.currentLiabilities,...balance.longTermLiabilities].map((line)=>[line.label,financeMoney(line.amount),line.source,line.notes])} empty="No liability lines found."/>
    <FinanceTable columns={["Readiness check","Status","Detail"]} rows={balance.readinessItems.map((item)=>[item.label,item.status.replaceAll("_"," "),item.detail])} empty="No readiness data."/>
  </FinanceModule>;
}
