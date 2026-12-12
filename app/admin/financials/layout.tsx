import type { ReactNode } from "react";
import FinanceWorkspaceNav from "@/components/admin/financials/FinanceWorkspaceNav";
import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";

export const dynamic = "force-dynamic";

export default async function FinancialsLayout({ children }: { children: ReactNode }) {
  const identity = await getFinanceAdminIdentity();
  if (!identity) return <div className="mx-auto my-8 max-w-3xl rounded-2xl border border-rose-200 bg-white p-6"><h1 className="text-xl font-bold text-slate-900">Finance access required</h1><p className="mt-2 text-sm text-slate-600">Sign in with a finance-enabled admin account.</p></div>;
  return <div className="min-w-0 bg-[#f7fbf8]"><div className="px-3 sm:px-6"><FinanceWorkspaceNav /></div>{children}</div>;
}
