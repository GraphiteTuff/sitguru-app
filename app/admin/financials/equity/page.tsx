import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";
import { FinanceModule, FinanceMetric, FinanceNotice, FinanceTable, financeMoney } from "@/components/admin/financials/FinanceModule";
export const dynamic = "force-dynamic";
import { getBalanceSheetData } from "@/lib/admin/financials/balance-sheet-data";
export default async function MembersEquityPage() {
  if (!await getFinanceAdminIdentity()) return null;
  const data = await getBalanceSheetData();
  const {totals} = data;
  return <FinanceModule title="Members’ Equity" subtitle="Graff Enterprises LLC / SitGuru — capital funding, distributions and accumulated results. This operational snapshot uses the same source as the Balance Sheet." actions={[{label:"Balance Sheet",href:"/admin/financials/balance-sheet"},{label:"Review bank activity",href:"/admin/financials/plaid?filter=needs_review"},{label:"CPA handoff",href:"/admin/financials/cpa-handoff"}]}>
    <FinanceNotice>Member capital allocations are not established by ownership percentages. Confirm each member’s contributions, loans, reimbursements and distributions with supporting records. No automated per-member balances have been assumed.</FinanceNotice>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><FinanceMetric label="Owner contributions (recorded)" value={financeMoney(totals.ownerContributions)} detail="Reviewed active bank connection only."/><FinanceMetric label="Owner draws (recorded)" value={financeMoney(totals.ownerDraws)} detail="Not business expenses." tone="sky"/><FinanceMetric label="Provisional earnings / loss" value={financeMoney(totals.currentNetIncome)} detail="Requires ledger reconciliation." tone="violet"/><FinanceMetric label="Provisional total equity" value={financeMoney(totals.totalEquity)} detail="Includes existing manual equity lines." tone="amber"/></div>
    <FinanceTable columns={["Capital account","Amount","Source","Notes"]} rows={data.equityLines.map((line)=>[line.label,financeMoney(line.amount),line.source,line.notes])} empty="No equity lines found."/>
    <FinanceTable columns={["Readiness check","Status","Detail"]} rows={data.readinessItems.map((item)=>[item.label,item.status.replaceAll("_"," "),item.detail])} empty="No readiness data."/>
  </FinanceModule>;
}
