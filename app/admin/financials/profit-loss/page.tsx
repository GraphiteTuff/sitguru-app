import Link from "next/link";
import ProfitLossExportActions from "@/components/admin/financials/ProfitLossExportActions";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";

import { PERIOD_OPTIONS, STATEMENT_CATEGORY_PRESETS, MANUAL_EXPENSE_CATEGORIES, money, moneyExact, percent, formatSignedPercent, formatSignedNumber, getPeriodKey, getChangePercent, getBarWidth, getProfitLossData, type PeriodKey, type CategorySummary, type ReportTransaction, type ProfitLossData } from "@/lib/admin/financials/profit-loss-data";

export const dynamic = "force-dynamic";

type AdminIdentity = {
  id: string;
  email: string;
  role: string;
  canAccessFinancials: boolean;
};

type AdminProfitLossPageProps = {
  searchParams?: Promise<{
    period?: string;
  }>;
};

function hasFinancialRole(role: string) {
  return [
    "owner",
    "super_admin",
    "admin",
    "finance_admin",
    "finance",
    "accounting",
    "bookkeeper",
  ].includes(role.trim().toLowerCase());
}

async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const identity = await getFinanceAdminIdentity();

  if (!identity) return null;

  return {
    id: identity.id,
    email: identity.email,
    role: identity.role,
    canAccessFinancials: true,
  };
}

async function requireFinancialAdminAction(action: string) {
  const identity = await getAdminIdentity();

  if (!identity?.canAccessFinancials) {
    console.warn(`Blocked financial admin action: ${action}`);
    return null;
  }

  return identity;
}

async function addStatementLine(formData: FormData) {
  "use server";

  const actor = await requireFinancialAdminAction("add_statement_line");

  if (!actor) return;

  const presetKey = String(formData.get("preset") || "").trim();
  const customLabel = String(formData.get("customLabel") || "").trim();

  const preset = STATEMENT_CATEGORY_PRESETS.find(
    (item) => `${item.section}:${item.categoryMatch}` === presetKey,
  );

  if (!preset) {
    revalidatePath("/admin/financials/profit-loss");
    return;
  }

  const label = customLabel || preset.label;

  const { data: existingRows } = await supabaseAdmin
    .from("financial_statement_lines")
    .select("id")
    .eq("section", preset.section)
    .eq("label", label)
    .eq("is_active", true)
    .limit(1);

  if (Array.isArray(existingRows) && existingRows.length > 0) {
    revalidatePath("/admin/financials/profit-loss");
    return;
  }

  await supabaseAdmin.from("financial_statement_lines").insert({
    section: preset.section,
    label,
    source_type: preset.sourceType,
    category_match: preset.categoryMatch,
    display_order: 100,
    is_active: true,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/admin/financials/profit-loss");
}

async function deleteStatementLine(formData: FormData) {
  "use server";

  const actor = await requireFinancialAdminAction("delete_statement_line");

  if (!actor) return;

  const lineId = String(formData.get("lineId") || "").trim();

  if (!lineId) return;

  await supabaseAdmin
    .from("financial_statement_lines")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", lineId);

  revalidatePath("/admin/financials/profit-loss");
}

async function addManualExpense(formData: FormData) {
  "use server";

  const actor = await requireFinancialAdminAction("add_manual_expense");

  if (!actor) return;

  const name = String(formData.get("expenseName") || "").trim();
  const category = String(formData.get("expenseCategory") || "").trim();
  const amount = Number(formData.get("expenseAmount") || 0);
  const description = String(formData.get("expenseDescription") || "").trim();
  const expenseDate = String(formData.get("expenseDate") || "").trim();
  const paymentMethod = String(formData.get("expensePaymentMethod") || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expenseDate) || !paymentMethod) throw new Error("Expense date and payment method are required.");

  if (!name || !category || !Number.isFinite(amount) || amount <= 0) {
    revalidatePath("/admin/financials/profit-loss");
    return;
  }

  const selectedCategory =
    MANUAL_EXPENSE_CATEGORIES.find((item) => item.value === category) ||
    MANUAL_EXPENSE_CATEGORIES[MANUAL_EXPENSE_CATEGORIES.length - 1];

  const { error } = await supabaseAdmin.from("expense_ledger").insert({
    vendor: name,
    description,
    expense_date: expenseDate,
    payment_method: paymentMethod,
    category: selectedCategory.value,
    amount: Math.round(amount * 100) / 100,
    created_at: new Date().toISOString(),
  });
  if (error) throw new Error("Unable to save the manual expense.");
  revalidatePath("/admin/financials", "layout");
}

async function voidManualExpense(formData: FormData) {
  "use server";

  const actor = await requireFinancialAdminAction("void_manual_expense");

  if (!actor) return;

  const expenseId = String(formData.get("expenseId") || "").trim();

  if (!expenseId) return;

  const { error } = await supabaseAdmin
    .from("expense_ledger")
    .update({
      is_void: true,
      voided_at: new Date().toISOString(),
      voided_by: actor.id,
    })
    .eq("id", expenseId);

  if (error) throw new Error("Unable to void the expense. The ledger requires a supported audited void operation.");
  revalidatePath("/admin/financials", "layout");
}

function getMetricChange(current: number, previous: number, mode: "money" | "number") {
  const diff = current - previous;
  const pct = getChangePercent(current, previous);
  const diffLabel = mode === "money" ? moneyExact(diff) : formatSignedNumber(diff);

  return `${diffLabel} / ${formatSignedPercent(pct)}`;
}

function StatCard({
  label,
  value,
  detail,
  change,
  comparisonLabel,
  tone = "emerald",
}: {
  label: string;
  value: string;
  detail: string;
  change?: string;
  comparisonLabel?: string;
  tone?: "emerald" | "sky" | "violet" | "amber" | "rose" | "slate";
}) {
  const toneClass = {
    emerald: "border-emerald-100 bg-emerald-50",
    sky: "border-sky-100 bg-sky-50",
    violet: "border-violet-100 bg-violet-50",
    amber: "border-amber-100 bg-amber-50",
    rose: "border-rose-100 bg-rose-50",
    slate: "border-slate-100 bg-slate-50",
  }[tone];

  return (
    <div className={`rounded-[1.5rem] border p-5 ${toneClass}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
        {label}
      </p>
      <p className="mt-3 text-3xl font-black tracking-tight text-slate-950">
        {value}
      </p>
      {change ? (
        <p className="mt-2 text-sm font-black text-slate-950">{change}</p>
      ) : null}
      {comparisonLabel ? (
        <p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-500">
          {comparisonLabel}
        </p>
      ) : null}
      <p className="mt-3 text-sm leading-6 text-slate-600">{detail}</p>
    </div>
  );
}

function ActionLink({
  href,
  label,
  primary = false,
}: {
  href: string;
  label: string;
  primary?: boolean;
}) {
  if (primary) {
    return (
      <Link
        href={href}
        className="inline-flex items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-700/10 transition hover:bg-emerald-800"
      >
        {label}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center rounded-xl border border-slate-100 bg-white px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:border-emerald-200 hover:bg-emerald-50"
    >
      {label}
    </Link>
  );
}

function PeriodSelector({ currentPeriod }: { currentPeriod: PeriodKey }) {
  return (
    <div className="flex flex-wrap gap-2">
      {PERIOD_OPTIONS.map((period) => (
        <Link
          key={period.key}
          href={`/admin/financials/profit-loss?period=${period.key}`}
          className={
            currentPeriod === period.key
              ? "rounded-full bg-emerald-700 px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-sm"
              : "rounded-full border border-emerald-100 bg-white px-4 py-2 text-xs font-black uppercase tracking-wide text-emerald-800 transition hover:bg-emerald-50"
          }
        >
          {period.label}
        </Link>
      ))}
    </div>
  );
}

function SummaryBar({
  label,
  value,
  max,
  tone,
}: {
  label: string;
  value: number;
  max: number;
  tone: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-4">
        <p className="text-sm font-bold text-slate-950">{label}</p>
        <p className="text-sm font-bold text-slate-950">{money(value)}</p>
      </div>

      <div className="h-3 rounded-full bg-slate-100">
        <div
          className={`h-3 rounded-full ${tone}`}
          style={{ width: `${getBarWidth(value, max)}%` }}
        />
      </div>
    </div>
  );
}

function CategoryBreakdown({
  title,
  description,
  rows,
  emptyMessage,
}: {
  title: string;
  description: string;
  rows: CategorySummary[];
  emptyMessage: string;
}) {
  const max = Math.max(...rows.map((row) => row.amount), 1);
  const tones = [
    "bg-emerald-400",
    "bg-sky-400",
    "bg-violet-400",
    "bg-amber-400",
    "bg-rose-400",
    "bg-blue-400",
  ];

  return (
    <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
        {title}
      </p>
      <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
        Category breakdown
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>

      <div className="mt-6 space-y-5">
        {rows.length ? (
          rows.map((row, index) => (
            <div key={`${row.type}-${row.section}-${row.category}`}>
              <div className="mb-2 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-slate-950">
                    {row.category}
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    {row.section} · {row.count} transaction
                    {row.count === 1 ? "" : "s"}
                  </p>
                </div>
                <p className="text-sm font-bold text-slate-950">
                  {money(row.amount)}
                </p>
              </div>

              <div className="h-3 rounded-full bg-slate-100">
                <div
                  className={`h-3 rounded-full ${tones[index % tones.length]}`}
                  style={{
                    width: `${getBarWidth(row.amount, max)}%`,
                  }}
                />
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
            {emptyMessage}
          </div>
        )}
      </div>
    </div>
  );
}

function TransactionsTable({
  title,
  eyebrow,
  description,
  rows,
  emptyMessage,
  showVoidAction = false,
}: {
  title: string;
  eyebrow: string;
  description: string;
  rows: ReportTransaction[];
  emptyMessage: string;
  showVoidAction?: boolean;
}) {
  return (
    <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            {eyebrow}
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        </div>

        <ActionLink href="/admin/financials/plaid" label="Review Banking" />
      </div>

      <div className="mt-6 overflow-hidden rounded-[1.5rem] border border-slate-100">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                  Date
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                  Transaction
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                  Source
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                  Category
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                  Section
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                  Bank Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.18em]">
                  Amount
                </th>
                {showVoidAction ? (
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.18em]">
                    Action
                  </th>
                ) : null}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.length ? (
                rows.map((transaction) => (
                  <tr key={transaction.id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-4 font-semibold text-slate-600">
                      {transaction.date}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-black text-slate-950">
                        {transaction.name}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        {transaction.merchant}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-600">
                      {transaction.source}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={
                          transaction.reviewStatus === "needs_review"
                            ? "rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800"
                            : transaction.manuallyCategorized
                              ? "rounded-full bg-blue-100 px-3 py-1 text-xs font-black text-blue-800"
                              : "rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800"
                        }
                      >
                        {transaction.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-600">
                      {transaction.section}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={
                          transaction.bankStatus === "Pending"
                            ? "rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800"
                            : transaction.bankStatus === "Manual"
                              ? "rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700"
                              : "rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800"
                        }
                      >
                        {transaction.bankStatus}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-4 text-right font-black ${
                        transaction.amount < 0 ? "text-rose-700" : "text-slate-950"
                      }`}
                    >
                      {moneyExact(transaction.amount)}
                    </td>
                    {showVoidAction ? (
                      <td className="px-4 py-4 text-right">
                        <form action={voidManualExpense}>
                          <input
                            type="hidden"
                            name="expenseId"
                            value={transaction.id}
                          />
                          <button
                            type="submit"
                            className="rounded-full border border-rose-100 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                          >
                            Void
                          </button>
                        </form>
                      </td>
                    ) : null}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={showVoidAction ? 8 : 7}
                    className="px-4 py-8 text-center text-slate-600"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AccountingReadinessPanel({ pnl }: { pnl: ProfitLossData }) {
  const items = [
    {
      label: "NFCU Business Accounts",
      status: pnl.totals.connectedAccounts >= 2 ? "ready" : "needs_review",
      detail:
        pnl.totals.connectedAccounts >= 2
          ? `${pnl.totals.connectedAccounts} business accounts are connected for balance and cash activity.`
          : "Connect both NFCU Business Checking and Business Savings for complete cash visibility.",
    },
    {
      label: "Stripe / Booking Payments",
      status: pnl.totals.stripeRevenueCount ? "ready" : "needs_review",
      detail: pnl.totals.stripeRevenueCount
        ? `${pnl.totals.stripeRevenueCount.toLocaleString()} platform-fee revenue rows (${money(pnl.totals.stripePaymentRevenueTotal)}) feed this period.`
        : "No Stripe booking-payment platform fees found in this period yet.",
    },
    {
      label: "Selected Period Activity",
      status: pnl.totals.reportableTransactions ? "ready" : "needs_review",
      detail: `${pnl.totals.reportableTransactions} reportable transactions are included for ${pnl.period.label}.`,
    },
    {
      label: "Manual Operating Expenses",
      status: pnl.totals.manualExpenseCount ? "ready" : "needs_review",
      detail: `${pnl.totals.manualExpenseCount} manual operating expense rows are included in this period.`,
    },
    {
      label: "Growth & Referral Expenses",
      status:
        pnl.totals.growthMarketingExpenseCount ||
        pnl.totals.issuedReferralRewardCount
          ? "ready"
          : "needs_review",
      detail: `${pnl.totals.growthMarketingExpenseCount} campaign cost rows and ${pnl.totals.issuedReferralRewardCount} issued referral reward rows are included from Supabase financial views.`,
    },
    {
      label: "Needs Review Queue",
      status: pnl.totals.needsReviewCount ? "needs_review" : "ready",
      detail: pnl.totals.needsReviewCount
        ? `${pnl.totals.needsReviewCount} transactions need manual categorization before they affect reports.`
        : "All active bank transactions are categorized or intentionally excluded for this period.",
    },
    {
      label: "Bank Status",
      status: pnl.totals.pendingCount ? "needs_review" : "ready",
      detail: `${pnl.totals.postedCount} posted and ${pnl.totals.pendingCount} pending transactions are visible for this period.`,
    },
    {
      label: "Custom P&L Categories",
      status: pnl.totals.customStatementLineCount ? "ready" : "needs_review",
      detail: `${pnl.totals.customStatementLineCount} active custom statement categories are configured.`,
    },
  ] as const;

  const classes = {
    ready: "border-emerald-100 bg-emerald-50 text-emerald-800",
    needs_review: "border-amber-100 bg-amber-50 text-amber-800",
  };

  const readyCount = items.filter((item) => item.status === "ready").length;

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            Stripe + Plaid / Manual P&L Readiness
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
            Report wiring checks
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">
            These checks confirm whether Stripe booking fees, categorized NFCU
            activity, manual operating expenses, and custom P&L categories are
            ready for the selected period.
          </p>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-black text-emerald-800">
          {readyCount}/{items.length} ready
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.label}
            className={`rounded-xl border p-4 ${classes[item.status]}`}
          >
            <p className="text-xs font-black uppercase tracking-[0.16em] opacity-80">
              {item.status.replace("_", " ")}
            </p>
            <h3 className="mt-2 text-base font-black text-slate-950">
              {item.label}
            </h3>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function IntegrationFlowPanel() {
  const steps = [
    "Stripe booking payments record platform-fee revenue (marketplace support), refunds, and disputes.",
    "Plaid sync pulls NFCU Business Checking and Savings transactions.",
    "SitGuru auto-categorizes common bank transactions into report categories.",
    "Admin reviews and manually categorizes anything in Needs Review.",
    "Growth campaign costs and issued referral rewards flow from Supabase financial views into operating expenses.",
    "Manual P&L categories and real operating expenses can be added as backup.",
    "Period filters show daily, weekly, monthly, quarterly, yearly, annual, or all-time performance.",
  ];

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
        Stripe + Bank Feed + Manual Controls
      </p>
      <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
        How SitGuru turns activity into P&L reports
      </h2>
      <div className="mt-6 grid gap-3 lg:grid-cols-5">
        {steps.map((step, index) => (
          <div
            key={step}
            className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-700 text-sm font-black text-white">
              {index + 1}
            </span>
            <p className="mt-4 text-sm font-semibold leading-6 text-slate-600">
              {step}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StatementSection({
  title,
  rows,
  totalLabel,
  totalValue,
}: {
  title: string;
  rows: CategorySummary[];
  totalLabel: string;
  totalValue: number;
}) {
  return (
    <div>
      <div className="border-y border-emerald-100 bg-emerald-50/80 px-4 py-3">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700">
          {title}
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        {rows.length ? (
          rows.map((row) => (
            <div
              key={`${row.type}-${row.section}-${row.category}`}
              className="grid gap-3 px-4 py-4 text-slate-600 sm:grid-cols-[minmax(0,1fr)_140px] sm:items-center"
            >
              <div className="min-w-0">
                <p className="font-bold leading-tight text-slate-950">
                  {row.category}
                </p>
                <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                  {row.section} · {row.count} transaction
                  {row.count === 1 ? "" : "s"}
                </p>
              </div>

              <p className="text-right text-sm font-black tabular-nums text-slate-950 sm:text-base">
                {money(row.amount)}
              </p>
            </div>
          ))
        ) : (
          <div className="px-4 py-4 text-sm text-slate-500">
            No reviewed reportable rows in this section yet.
          </div>
        )}

        <div className="grid grid-cols-[1fr_auto] gap-4 bg-slate-50 px-4 py-3 font-black text-slate-950">
          <p>{totalLabel}</p>
          <p className={totalValue < 0 ? "text-rose-700" : "text-slate-950"}>
            {money(totalValue)}
          </p>
        </div>
      </div>
    </div>
  );
}

function GrowthReferralFinancialsPanel({ pnl }: { pnl: ProfitLossData }) {
  const rows = [
    {
      label: "Campaign Costs",
      value: pnl.totals.growthMarketingExpenseTotal,
      detail: `${pnl.totals.growthMarketingExpenseCount} marketing / advertising / print rows`,
      tone: "border-emerald-100 bg-emerald-50 text-emerald-800",
    },
    {
      label: "Issued Referral Rewards",
      value: pnl.totals.issuedReferralRewardExpenseTotal,
      detail: `${pnl.totals.issuedReferralRewardCount} issued, credited, paid, or completed reward rows`,
      tone: "border-blue-100 bg-blue-50 text-blue-800",
    },
    {
      label: "P&L Growth Expense",
      value: pnl.totals.growthAndReferralExpenseTotal,
      detail: "Included in Total Expenses and Net Income / Loss",
      tone: "border-amber-100 bg-amber-50 text-amber-800",
    },
  ];

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            Growth / Referrals / P&amp;L
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
            Marketing costs and issued rewards now feed Profit &amp; Loss.
          </h2>
          <p className="mt-2 max-w-5xl text-sm leading-6 text-slate-600">
            Campaign costs from <span className="font-black">admin_growth_marketing_expenses</span> and issued referral reward expenses from <span className="font-black">admin_referral_reward_liability</span> are included as operating expenses for the selected period. Pending reward liability stays off the P&amp;L until issued, credited, or paid.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionLink href="/admin/referrals" label="Open Growth & Referrals" primary />
          <ActionLink href="/admin/financials" label="Financial Overview" />
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {rows.map((row) => (
          <div key={row.label} className={`rounded-[1.5rem] border p-5 ${row.tone}`}>
            <p className="text-xs font-black uppercase tracking-[0.18em] opacity-80">
              {row.label}
            </p>
            <p className="mt-3 text-3xl font-black tracking-tight text-slate-950">
              {money(row.value)}
            </p>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
              {row.detail}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-[1.5rem] border border-slate-100">
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-600">
            Recent growth/referral rows included in P&amp;L
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white text-slate-600">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">Date</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">Item</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">Category</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">Section</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.18em]">Amount</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white">
              {pnl.recentGrowthExpenses.length ? (
                pnl.recentGrowthExpenses.map((transaction) => (
                  <tr key={transaction.id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-4 font-semibold text-slate-600">{transaction.date}</td>
                    <td className="px-4 py-4">
                      <p className="font-black text-slate-950">{transaction.name}</p>
                      <p className="mt-1 text-xs font-semibold text-slate-500">{transaction.merchant}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
                        {transaction.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-600">{transaction.section}</td>
                    <td className="px-4 py-4 text-right font-black text-rose-700">{moneyExact(transaction.amount)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-600">
                    No campaign costs or issued referral rewards are included in this selected P&amp;L period yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function ManualControlsPanel({ pnl }: { pnl: ProfitLossData }) {
  return (
    <section className="grid gap-8 xl:grid-cols-[1fr_1fr]">
      <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
              Add P&L Category
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
              Add manual statement categories.
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Use this when you need a new P&L line available for reports, CPA
              review, or future category mapping.
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-[#fbfefd] px-4 py-3 text-sm font-bold text-slate-600">
            {pnl.totals.customStatementLineCount > 0
              ? `${pnl.totals.customStatementLineCount} active custom categories`
              : "No custom categories yet"}
          </div>
        </div>

        <form
          action={addStatementLine}
          className="mt-6 grid gap-4 2xl:grid-cols-[1fr_1fr_auto]"
        >
          <div>
            <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Category Preset
            </label>
            <select
              name="preset"
              className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              defaultValue=""
              required
            >
              <option value="" disabled>
                Choose category...
              </option>
              {STATEMENT_CATEGORY_PRESETS.map((item) => (
                <option
                  key={`${item.section}:${item.categoryMatch}`}
                  value={`${item.section}:${item.categoryMatch}`}
                >
                  {item.section.replaceAll("_", " ")} — {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Optional Custom Name
            </label>
            <input
              name="customLabel"
              type="text"
              placeholder="Example: Domains, Hosting, Photos..."
              className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            />
          </div>

          <button
            type="submit"
            className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-black text-white shadow-lg shadow-emerald-700/10 transition hover:bg-emerald-800 xl:self-end"
          >
            Add Category
          </button>
        </form>

        <div className="mt-6 overflow-hidden rounded-[1.5rem] border border-slate-100">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                    Label
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                    Section
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                    Match
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.18em]">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 bg-white">
                {pnl.statementLines.length ? (
                  pnl.statementLines.map((line) => (
                    <tr key={line.id}>
                      <td className="px-4 py-4 font-black text-slate-950">
                        {line.label}
                      </td>
                      <td className="px-4 py-4 font-semibold capitalize text-slate-600">
                        {line.section.replaceAll("_", " ")}
                      </td>
                      <td className="px-4 py-4 font-semibold text-slate-600">
                        {line.categoryMatch || "—"}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <form action={deleteStatementLine}>
                          <input type="hidden" name="lineId" value={line.id} />
                          <button
                            type="submit"
                            className="rounded-full border border-rose-100 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                          >
                            Deactivate
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-slate-600"
                    >
                      No custom P&L categories have been added yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
          Add Real Operating Expense
        </p>
        <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
          Add expenses manually when needed.
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Use this for expenses that do not come through Plaid yet, cleanup
          entries, CPA adjustments, or one-off admin costs.
        </p>

        <form action={addManualExpense} className="mt-6 grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">Actual expense date
              <input type="date" name="expenseDate" required className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900" />
            </label>
            <label className="text-xs font-semibold text-slate-600">Payment method
              <select name="expensePaymentMethod" required defaultValue="" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900">
                <option value="" disabled>Choose payment method</option><option>ACH</option><option>Card</option><option>Cash</option><option>Check</option><option>Other</option>
              </select>
            </label>
          </div>
          <p className="text-xs text-amber-800">Only add expenses not already recorded in bank, processor, HR or referral sources. Review any owner-paid amount against capital or reimbursement records.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Expense Name
              </label>
              <input
                name="expenseName"
                type="text"
                placeholder="Example: GoDaddy renewal"
                className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Amount
              </label>
              <input
                name="expenseAmount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_1.2fr_auto]">
            <div>
              <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Category
              </label>
              <select
                name="expenseCategory"
                defaultValue=""
                className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                required
              >
                <option value="" disabled>
                  Choose category...
                </option>
                {MANUAL_EXPENSE_CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Optional Note
              </label>
              <input
                name="expenseDescription"
                type="text"
                placeholder="Optional detail"
                className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-black text-white shadow-lg shadow-emerald-700/10 transition hover:bg-emerald-800 sm:self-end"
            >
              Add Expense
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default async function AdminProfitLossPage({
  searchParams,
}: AdminProfitLossPageProps) {
  const params = await searchParams;
  const selectedPeriod = getPeriodKey(params?.period);
  const actor = await getAdminIdentity();

  if (!actor?.canAccessFinancials) {
    return (
      <div className="min-h-screen bg-[#f7fbf8] px-6 py-10 text-slate-950">
        <div className="mx-auto max-w-3xl rounded-[2rem] border border-rose-100 bg-white p-8 shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.24em] text-rose-700">
            Access Restricted
          </p>
          <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950">
            Financial access required.
          </h1>
          <p className="mt-3 text-sm font-semibold leading-6 text-slate-600">
            Sign in with a finance-enabled admin account to view SitGuru Profit
            & Loss reports.
          </p>
        </div>
      </div>
    );
  }

  const pnl = await getProfitLossData(selectedPeriod);

  const maxVisualValue = Math.max(
    pnl.totals.totalRevenue,
    pnl.totals.totalExpenses,
    Math.abs(pnl.totals.netIncome),
    1,
  );

  const visualRows = [
    {
      label: "Revenue",
      value: pnl.totals.totalRevenue,
      detail: `${pnl.revenueByCategory.length} revenue categories`,
      tone: "bg-emerald-400",
    },
    {
      label: "Expenses",
      value: pnl.totals.totalExpenses,
      detail: `${pnl.expenseByCategory.length} expense categories`,
      tone: "bg-amber-400",
    },
    {
      label: pnl.totals.netIncome >= 0 ? "Net Income" : "Net Loss",
      value: Math.abs(pnl.totals.netIncome),
      detail: `${percent(pnl.totals.netMargin)} net margin`,
      tone: pnl.totals.netIncome >= 0 ? "bg-violet-400" : "bg-rose-400",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f7fbf8] px-3 py-4 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1640px] space-y-5 sm:space-y-6">
        <section className="overflow-hidden rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(420px,680px)] 2xl:items-start">
            <div className="max-w-5xl self-center">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-700">
                Admin / Financials / Profit & Loss
              </p>

              <h1 className="mt-3 max-w-4xl text-4xl font-black leading-[0.95] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                SitGuru Profit & Loss by period.
              </h1>

              <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">
                View daily, weekly, monthly, quarterly, yearly, annual, or
                all-time Profit &amp; Loss using Stripe booking fees, categorized
                NFCU transactions, growth/referral costs, and manual operating
                expenses.
              </p>

              <div className="mt-5">
                <PeriodSelector currentPeriod={pnl.period.key} />
              </div>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
                  Statement Wiring
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    ["Cash Flow", "/admin/financials/cash-flow"],
                    ["Balance Sheet", "/admin/financials/balance-sheet"],
                    ["General Ledger", "/admin/financials/general-ledger"],
                    ["Reconciliation", "/admin/financials/reconciliation"],
                    ["Payment Gateway", "/admin/financials/payment-gateway"],
                    ["Plaid Banking", "/admin/financials/plaid"],
                    ["Payouts", "/admin/financials/payouts"],
                  ].map(([label, href]) => (
                    <Link
                      key={href}
                      href={href}
                      className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-800 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-sm font-black text-emerald-950">
                  Viewing: {pnl.period.label}
                </p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wide text-emerald-700">
                  {pnl.period.comparisonLabel}
                </p>
              </div>

              {pnl.totals.needsReviewCount ? (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-black text-amber-900">
                    {pnl.totals.needsReviewCount} transaction
                    {pnl.totals.needsReviewCount === 1 ? "" : "s"} need review
                    before they affect this period’s reports.
                  </p>
                  <Link
                    href="/admin/financials/plaid?filter=needs_review"
                    className="mt-3 inline-flex rounded-2xl bg-amber-600 px-4 py-2 text-xs font-black text-white transition hover:bg-amber-700"
                  >
                    Review Banking Categories
                  </Link>
                </div>
              ) : null}
            </div>

            <ProfitLossExportActions
              initialStartDate={
                pnl.period.start
                  ? pnl.period.start.toISOString().slice(0, 10)
                  : undefined
              }
              initialEndDate={
                pnl.period.end
                  ? pnl.period.end.toISOString().slice(0, 10)
                  : undefined
              }
            />
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Total Revenue"
              value={money(pnl.totals.totalRevenue)}
              change={getMetricChange(
                pnl.totals.totalRevenue,
                pnl.previousMetrics.totalRevenue,
                "money",
              )}
              comparisonLabel={pnl.period.comparisonLabel}
              detail={`${pnl.revenueByCategory.length} Stripe/payment revenue categories. Bank income excluded: ${money(pnl.totals.bankIncomeNotRevenueTotal)}.`}
              tone="emerald"
            />

            <StatCard
              label="Total Expenses"
              value={money(pnl.totals.totalExpenses)}
              change={getMetricChange(
                pnl.totals.totalExpenses,
                pnl.previousMetrics.totalExpenses,
                "money",
              )}
              comparisonLabel={pnl.period.comparisonLabel}
              detail={`${money(pnl.totals.plaidExpenses)} bank-fed + ${money(pnl.totals.manualExpenses)} manual + ${money(pnl.totals.growthAndReferralExpenseTotal)} growth/referral expenses.`}
              tone="amber"
            />

            <StatCard
              label="Net Income / Loss"
              value={money(pnl.totals.netIncome)}
              change={getMetricChange(
                pnl.totals.netIncome,
                pnl.previousMetrics.netIncome,
                "money",
              )}
              comparisonLabel={pnl.period.comparisonLabel}
              detail={`${percent(pnl.totals.netMargin)} net margin.`}
              tone={pnl.totals.netIncome >= 0 ? "violet" : "rose"}
            />

            <StatCard
              label="Reportable Transactions"
              value={pnl.totals.reportableTransactions.toLocaleString()}
              change={getMetricChange(
                pnl.totals.reportableTransactions,
                pnl.previousMetrics.reportableTransactions,
                "number",
              )}
              comparisonLabel={pnl.period.comparisonLabel}
              detail={`${pnl.totals.stripeRevenueCount.toLocaleString()} Stripe revenue rows, ${pnl.totals.manualExpenseCount.toLocaleString()} manual expenses, and ${(
                pnl.totals.growthMarketingExpenseCount +
                pnl.totals.issuedReferralRewardCount
              ).toLocaleString()} growth/referral rows.`}
              tone="sky"
            />

            <StatCard
              label="Current Cash Flow"
              value={money(pnl.totals.cashFlow)}
              change={getMetricChange(
                pnl.totals.cashFlow,
                pnl.previousMetrics.cashFlow,
                "money",
              )}
              comparisonLabel={pnl.period.comparisonLabel}
              detail={
                pnl.totals.cashFlow >= 0
                  ? "Positive cash flow for selected period."
                  : "Negative cash flow for selected period."
              }
              tone={pnl.totals.cashFlow >= 0 ? "emerald" : "rose"}
            />
          </div>
        </section>

        <AccountingReadinessPanel pnl={pnl} />

        <IntegrationFlowPanel />

        <GrowthReferralFinancialsPanel pnl={pnl} />

        <ManualControlsPanel pnl={pnl} />

        <section className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="overflow-hidden rounded-[2rem] border border-emerald-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                Consolidated Statement
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
                {pnl.period.label} Statement of Operations
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                This statement uses Stripe/payment rows for revenue. Plaid/NFCU bank income, owner deposits, and transfers stay out of revenue until matched to actual customer payment records.
              </p>
            </div>

            <div className="p-4 sm:p-6">
              <div className="overflow-hidden rounded-[1.5rem] border border-slate-100 bg-[#fbfefd]">
                <div className="hidden grid-cols-[minmax(0,1fr)_140px] gap-4 border-b border-slate-100 bg-slate-50 px-4 py-4 sm:grid">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-950">
                    Line Item
                  </p>
                  <p className="text-right text-xs font-black uppercase tracking-[0.2em] text-slate-950">
                    Current
                  </p>
                </div>

                <StatementSection
                  title="Revenue"
                  rows={pnl.revenueByCategory}
                  totalLabel="Total Revenue"
                  totalValue={pnl.totals.totalRevenue}
                />

                <StatementSection
                  title="Expenses"
                  rows={pnl.expenseByCategory}
                  totalLabel="Total Expenses"
                  totalValue={pnl.totals.totalExpenses}
                />

                <div className="grid grid-cols-[1fr_auto] gap-4 border-t border-emerald-400/30 bg-emerald-50 px-4 py-4 font-black text-slate-950">
                  <p>Net Income / Loss</p>
                  <p
                    className={
                      pnl.totals.netIncome < 0
                        ? "text-rose-700"
                        : "text-slate-950"
                    }
                  >
                    {money(pnl.totals.netIncome)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                Visual P&L Summary
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
                Revenue, expenses, and net result.
              </h2>

              <div className="mt-6 space-y-5">
                {visualRows.map((row) => (
                  <SummaryBar
                    key={row.label}
                    label={row.label}
                    value={row.value}
                    max={maxVisualValue}
                    tone={row.tone}
                  />
                ))}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Bank Transactions
                  </p>
                  <p className="mt-2 text-xl font-black text-slate-950">
                    {pnl.totals.totalBankTransactions.toLocaleString()}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Available Balance
                  </p>
                  <p className="mt-2 text-xl font-black text-slate-950">
                    {moneyExact(pnl.totals.availableBalance)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Manual Expenses
                  </p>
                  <p className="mt-2 text-xl font-black text-slate-950">
                    {money(pnl.totals.manualExpenses)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Custom Categories
                  </p>
                  <p className="mt-2 text-xl font-black text-slate-950">
                    {pnl.totals.customStatementLineCount.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <CategoryBreakdown
              title="Expense Sections"
              description="Expenses grouped by report section from bank-fed and manual categories."
              rows={pnl.expenseBySection}
              emptyMessage="No reviewed expense transactions, Stripe fees/refunds, or manual expenses are available for this period."
            />
          </div>
        </section>

        <section className="grid gap-8 xl:grid-cols-2">
          <CategoryBreakdown
            title="Revenue Detail"
            description="Stripe/payment revenue categories that feed the P&L for this period. Bank deposits and owner transfers are intentionally excluded from revenue."
            rows={pnl.revenueByCategory}
            emptyMessage="No Stripe/payment customer revenue is available for this period."
          />

          <CategoryBreakdown
            title="Expense Detail"
            description="Reviewed bank expenses, Stripe fees/refunds, and manual expense categories that feed the P&L for this period."
            rows={pnl.expenseByCategory}
            emptyMessage="No reviewed expense transactions, Stripe fees/refunds, or manual expenses are available for this period."
          />
        </section>

        <TransactionsTable
          eyebrow="Recent Report Activity"
          title="Transactions included in P&L"
          description="These Stripe/payment revenue rows, reviewed bank expenses, Stripe fees/refunds, and manual expenses are included in the selected period."
          rows={pnl.recentReportTransactions}
          emptyMessage="No Stripe/payment revenue, reviewed bank expenses, or manual transactions are included in this period yet."
        />

        <TransactionsTable
          eyebrow="Manual Expenses"
          title="Manual operating expenses"
          description="Manual expenses are included in the selected P&L period until voided."
          rows={pnl.recentManualExpenses}
          emptyMessage="No manual operating expenses have been added for this period yet."
          showVoidAction
        />

        <TransactionsTable
          eyebrow="Growth & Referral Expenses"
          title="Campaign costs and issued rewards included in P&L"
          description="These campaign costs and issued referral rewards come from the Growth & Referrals financial Supabase views and are included in expenses for this period."
          rows={pnl.recentGrowthExpenses}
          emptyMessage="No campaign costs or issued referral rewards are included in this period yet."
        />

        <TransactionsTable
          eyebrow="Needs Review"
          title="Transactions not included yet"
          description="These transactions need category review before they can affect this period’s P&L."
          rows={pnl.recentNeedsReview}
          emptyMessage="No transactions are waiting for review in this period."
        />
      </div>
    </div>
  );
}