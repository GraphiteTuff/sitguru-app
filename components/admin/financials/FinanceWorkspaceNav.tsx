"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type FinanceLink = readonly [string, string, string];
type FinanceGroup = { title: string; tone: "emerald" | "sky" | "violet" | "amber"; links: readonly FinanceLink[] };
const groups: readonly FinanceGroup[] = [
  { title: "Overview & statements", tone: "emerald", links: [
    ["Overview", "", "dashboard KPIs financial health"],
    ["Profit & Loss", "/profit-loss", "income statement revenue expenses"],
    ["Balance Sheet", "/balance-sheet", "assets liabilities equity"],
    ["Cash Flow", "/cash-flow", "cash movement operating financing"],
    ["Members’ Equity", "/equity", "capital contributions draws distributions"],
    ["Pro Forma", "/pro-forma", "forecast break even runway"],
    ["Budget vs. Actual", "/budget-vs-actual", "budget variance"],
  ] },
  { title: "Banking & accounting", tone: "sky", links: [
    ["Bank Transactions", "/plaid", "NFCU Plaid bank categorize"],
    ["Reconciliation", "/reconciliation", "match transactions deposits discrepancies"],
    ["General Ledger", "/general-ledger", "journal audit transaction detail"],
    ["Payment Gateway", "/payment-gateway", "Stripe PayPal payment processing"],
    ["Receivables", "/accounts-receivable", "customer invoices A/R"],
    ["Payables", "/accounts-payable", "vendor bills A/P"],
    ["Vendor Expenses", "/vendors", "purchases expenses software"],
  ] },
  { title: "People & payments", tone: "violet", links: [
    ["Staff & Contractors", "/payroll", "HR payroll 1099 contract labor"],
    ["Guru Payouts", "/payouts", "provider payments"],
    ["Partner Commissions", "/commissions", "ambassador referral affiliate rewards"],
  ] },
  { title: "Reports & close", tone: "amber", links: [
    ["Reports Hub", "/reports", "generate export"],
    ["Daily Report", "/reports/daily", "daily activity"],
    ["Weekly Report", "/reports/weekly", "weekly performance"],
    ["Custom Report", "/reports/custom", "date period range"],
    ["CPA Handoff", "/cpa-handoff", "monthly close accountant"],
    ["Tax Reports", "/tax-reports", "year end partnership tax"],
  ] },
] as const;

const root = "/admin/financials";
const tones = { emerald: "bg-emerald-100 text-emerald-900", sky: "bg-sky-100 text-sky-900", violet: "bg-violet-100 text-violet-900", amber: "bg-amber-100 text-amber-900" };

export default function FinanceWorkspaceNav() {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const search = query.trim().toLowerCase();
  const current = groups.flatMap((group) => [...group.links]).find((link) => pathname === root + link[1])?.[0] || "Financial records";
  const results = groups.map((group) => ({ ...group, links: group.links.filter(([label, path, keywords]) => !search || (label + " " + path + " " + keywords).toLowerCase().includes(search)) })).filter((group) => group.links.length);
  return (
    <nav aria-label="Financial workspace" className="mx-auto my-3 max-w-[1640px] rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[.2em] text-emerald-700">SitGuru Finance Workspace</p>
          <p className="mt-1 text-lg font-black text-slate-900">{current}</p>
          <p className="mt-1 text-xs text-slate-600">Operational reports are provisional until source records and balances are reconciled.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={root + "/plaid?filter=needs_review"} className="rounded-xl bg-amber-100 px-4 py-2 text-xs font-bold text-amber-900">Review transactions</Link>
          <Link href={root + "/reconciliation"} className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white">Reconcile accounts</Link>
          <button type="button" aria-expanded={expanded || Boolean(search)} onClick={() => setExpanded(!expanded)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700">{expanded ? "Hide all tools" : "All finance tools"}</button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {groups[0].links.slice(0, 5).map(([label, path]) => <Link key={path} href={root + path} aria-current={pathname === root + path ? "page" : undefined} className={"rounded-xl px-3 py-2 text-sm font-bold " + (pathname === root + path ? "bg-emerald-800 text-white" : "bg-emerald-50 text-emerald-900 hover:bg-emerald-100")}>{label}</Link>)}
        <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-600"><span className="sr-only">Search finance pages</span><span aria-hidden="true">Search</span><input className="min-w-0 flex-1 bg-transparent py-2 outline-none" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a report or tool" /></label>
      </div>
      {expanded || search ? <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{results.length ? results.map((group) => <section key={group.title} className="rounded-2xl border border-slate-100 p-3"><h2 className={"rounded-lg px-2 py-1.5 text-xs font-black " + tones[group.tone]}>{group.title}</h2><div className="mt-2 grid gap-1">{group.links.map(([label,path]) => <Link key={path} href={root + path} onClick={() => { setQuery(""); setExpanded(false); }} aria-current={pathname === root + path ? "page" : undefined} className={"rounded-lg px-2 py-2 text-sm font-semibold " + (pathname === root + path ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-50")}>{label}</Link>)}</div></section>) : <p className="text-sm text-slate-600">No matching tools.</p>}</div> : null}
    </nav>
  );
}
