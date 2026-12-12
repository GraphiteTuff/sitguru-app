import Link from "next/link";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getFinanceAdminIdentity } from "@/lib/admin/financials/access";

import { PERIOD_OPTIONS, SECTION_LABELS, SECTION_OPTIONS, LINE_PRESETS, asTrimmedString, money, moneyExact, getPeriodKey, getMetricChange, getBarWidth, getCashFlowData, type PeriodKey, type CashFlowSectionKey, type CashFlowLine, type CashActivityRow, type CashFlowData } from "@/lib/admin/financials/cash-flow-data";

export const dynamic = "force-dynamic";

type AdminIdentity = {
  id: string;
  email: string;
  role: string;
  canAccessFinancials: boolean;
};

type AdminCashFlowPageProps = {
  searchParams?: Promise<{
    period?: string;
  }>;
};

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

async function writeFinancialAuditLog({
  actor,
  action,
  targetType,
  targetId,
  metadata,
}: {
  actor: AdminIdentity;
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}) {
  const payload = {
    actor_id: actor.id,
    actor_email: actor.email,
    actor_role: actor.role,
    action,
    area: "financials.cash_flow",
    target_type: targetType,
    target_id: targetId || null,
    metadata: metadata || {},
    created_at: new Date().toISOString(),
  };

  try {
    const { error } = await supabaseAdmin
      .from("financial_audit_logs")
      .insert(payload);

    if (!error) return;
  } catch {
    // Keep financial actions from failing if the audit table is not created yet.
  }

  try {
    await supabaseAdmin.from("admin_audit_logs").insert(payload);
  } catch (error) {
    console.warn("Financial audit log skipped:", error);
  }
}

async function addCashFlowLine(formData: FormData) {
  "use server";

  const actor = await requireFinancialAdminAction("add_cash_flow_line");
  if (!actor) return;

  const section = String(formData.get("section") || "").trim();
  const preset = String(formData.get("preset") || "").trim();
  const customLabel = String(formData.get("customLabel") || "").trim();
  const amount = Number(formData.get("amount") || 0);
  const notes = String(formData.get("notes") || "").trim();

  const validSection = SECTION_OPTIONS.some((item) => item.value === section);

  if (!validSection) return;

  const label = customLabel || preset;

  if (!label) return;

  const { data: insertedLine } = await supabaseAdmin
    .from("cash_flow_lines")
    .insert({
      section,
      label,
      amount: Number.isFinite(amount) ? amount : 0,
      notes,
      display_order: 100,
      source: "manual_admin",
      is_active: true,
      created_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  await writeFinancialAuditLog({
    actor,
    action: "add_cash_flow_line",
    targetType: "cash_flow_line",
    targetId: asTrimmedString(
      (insertedLine as Record<string, unknown> | null)?.id,
    ),
    metadata: { section, label, amount, notes },
  });

  revalidatePath("/admin/financials/cash-flow");
}

async function deleteCashFlowLine(formData: FormData) {
  "use server";

  const actor = await requireFinancialAdminAction("deactivate_cash_flow_line");
  if (!actor) return;

  const lineId = String(formData.get("lineId") || "").trim();

  if (!lineId) return;

  await supabaseAdmin
    .from("cash_flow_lines")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", lineId);

  await writeFinancialAuditLog({
    actor,
    action: "deactivate_cash_flow_line",
    targetType: "cash_flow_line",
    targetId: lineId,
  });

  revalidatePath("/admin/financials/cash-flow");
}

function PeriodSelector({ currentPeriod }: { currentPeriod: PeriodKey }) {
  return (
    <div className="flex flex-wrap gap-2">
      {PERIOD_OPTIONS.map((period) => (
        <Link
          key={period.key}
          href={`/admin/financials/cash-flow?period=${period.key}`}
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

function ExportLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-emerald-100 bg-white px-3 py-2 text-center text-xs font-black text-emerald-800 shadow-sm transition hover:bg-emerald-50"
    >
      {label}
    </Link>
  );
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

function SummaryBar({
  label,
  value,
  max,
  tone,
  detail,
}: {
  label: string;
  value: number;
  max: number;
  tone: string;
  detail: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-950">{label}</p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <p
          className={`text-sm font-bold ${
            value < 0 ? "text-rose-700" : "text-slate-950"
          }`}
        >
          {money(value)}
        </p>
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

function CashFlowSection({
  title,
  lines,
  totalLabel,
  totalValue,
}: {
  title: string;
  lines: CashFlowLine[];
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
        {lines.length ? (
          lines.map((line) => (
            <div
              key={line.id}
              className="grid gap-3 px-4 py-4 text-slate-600 sm:grid-cols-[minmax(0,1fr)_140px_110px] sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold leading-tight text-slate-950">
                    {line.label}
                  </p>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] ${
                      line.isSaved
                        ? "border-blue-100 bg-blue-50 text-blue-700"
                        : "border-emerald-100 bg-white text-emerald-700"
                    }`}
                  >
                    {line.isSaved ? "Custom" : "Core"}
                  </span>
                </div>

                {line.notes ? (
                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                    {line.notes}
                  </p>
                ) : null}

                <p className="mt-1 text-[11px] font-black uppercase tracking-[0.12em] text-slate-400">
                  {line.source}
                </p>
              </div>

              <p
                className={`text-right text-sm font-black tabular-nums sm:text-base ${
                  line.amount < 0 ? "text-rose-700" : "text-slate-950"
                }`}
              >
                {moneyExact(line.amount)}
              </p>

              <div className="flex justify-end">
                {line.isSaved ? (
                  <form action={deleteCashFlowLine}>
                    <input type="hidden" name="lineId" value={line.dbId} />
                    <button
                      type="submit"
                      className="rounded-full border border-rose-100 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                    >
                      Deactivate
                    </button>
                  </form>
                ) : (
                  <span className="rounded-full border border-slate-100 bg-white px-3 py-1.5 text-xs font-bold text-slate-500">
                    Locked
                  </span>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="px-4 py-4 text-sm text-slate-500">
            No lines added in this section yet.
          </div>
        )}

        <div className="grid grid-cols-[1fr_auto] gap-4 bg-slate-50 px-4 py-3 font-black text-slate-950">
          <p>{totalLabel}</p>
          <p className={totalValue < 0 ? "text-rose-700" : "text-slate-950"}>
            {moneyExact(totalValue)}
          </p>
        </div>
      </div>
    </div>
  );
}

function CashActivityTable({
  title,
  eyebrow,
  description,
  rows,
  emptyMessage,
}: {
  title: string;
  eyebrow: string;
  description: string;
  rows: CashActivityRow[];
  emptyMessage: string;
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
                  Category
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                  Type
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
                  Bank Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.18em]">
                  Cash Impact
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.length ? (
                rows.map((row) => (
                  <tr key={row.id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-4 font-semibold text-slate-600">
                      {row.date}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-black text-slate-950">
                        {row.description}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        {row.merchant} · {row.source}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">
                        {row.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-semibold capitalize text-slate-600">
                      {row.type.replaceAll("_", " ")}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={
                          row.bankStatus === "Pending"
                            ? "rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800"
                            : row.bankStatus === "Manual"
                              ? "rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700"
                              : "rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800"
                        }
                      >
                        {row.bankStatus}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-4 text-right font-black ${
                        row.amount < 0 ? "text-rose-700" : "text-slate-950"
                      }`}
                    >
                      {moneyExact(row.amount)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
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

function ReadinessPanel({ cashFlow }: { cashFlow: CashFlowData }) {
  const items = [
    {
      label: "NFCU Business Accounts",
      ready: cashFlow.totals.connectedAccounts >= 2,
      detail:
        cashFlow.totals.connectedAccounts >= 2
          ? `${cashFlow.totals.connectedAccounts} business accounts are connected for ${process.env.PLAID_ENV || "production"}.`
          : "Connect NFCU Business Checking and Business Savings.",
    },
    {
      label: "Cash Flow Transactions",
      ready: cashFlow.totals.reportableTransactions > 0,
      detail: `${cashFlow.totals.reportableTransactions} cash-flow-ready rows are included for ${cashFlow.period.label}.`,
    },
    {
      label: "Stripe Payout Deposits",
      ready: cashFlow.totals.stripePayoutDepositCount > 0,
      detail: cashFlow.totals.stripePayoutDepositCount
        ? `${cashFlow.totals.stripePayoutDepositCount} Stripe payout deposit${cashFlow.totals.stripePayoutDepositCount === 1 ? "" : "s"} (${moneyExact(cashFlow.totals.stripePayoutDeposits)}) matched inside bank cash-in.`
        : "No Stripe payout deposits matched in NFCU bank cash-in for this period yet.",
    },
    {
      label: "Needs Review Queue",
      ready: cashFlow.totals.needsReviewCount === 0,
      detail: cashFlow.totals.needsReviewCount
        ? `${cashFlow.totals.needsReviewCount} transactions need review before they can affect cash reporting.`
        : "No cash transactions are waiting for review in this period.",
    },
    {
      label: "Manual Expenses",
      ready: cashFlow.totals.manualExpenseCount > 0,
      detail: `${cashFlow.totals.manualExpenseCount} manual expense rows are included in this period.`,
    },
    {
      label: "Growth / Referral Cash Out",
      ready: cashFlow.totals.growthReferralCashOut > 0,
      detail: `${money(cashFlow.totals.growthMarketingCashOut)} campaign cash out and ${money(cashFlow.totals.issuedReferralRewardCashOut)} issued referral rewards are included.`,
    },
    {
      label: "Transfer Visibility",
      ready: cashFlow.totals.transferIn > 0 || cashFlow.totals.transferOut > 0,
      detail: `${money(cashFlow.totals.transferIn)} transfer in and ${money(cashFlow.totals.transferOut)} transfer out.`,
    },
    {
      label: "Cash Position",
      ready:
        cashFlow.totals.currentBalance !== 0 ||
        cashFlow.totals.availableBalance !== 0,
      detail: `${moneyExact(cashFlow.totals.currentBalance)} current cash and ${moneyExact(cashFlow.totals.availableBalance)} available cash.`,
    },
  ];

  const readyCount = items.filter((item) => item.ready).length;

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            Cash Flow Readiness
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
            Bank feed, Stripe deposits, and reporting checks
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">
            This checks whether NFCU business accounts, Stripe payout deposits,
            categorized cash activity, manual expenses, transfers, and cash
            balances are ready for the selected period. Bank cash-in is cash
            movement only; Stripe/payments drive P&L revenue.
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
            className={`rounded-xl border p-4 ${
              item.ready
                ? "border-emerald-100 bg-emerald-50 text-emerald-800"
                : "border-amber-100 bg-amber-50 text-amber-800"
            }`}
          >
            <p className="text-xs font-black uppercase tracking-[0.16em] opacity-80">
              {item.ready ? "Ready" : "Needs Review"}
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

function AddCashFlowLinePanel({ cashFlow }: { cashFlow: CashFlowData }) {
  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            Manual Cash Flow Controls
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
            Add operating, investing, financing, transfer, or cash-position
            lines.
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Use this for one-off cash adjustments, loans, owner contributions,
            platform investment, reserve transfers, or beginning cash entries.
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 bg-[#fbfefd] px-4 py-3 text-sm font-bold text-slate-600">
          {cashFlow.totals.customLineCount > 0
            ? `${cashFlow.totals.customLineCount} saved cash flow lines`
            : "Using core lines only"}
        </div>
      </div>

      <form action={addCashFlowLine} className="mt-6 grid gap-4 xl:grid-cols-2">
        <div>
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Section
          </label>
          <select
            name="section"
            defaultValue=""
            className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            required
          >
            <option value="" disabled>
              Choose section...
            </option>
            {SECTION_OPTIONS.map((section) => (
              <option key={section.value} value={section.value}>
                {section.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Preset Label
          </label>
          <select
            name="preset"
            defaultValue=""
            className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
          >
            <option value="">Optional preset...</option>
            {LINE_PRESETS.map((item) => (
              <option key={`${item.section}-${item.label}`} value={item.label}>
                {SECTION_LABELS[item.section as CashFlowSectionKey]} —{" "}
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Custom Label
          </label>
          <input
            name="customLabel"
            type="text"
            placeholder="Example: Owner Contribution, Loan Received..."
            className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Amount
          </label>
          <input
            name="amount"
            type="number"
            step="0.01"
            placeholder="0.00"
            className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
          />
        </div>

        <div className="xl:col-span-2">
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Notes
          </label>
          <input
            name="notes"
            type="text"
            placeholder="Optional notes"
            className="mt-2 w-full rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
          />
        </div>

        <button
          type="submit"
          className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-black text-white shadow-lg shadow-emerald-700/10 transition hover:bg-emerald-800 xl:col-span-2"
        >
          Add Cash Flow Line
        </button>
      </form>
    </section>
  );
}

export default async function AdminCashFlowPage({
  searchParams,
}: AdminCashFlowPageProps) {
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
            Sign in with a finance-enabled admin account to view SitGuru Cash
            Flow reports.
          </p>
        </div>
      </div>
    );
  }

  const cashFlow = await getCashFlowData(selectedPeriod);

  const exportStartDate = cashFlow.period.start
    ? cashFlow.period.start.toISOString().slice(0, 10)
    : "";
  const exportEndDate = cashFlow.period.end
    ? cashFlow.period.end.toISOString().slice(0, 10)
    : "";
  const exportDateQuery =
    exportStartDate || exportEndDate
      ? `&startDate=${exportStartDate}&endDate=${exportEndDate}`
      : "";

  const visualRows = [
    {
      label: "Cash In",
      value: cashFlow.totals.cashIn,
      detail:
        "Reviewed bank cash-in, owner contributions, and positive financing cash movement. This is cash movement, not P&L revenue.",
      tone: "bg-emerald-400",
    },
    {
      label: "Cash Out",
      value: -Math.abs(cashFlow.totals.cashOut),
      detail:
        "Expenses, manual expenses, growth marketing, issued rewards, owner draws, and negative financing movement.",
      tone: "bg-rose-400",
    },
    {
      label: "Net Operating Cash",
      value: cashFlow.totals.netOperatingCash,
      detail: "Operating cash in minus operating cash out and manual expenses.",
      tone:
        cashFlow.totals.netOperatingCash >= 0
          ? "bg-emerald-400"
          : "bg-rose-400",
    },
    {
      label: "Net Change in Cash",
      value: cashFlow.totals.netChangeInCash,
      detail:
        "Operating + investing + financing movement. Transfers are shown separately.",
      tone:
        cashFlow.totals.netChangeInCash >= 0 ? "bg-violet-400" : "bg-amber-400",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f7fbf8] px-3 py-4 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1640px] space-y-5 sm:space-y-6">
        <section className="overflow-hidden rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(420px,620px)] 2xl:items-start">
            <div className="max-w-5xl self-center">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-700">
                Admin / Financials / Cash Flow
              </p>

              <h1 className="mt-3 max-w-4xl text-4xl font-black leading-[0.95] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                SitGuru Cash Flow by period.
              </h1>

              <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">
                Tracks real cash movement from NFCU Business Checking and
                Business Savings, including reviewed bank credits, Stripe payout
                deposits, expenses, owner contributions, owner draws, transfers,
                manual expenses, growth marketing cash out, issued referral
                rewards, pending activity, and current cash position.
              </p>

              <div className="mt-5">
                <PeriodSelector currentPeriod={cashFlow.period.key} />
              </div>

              <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-sm font-black text-emerald-950">
                  Viewing: {cashFlow.period.label}
                </p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wide text-emerald-700">
                  {cashFlow.period.comparisonLabel}
                </p>
              </div>

              {cashFlow.totals.needsReviewCount ? (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-black text-amber-900">
                    {cashFlow.totals.needsReviewCount} transaction
                    {cashFlow.totals.needsReviewCount === 1 ? "" : "s"} need
                    review before they affect this cash flow report.
                  </p>
                  <Link
                    href="/admin/financials/plaid"
                    className="mt-3 inline-flex rounded-full bg-amber-600 px-4 py-2 text-xs font-black text-white transition hover:bg-amber-700"
                  >
                    Review Banking Categories
                  </Link>
                </div>
              ) : null}
            </div>

            <div className="rounded-[1.5rem] border border-emerald-100 bg-[#fbfefd] p-4 shadow-sm">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">
                Cash Flow Actions
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <ActionLink href="/admin/financials" label="Financials" />
                <ActionLink href="/admin/financials/profit-loss" label="P&L" />
                <ActionLink
                  href="/admin/financials/balance-sheet"
                  label="Balance Sheet"
                />
                <ActionLink href="/admin/financials/payment-gateway" label="Payment Gateway" />
                <ActionLink href="/admin/financials/plaid" label="Banking" />
                <ActionLink
                  href="/admin/financials/reconciliation"
                  label="Reconcile"
                  primary
                />
              </div>

              <div className="mt-4 rounded-xl border border-slate-100 bg-white p-3">
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
                  Export Statement
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <ExportLink
                    href={`/api/admin/financials/cash-flow/export?format=csv${exportDateQuery}`}
                    label="CSV"
                  />
                  <ExportLink
                    href={`/api/admin/financials/cash-flow/export?format=excel${exportDateQuery}`}
                    label="Excel"
                  />
                  <ExportLink
                    href={`/api/admin/financials/cash-flow/export?format=word${exportDateQuery}`}
                    label="Word"
                  />
                  <ExportLink
                    href={`/api/admin/financials/cash-flow/export?format=pdf${exportDateQuery}`}
                    label="PDF"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Cash In"
              value={moneyExact(cashFlow.totals.cashIn)}
              change={getMetricChange(
                cashFlow.totals.cashIn,
                cashFlow.previousMetrics.cashIn,
              )}
              comparisonLabel={cashFlow.period.comparisonLabel}
              detail={`Reviewed bank cash-in includes ${moneyExact(cashFlow.totals.stripePayoutDeposits)} Stripe payout deposits. Stripe/payments drive P&L revenue.`}
              tone="emerald"
            />

            <StatCard
              label="Cash Out"
              value={moneyExact(cashFlow.totals.cashOut)}
              change={getMetricChange(
                cashFlow.totals.cashOut,
                cashFlow.previousMetrics.cashOut,
              )}
              comparisonLabel={cashFlow.period.comparisonLabel}
              detail="Expenses, manual expenses, growth marketing, issued referral rewards, owner draws, and cash outflows."
              tone="rose"
            />

            <StatCard
              label="Net Cash Flow"
              value={moneyExact(cashFlow.totals.netChangeInCash)}
              change={getMetricChange(
                cashFlow.totals.netChangeInCash,
                cashFlow.previousMetrics.netChangeInCash,
              )}
              comparisonLabel={cashFlow.period.comparisonLabel}
              detail="Operating + investing + financing movement."
              tone={cashFlow.totals.netChangeInCash >= 0 ? "violet" : "amber"}
            />

            <StatCard
              label="Reportable Transactions"
              value={cashFlow.totals.reportableTransactions.toLocaleString()}
              detail={`${cashFlow.totals.postedCount} posted, ${cashFlow.totals.pendingCount} pending, ${cashFlow.totals.manualExpenseCount} manual expenses.`}
              tone="sky"
            />

            <StatCard
              label="Current Cash Position"
              value={moneyExact(cashFlow.totals.currentBalance)}
              detail={`${moneyExact(cashFlow.totals.availableBalance)} available across NFCU Business Checking/Savings.`}
              tone="emerald"
            />
          </div>
        </section>

        <ReadinessPanel cashFlow={cashFlow} />

        <section className="grid gap-8 xl:grid-cols-[1fr_1fr]">
          <AddCashFlowLinePanel cashFlow={cashFlow} />

          <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
              Cash Flow Visuals
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
              Cash in, cash out, and net movement.
            </h2>

            <div className="mt-6 space-y-5">
              {visualRows.map((row) => (
                <SummaryBar
                  key={row.label}
                  label={row.label}
                  value={row.value}
                  max={cashFlow.totals.maxVisualValue}
                  tone={row.tone}
                  detail={row.detail}
                />
              ))}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Beginning Cash
                </p>
                <p className="mt-2 text-2xl font-black text-slate-950">
                  {moneyExact(cashFlow.totals.beginningCash)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Ending Cash
                </p>
                <p className="mt-2 text-2xl font-black text-slate-950">
                  {moneyExact(cashFlow.totals.endingCash)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Transfers In / Out
                </p>
                <p className="mt-2 text-xl font-black text-slate-950">
                  {money(cashFlow.totals.transferIn)} /{" "}
                  {money(cashFlow.totals.transferOut)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Owner Equity Movement
                </p>
                <p className="mt-2 text-xl font-black text-slate-950">
                  {money(
                    cashFlow.totals.ownerContributions -
                      cashFlow.totals.ownerDraws,
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="overflow-hidden rounded-[2rem] border border-emerald-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                Consolidated Statement
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
                {cashFlow.period.label} Statement of Cash Flows
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Current SitGuru cash flow statement from NFCU business bank
                activity, reviewed categories, transfer activity, owner equity
                movement, manual expenses, and custom cash flow lines.
              </p>
            </div>

            <div className="p-4 sm:p-6">
              <div className="overflow-hidden rounded-[1.5rem] border border-slate-100 bg-[#fbfefd]">
                <div className="hidden grid-cols-[minmax(0,1fr)_140px_110px] gap-4 border-b border-slate-100 bg-slate-50 px-4 py-4 sm:grid">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-950">
                    Line Item
                  </p>
                  <p className="text-right text-xs font-black uppercase tracking-[0.2em] text-slate-950">
                    Current
                  </p>
                  <p className="text-right text-xs font-black uppercase tracking-[0.2em] text-slate-950">
                    Status
                  </p>
                </div>

                <CashFlowSection
                  title="Operating Activities"
                  lines={cashFlow.operatingLines}
                  totalLabel="Net Cash from Operating Activities"
                  totalValue={cashFlow.totals.netOperatingCash}
                />

                <CashFlowSection
                  title="Investing Activities"
                  lines={cashFlow.investingLines}
                  totalLabel="Net Cash from Investing Activities"
                  totalValue={cashFlow.totals.netInvestingCash}
                />

                <CashFlowSection
                  title="Financing Activities"
                  lines={cashFlow.financingLines}
                  totalLabel="Net Cash from Financing Activities"
                  totalValue={cashFlow.totals.netFinancingCash}
                />

                <CashFlowSection
                  title="Business Account Transfers"
                  lines={cashFlow.transferLines}
                  totalLabel="Net Transfer Movement"
                  totalValue={cashFlow.totals.netTransferCash}
                />

                <div className="grid grid-cols-[1fr_auto] gap-4 border-y border-slate-100 bg-slate-100 px-4 py-3 font-black text-slate-950">
                  <p>Net Change in Cash</p>
                  <p
                    className={
                      cashFlow.totals.netChangeInCash < 0
                        ? "text-rose-700"
                        : "text-slate-950"
                    }
                  >
                    {moneyExact(cashFlow.totals.netChangeInCash)}
                  </p>
                </div>

                <CashFlowSection
                  title="Cash Position"
                  lines={cashFlow.cashPositionLines}
                  totalLabel="Ending Cash Position"
                  totalValue={cashFlow.totals.endingCash}
                />

                <div className="grid grid-cols-[1fr_auto] gap-4 border-t border-emerald-400/30 bg-emerald-50 px-4 py-4 font-black text-slate-950">
                  <p>Available Cash</p>
                  <p>{moneyExact(cashFlow.totals.availableBalance)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                Cash Flow Health
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
                Liquidity and bank movement.
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                    Operating Cash Flow
                  </p>
                  <p
                    className={`mt-2 text-2xl font-black ${
                      cashFlow.totals.netOperatingCash >= 0
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {moneyExact(cashFlow.totals.netOperatingCash)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                    Current Cash
                  </p>
                  <p
                    className={`mt-2 text-2xl font-black ${
                      cashFlow.totals.currentBalance >= 0
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {moneyExact(cashFlow.totals.currentBalance)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                    Stripe Payout Deposits
                  </p>
                  <p className="mt-2 text-2xl font-black text-slate-950">
                    {moneyExact(cashFlow.totals.stripePayoutDeposits)}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    {cashFlow.totals.stripePayoutDepositCount} matched · subset
                    of bank cash-in
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-[#fbfefd] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                    Growth / Referral Cash Out
                  </p>
                  <p className="mt-2 text-2xl font-black text-slate-950">
                    {moneyExact(cashFlow.totals.growthReferralCashOut)}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-700">
                  Cash Flow Note
                </p>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                  Transfers between NFCU Business Checking and Business Savings
                  are shown separately so the bank movement is visible without
                  incorrectly treating transfers as revenue or operating
                  expense. Stripe payout deposits are broken out as a subset of
                  reviewed bank cash-in for reconciliation — they are not added
                  again to net cash. Reviewed bank cash-in stays separate from
                  P&L revenue unless supported by Stripe/payment records.
                </p>
              </div>
            </div>

            <div className="rounded-[2rem] border border-emerald-100 bg-emerald-50 p-5 sm:p-6 lg:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                SitGuru Cash Flow Notes
              </p>
              <p className="mt-3 text-sm font-semibold leading-7 text-slate-700">
                P&L shows profit. Cash Flow shows actual money movement. This
                page includes reviewed bank credits, Stripe payout deposits into
                NFCU, expenses, manual operating expenses, owner equity, owner
                draws, transfers, growth marketing cash out, issued referral
                reward cash out, pending activity, posted bank activity, and
                available cash from NFCU business banking.
              </p>
            </div>
          </div>
        </section>

        <CashActivityTable
          eyebrow="Recent Cash Activity"
          title="Transactions included in cash flow"
          description="Reviewed cash-impacting Plaid/NFCU transactions and manual operating expenses for the selected period. Bank cash-in is shown as cash movement, not platform revenue."
          rows={cashFlow.recentActivity}
          emptyMessage="No reviewed cash-flow activity is available for this period yet."
        />

        <CashActivityTable
          eyebrow="Growth & Referral Cash Out"
          title="Growth costs included in cash flow"
          description="Campaign costs and issued referral rewards from the live Growth & Referrals financial views included as operating cash outflows."
          rows={cashFlow.recentGrowthReferralActivity}
          emptyMessage="No growth marketing expenses or issued referral rewards are included in this period yet."
        />

        <CashActivityTable
          eyebrow="Needs Review"
          title="Transactions not included yet"
          description="These transactions need review before they can affect the cash flow statement."
          rows={cashFlow.needsReviewActivity}
          emptyMessage="No transactions are waiting for review in this period."
        />
      </div>
    </div>
  );
}
