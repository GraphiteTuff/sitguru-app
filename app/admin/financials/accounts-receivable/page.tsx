import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";
import { FinanceModule, FinanceMetric, FinanceNotice, FinanceTable, financeMoney } from "@/components/admin/financials/FinanceModule";
export const dynamic = "force-dynamic";
import { getBalanceSheetData } from "@/lib/admin/financials/balance-sheet-data";
export default async function ReceivablesPage() {
  if (!await getFinanceAdminIdentity()) return null;
  const balance = await getBalanceSheetData();
  const lines = balance.currentAssets.filter((line)=> /receivable/i.test(line.label));
  return <FinanceModule title="Accounts Receivable" subtitle="Receivable balances from the same provisional statement used by the Balance Sheet. Aging requires verified invoice and due-date records." actions={[{label:"Balance Sheet",href:"/admin/financials/balance-sheet"},{label:"Payment Gateway",href:"/admin/financials/payment-gateway"},{label:"Reconciliation",href:"/admin/financials/reconciliation"}]}>
    <FinanceNotice>Amounts are not an invoice aging schedule. Do not treat unpaid checkout attempts or unapproved plans as collectible invoices. Confirm enforceable receivables and due dates before close.</FinanceNotice>
    <div className="grid gap-3 sm:grid-cols-2"><FinanceMetric label="Reported receivables" value={financeMoney(lines.reduce((sum,line)=>sum+line.amount,0))} detail="Balance sheet receivable lines only."/><FinanceMetric label="Trust & Safety receivables" value={financeMoney(balance.totals.trustSafetyReceivableTotal)} detail="Already included above; do not add again." tone="sky"/></div>
    <FinanceTable columns={["Receivable account","Amount","Source","Notes"]} rows={lines.map((line)=>[line.label,financeMoney(line.amount),line.source,line.notes])} empty="No receivable lines found."/>
    <FinanceTable columns={["Readiness check","Status","Detail"]} rows={balance.readinessItems.map((item)=>[item.label,item.status.replaceAll("_"," "),item.detail])} empty="No readiness data."/>
  </FinanceModule>;
}
