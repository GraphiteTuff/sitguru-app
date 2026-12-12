import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getStripeServer } from "@/lib/stripe/server";
import { selectActiveBusinessAccounts, bankTransactionType, isUnresolvedFunding, bankAmount } from "@/lib/admin/financials/reporting-integrity";

type AnyRow = Record<string, unknown>;

type SafeQueryResponse = {
  data: unknown;
  error: unknown;
};

export type BalanceSectionKey =
  | "current_assets"
  | "non_current_assets"
  | "current_liabilities"
  | "long_term_liabilities"
  | "equity";

type PlaidAccountRow = {
  id: string;
  account_id: string;
  item_id: string;
  name?: string | null;
  official_name?: string | null;
  mask?: string | null;
  type?: string | null;
  subtype?: string | null;
  current_balance?: number | null;
  available_balance?: number | null;
  iso_currency_code?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  plaid_environment?: string | null;
  is_business_account?: boolean | null;
};

type PlaidTransactionRow = {
  id: string;
  transaction_id: string;
  item_id: string;
  account_id: string;
  name?: string | null;
  merchant_name?: string | null;
  amount?: number | null;
  iso_currency_code?: string | null;
  date?: string | null;
  pending?: boolean | null;
  payment_channel?: string | null;
  sitguru_category?: string | null;
  sitguru_category_type?: string | null;
  sitguru_report_section?: string | null;
  sitguru_notes?: string | null;
  review_status?: string | null;
  is_excluded_from_reports?: boolean | null;
  manually_categorized?: boolean | null;
  removed_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type ReferralRewardLiabilityRow = {
  id?: string | null;
  created_at?: string | null;
  normalized_status?: string | null;
  normalized_amount?: number | string | null;
  financial_treatment?: string | null;
  financial_category?: string | null;
  source_table?: string | null;
  [key: string]: unknown;
};

export type BalanceLine = {
  id: string;
  dbId: string;
  isSaved: boolean;
  section: BalanceSectionKey;
  label: string;
  amount: number;
  notes: string;
  displayOrder: number;
  source: "core" | "manual" | "plaid" | "calculated";
};

export type BalanceReadinessItem = {
  label: string;
  status: "ready" | "needs_review" | "missing";
  detail: string;
};

export type BalanceSheetData = {
  currentAssets: BalanceLine[];
  nonCurrentAssets: BalanceLine[];
  currentLiabilities: BalanceLine[];
  longTermLiabilities: BalanceLine[];
  equityLines: BalanceLine[];
  readinessItems: BalanceReadinessItem[];
  recentBankRows: {
    id: string;
    date: string;
    description: string;
    category: string;
    type: string;
    amount: number;
    status: string;
  }[];
  recentManualExpenses: {
    id: string;
    date: string;
    name: string;
    amount: number;
    category: string;
  }[];
  savedLineCount: number;
  totals: {
    businessAccountCount: number;
    businessCheckingBalance: number;
    businessSavingsBalance: number;
    currentCashBalance: number;
    availableCashBalance: number;
    totalCurrentAssets: number;
    totalNonCurrentAssets: number;
    totalAssets: number;
    totalCurrentLiabilities: number;
    totalLongTermLiabilities: number;
    totalLiabilities: number;
    ownerContributions: number;
    ownerDraws: number;
    currentNetIncome: number;
    retainedEarnings: number;
    totalEquity: number;
    liabilitiesPlusEquity: number;
    balanceDifference: number;
    isBalanced: boolean;
    bankTransactionCount: number;
    needsReviewCount: number;
    manualExpenseCount: number;
    trustSafetyReceivableTotal: number;
    pendingReferralRewardLiability: number;
    pawstepReceivable: number;
    bookAndBarkReceivable: number;
    maxVisualValue: number;
  };
};

const CORE_BALANCE_LINES: BalanceLine[] = [
  {
    id: "core-nfcu-business-checking",
    dbId: "",
    isSaved: false,
    section: "current_assets",
    label: "NFCU Business Checking",
    amount: 0,
    notes: "Current balance from connected NFCU Business Checking through Plaid.",
    displayOrder: 5,
    source: "plaid",
  },
  {
    id: "core-nfcu-business-savings",
    dbId: "",
    isSaved: false,
    section: "current_assets",
    label: "NFCU Business Savings",
    amount: 0,
    notes: "Current balance from connected NFCU Business Savings through Plaid.",
    displayOrder: 8,
    source: "plaid",
  },
  {
    id: "core-available-cash",
    dbId: "",
    isSaved: false,
    section: "current_assets",
    label: "Available Cash",
    amount: 0,
    notes: "Available cash across NFCU Business Checking and Savings.",
    displayOrder: 10,
    source: "plaid",
  },
  {
    id: "core-stripe-clearing",
    dbId: "",
    isSaved: false,
    section: "current_assets",
    label: "Stripe Balance / Pending Receipts",
    amount: 0,
    notes: "Live Stripe available + pending balance waiting for payout to NFCU.",
    displayOrder: 15,
    source: "calculated",
  },
  {
    id: "core-trust-safety-receivables",
    dbId: "",
    isSaved: false,
    section: "current_assets",
    label: "Trust & Safety Receivables",
    amount: 0,
    notes: "Outstanding Pawstep and Book & Bark Trust & Safety balances expected to be collected.",
    displayOrder: 30,
    source: "calculated",
  },
  {
    id: "core-pawstep-receivable",
    dbId: "",
    isSaved: false,
    section: "current_assets",
    label: "Pawstep Installment Receivable",
    amount: 0,
    notes: "Remaining Pawstep Plan balances expected through automatic installment payments.",
    displayOrder: 35,
    source: "calculated",
  },
  {
    id: "core-book-bark-receivable",
    dbId: "",
    isSaved: false,
    section: "current_assets",
    label: "Book & Bark Booking Deduction Receivable",
    amount: 0,
    notes: "Remaining Book & Bark balances expected to be recovered from future completed booking payouts.",
    displayOrder: 36,
    source: "calculated",
  },
  {
    id: "core-guru-payouts-payable",
    dbId: "",
    isSaved: false,
    section: "current_liabilities",
    label: "Guru Payouts Payable",
    amount: 0,
    notes: "Pending, scheduled, or approved Guru payouts not yet paid.",
    displayOrder: 10,
    source: "calculated",
  },
  {
    id: "core-sales-tax-payable",
    dbId: "",
    isSaved: false,
    section: "current_liabilities",
    label: "Sales Tax Payable",
    amount: 0,
    notes: "Sales tax collected on Stripe booking payments; not revenue.",
    displayOrder: 15,
    source: "calculated",
  },
  {
    id: "core-pending-referral-reward-liability",
    dbId: "",
    isSaved: false,
    section: "current_liabilities",
    label: "Pending Referral Reward Liability",
    amount: 0,
    notes: "Pending PawPerks, Guru referral, Ambassador, and Partner rewards not yet paid or issued. This stays on the Balance Sheet until earned rewards are paid/credited.",
    displayOrder: 20,
    source: "calculated",
  },
  {
    id: "core-refunds-payable",
    dbId: "",
    isSaved: false,
    section: "current_liabilities",
    label: "Refunds / Disputes Payable",
    amount: 0,
    notes: "Manual or future Stripe-backed refund and dispute exposure.",
    displayOrder: 30,
    source: "calculated",
  },
  {
    id: "core-owner-contributions",
    dbId: "",
    isSaved: false,
    section: "equity",
    label: "Owner Contributions",
    amount: 0,
    notes: "Owner contribution transactions categorized from bank activity.",
    displayOrder: 10,
    source: "calculated",
  },
  {
    id: "core-owner-draws",
    dbId: "",
    isSaved: false,
    section: "equity",
    label: "Owner Draws",
    amount: 0,
    notes: "Owner draw transactions categorized from bank activity.",
    displayOrder: 20,
    source: "calculated",
  },
  {
    id: "core-retained-earnings",
    dbId: "",
    isSaved: false,
    section: "equity",
    label: "Retained Earnings",
    amount: 0,
    notes: "Manual retained earnings or opening balance adjustments can be added below.",
    displayOrder: 30,
    source: "core",
  },
  {
    id: "core-current-net-income",
    dbId: "",
    isSaved: false,
    section: "equity",
    label: "Provisional Net Income / Loss",
    amount: 0,
    notes: "Reviewed posted NFCU activity and manual expenses; not a closed P&L. Confirm manual expenses are not already in bank transactions.",
    displayOrder: 40,
    source: "calculated",
  },
];

function asTrimmedString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function toNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string") {
    const cleaned = value.replace(/[$,%\s,()]/g, "");
    const parsed = Number(cleaned);

    if (Number.isFinite(parsed)) {
      return value.includes("(") && value.includes(")") ? -parsed : parsed;
    }
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function centsToDollars(value: unknown) {
  return toNumber(value) / 100;
}

function money(value: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value || 0));

  return value < 0 ? `(${formatted})` : formatted;
}

function formatDateShort(value?: string | null) {
  if (!value) return "—";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

async function safeRows<T>(
  query: PromiseLike<SafeQueryResponse>,
  label: string,
): Promise<T[]> {
  try {
    const result = await query;

    if (result.error) {
      console.warn(`Balance sheet query skipped for ${label}:`, result.error);
      return [];
    }

    return Array.isArray(result.data) ? (result.data as T[]) : [];
  } catch (error) {
    console.warn(`Balance sheet query skipped for ${label}:`, error);
    return [];
  }
}

function isArchivedRow(row: AnyRow) {
  return Boolean(
    row.deleted_at ||
      row.voided_at ||
      row.archived_at ||
      row.is_deleted === true ||
      row.is_void === true ||
      row.is_active === false,
  );
}

function isBusinessChecking(account: PlaidAccountRow) {
  const name = `${account.name || ""} ${account.official_name || ""}`.toLowerCase();
  const subtype = String(account.subtype || "").toLowerCase();

  return subtype === "checking" && name.includes("business");
}

function isBusinessSavings(account: PlaidAccountRow) {
  const name = `${account.name || ""} ${account.official_name || ""}`.toLowerCase();
  const subtype = String(account.subtype || "").toLowerCase();

  return subtype === "savings" && name.includes("business");
}

function getTransactionType(transaction: PlaidTransactionRow) {
  return bankTransactionType(transaction);
}

function getTransactionCategory(transaction: PlaidTransactionRow) {
  return asTrimmedString(transaction.sitguru_category) || "Uncategorized";
}

function getReviewStatus(transaction: PlaidTransactionRow) {
  return asTrimmedString(transaction.review_status) || "needs_review";
}

function isReviewed(transaction: PlaidTransactionRow) {
  const reviewStatus = getReviewStatus(transaction);
  return reviewStatus === "reviewed" || reviewStatus === "auto_categorized";
}

function isReportableTransaction(transaction: PlaidTransactionRow) {
  return (
    !transaction.removed_at &&
    transaction.pending === false &&
    !transaction.is_excluded_from_reports &&
    isReviewed(transaction) &&
    !isUnresolvedFunding(transaction)
  );
}

function getManualExpenseAmount(row: AnyRow) {
  return (
    toNumber(row.amount) ||
    toNumber(row.total_amount) ||
    toNumber(row.expense_amount) ||
    toNumber(row.cost)
  );
}

function getManualExpenseName(row: AnyRow) {
  return (
    asTrimmedString(row.name) ||
    asTrimmedString(row.vendor) ||
    asTrimmedString(row.description) ||
    "Manual expense"
  );
}

function getManualExpenseDate(row: AnyRow) {
  return (
    asTrimmedString(row.expense_date) ||
    asTrimmedString(row.date) ||
    asTrimmedString(row.created_at)
  );
}

function getManualExpenseCategory(row: AnyRow) {
  return asTrimmedString(row.category) || "Other Expense";
}

function getTrustSafetyPlanKey(purchase: AnyRow) {
  return asTrimmedString(purchase.plan_key).toLowerCase();
}

function isActiveTrustSafetyPurchase(purchase: AnyRow) {
  const paymentStatus = asTrimmedString(purchase.payment_status).toLowerCase();
  const repaymentStatus = asTrimmedString(purchase.repayment_status).toLowerCase();

  return (
    !["canceled", "cancelled", "refunded", "voided", "failed"].includes(
      paymentStatus,
    ) && repaymentStatus !== "canceled"
  );
}

function getTrustSafetyRemainingBalance(purchase: AnyRow) {
  if (!isActiveTrustSafetyPurchase(purchase)) return 0;

  return Math.max(0, centsToDollars(purchase.remaining_balance_cents));
}

function getTrustSafetyBookingDeductionRemaining(purchase: AnyRow) {
  if (!isActiveTrustSafetyPurchase(purchase)) return 0;

  const bookingDeductionRemaining = centsToDollars(
    purchase.booking_deduction_remaining_cents,
  );

  return Math.max(
    0,
    bookingDeductionRemaining || getTrustSafetyRemainingBalance(purchase),
  );
}

function getTrustSafetyReceivableTotal(purchases: AnyRow[]) {
  return purchases.reduce(
    (sum, purchase) => sum + getTrustSafetyRemainingBalance(purchase),
    0,
  );
}

function getTrustSafetyReceivableForPlan(purchases: AnyRow[], planKey: string) {
  return purchases
    .filter((purchase) => getTrustSafetyPlanKey(purchase) === planKey)
    .reduce((sum, purchase) => sum + getTrustSafetyRemainingBalance(purchase), 0);
}

function getTrustSafetyBookingDeductionReceivable(purchases: AnyRow[]) {
  return purchases
    .filter((purchase) => getTrustSafetyPlanKey(purchase) === "book_and_bark_plan")
    .reduce(
      (sum, purchase) => sum + getTrustSafetyBookingDeductionRemaining(purchase),
      0,
    );
}

function isPendingReferralRewardLiability(row: ReferralRewardLiabilityRow) {
  return (
    asTrimmedString(row.financial_treatment).toLowerCase() ===
    "pending_reward_liability"
  );
}

function getReferralRewardLiabilityAmount(row: ReferralRewardLiabilityRow) {
  return Math.max(0, toNumber(row.normalized_amount));
}

function getPendingReferralRewardLiabilityTotal(
  rows: ReferralRewardLiabilityRow[],
) {
  return rows
    .filter(isPendingReferralRewardLiability)
    .reduce((sum, row) => sum + getReferralRewardLiabilityAmount(row), 0);
}

function getManualLineSection(line: AnyRow): BalanceSectionKey {
  const section = asTrimmedString(line.section) as BalanceSectionKey;

  if (
    section === "current_assets" ||
    section === "non_current_assets" ||
    section === "current_liabilities" ||
    section === "long_term_liabilities" ||
    section === "equity"
  ) {
    return section;
  }

  return "current_assets";
}

function normalizeManualLine(line: AnyRow, index: number): BalanceLine {
  const dbId = asTrimmedString(line.id);
  const section = getManualLineSection(line);

  return {
    id: dbId || `${section}-${asTrimmedString(line.label)}-${index}`,
    dbId,
    isSaved: Boolean(dbId),
    section,
    label: asTrimmedString(line.label) || "Balance sheet line",
    amount: toNumber(line.amount),
    notes: asTrimmedString(line.notes),
    displayOrder: toNumber(line.display_order) || 100,
    source: "manual",
  };
}

function buildCoreLines({
  checkingBalance,
  savingsBalance,
  availableCashBalance,
  stripeClearingBalance,
  trustSafetyReceivableTotal,
  pawstepReceivable,
  bookAndBarkReceivable,
  guruPayoutsPayable,
  salesTaxPayable,
  refundsPayable,
  pendingReferralRewardLiability,
  ownerContributions,
  ownerDraws,
  currentNetIncome,
}: {
  checkingBalance: number;
  savingsBalance: number;
  availableCashBalance: number;
  stripeClearingBalance: number;
  trustSafetyReceivableTotal: number;
  pawstepReceivable: number;
  bookAndBarkReceivable: number;
  guruPayoutsPayable: number;
  salesTaxPayable: number;
  refundsPayable: number;
  pendingReferralRewardLiability: number;
  ownerContributions: number;
  ownerDraws: number;
  currentNetIncome: number;
}) {
  // Available cash is a liquidity metric, not an additional asset.
  // Plan-level balances are a breakdown of the total receivable, not extra assets.
  return CORE_BALANCE_LINES.filter((line) => ![
    "core-available-cash", "core-pawstep-receivable", "core-book-bark-receivable",
  ].includes(line.id)).map((line) => {
    if (line.id === "core-nfcu-business-checking") {
      return { ...line, amount: checkingBalance };
    }

    if (line.id === "core-nfcu-business-savings") {
      return { ...line, amount: savingsBalance };
    }

    if (line.id === "core-available-cash") {
      return { ...line, amount: availableCashBalance };
    }

    if (line.id === "core-stripe-clearing") {
      return { ...line, amount: stripeClearingBalance };
    }

    if (line.id === "core-trust-safety-receivables") {
      return { ...line, amount: trustSafetyReceivableTotal };
    }

    if (line.id === "core-pawstep-receivable") {
      return { ...line, amount: pawstepReceivable };
    }

    if (line.id === "core-book-bark-receivable") {
      return { ...line, amount: bookAndBarkReceivable };
    }

    if (line.id === "core-guru-payouts-payable") {
      return { ...line, amount: guruPayoutsPayable };
    }

    if (line.id === "core-sales-tax-payable") {
      return { ...line, amount: salesTaxPayable };
    }

    if (line.id === "core-refunds-payable") {
      return { ...line, amount: refundsPayable };
    }

    if (line.id === "core-pending-referral-reward-liability") {
      return { ...line, amount: pendingReferralRewardLiability };
    }

    if (line.id === "core-owner-contributions") {
      return { ...line, amount: ownerContributions };
    }

    if (line.id === "core-owner-draws") {
      return { ...line, amount: -ownerDraws };
    }

    if (line.id === "core-current-net-income") {
      return { ...line, amount: currentNetIncome };
    }

    return line;
  });
}

function getReadinessItems({
  businessAccountCount,
  bankTransactionCount,
  needsReviewCount,
  manualLineCount,
  totalAssets,
  totalLiabilities,
  totalEquity,
  isBalanced,
  trustSafetyReceivableTotal,
  pendingReferralRewardLiability,
  stripeClearingBalance,
  salesTaxPayable,
}: {
  businessAccountCount: number;
  bankTransactionCount: number;
  needsReviewCount: number;
  manualLineCount: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  isBalanced: boolean;
  trustSafetyReceivableTotal: number;
  pendingReferralRewardLiability: number;
  stripeClearingBalance: number;
  salesTaxPayable: number;
}): BalanceReadinessItem[] {
  return [
    {
      label: "NFCU Business Accounts",
      status: businessAccountCount >= 2 ? "ready" : "needs_review",
      detail:
        businessAccountCount >= 2
          ? `${businessAccountCount} NFCU business accounts are connected through Plaid.`
          : "Connect NFCU Business Checking and Business Savings so cash balances are complete.",
    },
    {
      label: "Stripe Clearing",
      status: stripeClearingBalance > 0 ? "ready" : "needs_review",
      detail: stripeClearingBalance
        ? `${money(stripeClearingBalance)} in Stripe available/pending balance is reflected.`
        : "No live Stripe clearing balance detected yet (check STRIPE_SECRET_KEY / payouts).",
    },
    {
      label: "Bank Transactions",
      status: bankTransactionCount > 0 ? "ready" : "needs_review",
      detail: `${bankTransactionCount.toLocaleString()} NFCU/Plaid transactions are available to support equity, cash, and current net income.`,
    },
    {
      label: "Needs Review Queue",
      status: needsReviewCount === 0 ? "ready" : "needs_review",
      detail: needsReviewCount
        ? `${needsReviewCount.toLocaleString()} bank transactions still need category review.`
        : "No active bank transactions are currently waiting for category review.",
    },
    {
      label: "Manual Balance Lines",
      status: manualLineCount > 0 ? "ready" : "needs_review",
      detail: manualLineCount
        ? `${manualLineCount.toLocaleString()} manual balance sheet rows are saved.`
        : "Add manual rows for owner capital, retained earnings, loans, equipment, opening balances, or CPA adjustments.",
    },
    {
      label: "Trust & Safety Receivables",
      status: trustSafetyReceivableTotal > 0 ? "ready" : "needs_review",
      detail: trustSafetyReceivableTotal
        ? `${money(trustSafetyReceivableTotal)} in Trust & Safety receivables is reflected.`
        : "No outstanding Trust & Safety receivables are currently reflected from financed plans.",
    },
    {
      label: "Sales Tax Payable",
      status: salesTaxPayable > 0 ? "ready" : "needs_review",
      detail: salesTaxPayable
        ? `${money(salesTaxPayable)} in collected sales tax is reflected as a liability.`
        : "No sales tax has been collected on booking payments in the ledger yet.",
    },
    {
      label: "Referral Reward Liability",
      status: pendingReferralRewardLiability > 0 ? "ready" : "needs_review",
      detail: pendingReferralRewardLiability
        ? `${money(pendingReferralRewardLiability)} in pending referral rewards is reflected as a current liability.`
        : "No pending PawPerks, Guru referral, Ambassador, or Partner reward liability is currently reflected.",
    },
    {
      label: "Assets Captured",
      status: totalAssets > 0 ? "ready" : "missing",
      detail: `${money(totalAssets)} in assets is reflected on the balance sheet.`,
    },
    {
      label: "Liabilities and Equity",
      status: totalLiabilities !== 0 || totalEquity !== 0 ? "ready" : "needs_review",
      detail: `${money(totalLiabilities)} liabilities and ${money(totalEquity)} equity are reflected.`,
    },
    {
      label: "Balance Equation",
      status: isBalanced ? "ready" : "missing",
      detail: isBalanced
        ? "Assets equal liabilities plus equity within the current rounding threshold."
        : "Reconcile source transactions and opening balances against statements. Never add a plug adjustment to force balance.",
    },
  ];
}

async function loadStripeClearingBalance() {
  try {
    if (!process.env.STRIPE_SECRET_KEY?.trim()) {
      return 0;
    }

    const stripe = getStripeServer();
    const balance = await stripe.balance.retrieve();
    const sumBuckets = (
      buckets: Array<{ amount: number; currency: string }> | undefined,
    ) =>
      (buckets || [])
        .filter((bucket) => String(bucket.currency || "").toLowerCase() === "usd")
        .reduce((sum, bucket) => sum + bucket.amount / 100, 0);

    return sumBuckets(balance.available) + sumBuckets(balance.pending);
  } catch (error) {
    console.warn("Balance sheet Stripe balance lookup skipped:", error);
    return 0;
  }
}

function isPaidBookingPayment(row: AnyRow) {
  const status = asTrimmedString(row.status).toLowerCase();
  return (
    ["paid", "succeeded", "completed", "complete"].includes(status)
  );
}

function isPendingGuruPayout(row: AnyRow) {
  const status = (
    asTrimmedString(row.status) || asTrimmedString(row.payout_status)
  ).toLowerCase();

  if (!status) return false;

  return (
    status.includes("pending") ||
    status.includes("scheduled") ||
    status.includes("approved") ||
    status.includes("processing") ||
    status.includes("in_transit")
  );
}

function getGuruPayoutAmount(row: AnyRow) {
  return Math.abs(
    toNumber(row.net_amount) ||
      toNumber(row.amount) ||
      toNumber(row.payout_amount) ||
      centsToDollars(row.amount_cents) ||
      centsToDollars(row.net_amount_cents),
  );
}

export async function getBalanceSheetData(): Promise<BalanceSheetData> {
  const plaidEnvironment = process.env.PLAID_ENV || "production";

  const [
    manualLines,
    accounts,
    plaidItems,
    transactions,
    expenses,
    trustSafetyPurchases,
    referralRewardLiabilities,
    bookingPayments,
    guruPayouts,
    stripeClearingBalance,
  ] = await Promise.all([
    safeRows<AnyRow>(
      supabaseAdmin
        .from("balance_sheet_lines")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(500),
      "balance_sheet_lines",
    ),
    safeRows<PlaidAccountRow>(
      supabaseAdmin
        .from("admin_plaid_accounts")
        .select(
          "id, account_id, item_id, name, official_name, mask, type, subtype, current_balance, available_balance, iso_currency_code, plaid_environment, is_business_account, created_at, updated_at",
        )
        .eq("plaid_environment", plaidEnvironment)
        .order("created_at", { ascending: false })
        .limit(500),
      "admin_plaid_accounts",
    ),
    safeRows<AnyRow>(
      supabaseAdmin.from("admin_plaid_items")
        .select("item_id, plaid_environment, created_at, transactions_last_synced_at")
        .eq("plaid_environment", plaidEnvironment)
        .order("created_at", { ascending: false })
        .limit(500),
      "admin_plaid_items",
    ),
    safeRows<PlaidTransactionRow>(
      supabaseAdmin
        .from("admin_plaid_transactions")
        .select(
          "id, transaction_id, item_id, account_id, name, merchant_name, amount, iso_currency_code, date, pending, payment_channel, sitguru_category, sitguru_category_type, sitguru_report_section, sitguru_notes, review_status, is_excluded_from_reports, manually_categorized, removed_at, created_at, updated_at",
        )
        .is("removed_at", null)
        .order("date", { ascending: false })
        .limit(5000),
      "admin_plaid_transactions",
    ),
    safeRows<AnyRow>(
      supabaseAdmin
        .from("expense_ledger")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(2500),
      "expense_ledger",
    ),
    safeRows<AnyRow>(
      supabaseAdmin
        .from("guru_trust_safety_plan_purchases")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(3000),
      "guru_trust_safety_plan_purchases",
    ),
    safeRows<ReferralRewardLiabilityRow>(
      supabaseAdmin
        .from("admin_referral_reward_liability")
        .select("*")
        .limit(5000),
      "admin_referral_reward_liability",
    ),
    safeRows<AnyRow>(
      supabaseAdmin
        .from("booking_payments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000),
      "booking_payments",
    ),
    safeRows<AnyRow>(
      supabaseAdmin
        .from("guru_payouts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000),
      "guru_payouts",
    ),
    loadStripeClearingBalance(),
  ]);

  const activeManualLines = manualLines.filter((row) => !isArchivedRow(row));
  const activeExpenses = expenses.filter((row) => !isArchivedRow(row));
  const activeTrustSafetyPurchases = trustSafetyPurchases.filter(
    (row) => !isArchivedRow(row),
  );

  const businessAccounts = selectActiveBusinessAccounts(accounts, plaidItems, plaidEnvironment);
  const allowedAccountIds = new Set(
    businessAccounts.map((account) => account.account_id),
  );

  const businessTransactions = transactions
    .filter((transaction) => allowedAccountIds.has(transaction.account_id))
    .filter((transaction) => businessAccounts.some((account) => account.account_id === transaction.account_id && account.item_id === transaction.item_id))
    .filter((transaction) => !transaction.removed_at);

  const reviewedTransactions = businessTransactions.filter(isReportableTransaction);
  const needsReviewTransactions = businessTransactions.filter(
    (transaction) =>
      !transaction.removed_at &&
      !transaction.is_excluded_from_reports &&
      (getReviewStatus(transaction) === "needs_review" || isUnresolvedFunding(transaction)),
  );

  const checkingBalance = businessAccounts
    .filter(isBusinessChecking)
    .reduce((sum, account) => sum + toNumber(account.current_balance), 0);

  const savingsBalance = businessAccounts
    .filter(isBusinessSavings)
    .reduce((sum, account) => sum + toNumber(account.current_balance), 0);

  const availableCashBalance = businessAccounts.reduce(
    (sum, account) => sum + toNumber(account.available_balance),
    0,
  );

  const currentCashBalance = businessAccounts.reduce(
    (sum, account) => sum + toNumber(account.current_balance),
    0,
  );

  const incomeTotal = reviewedTransactions
    .filter((transaction) => getTransactionType(transaction) === "income")
    .reduce((sum, transaction) => sum - bankAmount(transaction.amount), 0);

  const expenseTotal = reviewedTransactions
    .filter((transaction) => getTransactionType(transaction) === "expense")
    .reduce((sum, transaction) => sum + bankAmount(transaction.amount), 0);

  const manualExpenseTotal = activeExpenses.reduce(
    (sum, expense) => sum + getManualExpenseAmount(expense),
    0,
  );

  const ownerContributions = reviewedTransactions
    .filter((transaction) => getTransactionType(transaction) === "owner_equity")
    .reduce((sum, transaction) => sum - bankAmount(transaction.amount), 0);

  const ownerDraws = reviewedTransactions
    .filter((transaction) => getTransactionType(transaction) === "owner_draw")
    .reduce((sum, transaction) => sum + bankAmount(transaction.amount), 0);

  const currentNetIncome = incomeTotal - expenseTotal - manualExpenseTotal;

  const trustSafetyReceivableTotal = getTrustSafetyReceivableTotal(
    activeTrustSafetyPurchases,
  );
  const pawstepReceivable = getTrustSafetyReceivableForPlan(
    activeTrustSafetyPurchases,
    "pawstep_plan",
  );
  const bookAndBarkReceivable = getTrustSafetyBookingDeductionReceivable(
    activeTrustSafetyPurchases,
  );

  const pendingReferralRewardLiability =
    getPendingReferralRewardLiabilityTotal(referralRewardLiabilities);

  const stripeBookingPayments = bookingPayments.filter((row) => {
    const provider = asTrimmedString(row.provider).toLowerCase();
    return !provider || provider === "stripe";
  });

  const salesTaxPayable = stripeBookingPayments
    .filter(isPaidBookingPayment)
    .reduce((sum, row) => sum + Math.max(0, centsToDollars(row.tax_cents)), 0);

  const refundsPayable = stripeBookingPayments.reduce(
    (sum, row) =>
      sum +
      (["pending", "requires_action"].includes(asTrimmedString(row.refund_status).toLowerCase()) ? Math.max(0, centsToDollars(row.refund_amount_cents)) : 0) +
      (["needs_response", "under_review"].includes(asTrimmedString(row.dispute_status).toLowerCase()) ? Math.max(0, centsToDollars(row.dispute_amount_cents)) : 0),
    0,
  );

  const guruPayoutsPayable = guruPayouts
    .filter((row) => !isArchivedRow(row))
    .filter(isPendingGuruPayout)
    .reduce((sum, row) => sum + getGuruPayoutAmount(row), 0);

  const coreLines = buildCoreLines({
    checkingBalance,
    savingsBalance,
    availableCashBalance,
    stripeClearingBalance,
    trustSafetyReceivableTotal,
    pawstepReceivable,
    bookAndBarkReceivable,
    guruPayoutsPayable,
    salesTaxPayable,
    refundsPayable,
    pendingReferralRewardLiability,
    ownerContributions,
    ownerDraws,
    currentNetIncome,
  });

  const normalizedManualLines = activeManualLines
    .map(normalizeManualLine)
    .sort(
      (a, b) =>
        a.displayOrder - b.displayOrder || a.label.localeCompare(b.label),
    );

  const allLines = [...coreLines, ...normalizedManualLines].sort(
    (a, b) => a.displayOrder - b.displayOrder || a.label.localeCompare(b.label),
  );

  const currentAssets = allLines.filter((line) => line.section === "current_assets");
  const nonCurrentAssets = allLines.filter(
    (line) => line.section === "non_current_assets",
  );
  const currentLiabilities = allLines.filter(
    (line) => line.section === "current_liabilities",
  );
  const longTermLiabilities = allLines.filter(
    (line) => line.section === "long_term_liabilities",
  );
  const equityLines = allLines.filter((line) => line.section === "equity");

  const totalCurrentAssets = currentAssets.reduce(
    (sum, line) => sum + line.amount,
    0,
  );
  const totalNonCurrentAssets = nonCurrentAssets.reduce(
    (sum, line) => sum + line.amount,
    0,
  );
  const totalAssets = totalCurrentAssets + totalNonCurrentAssets;

  const totalCurrentLiabilities = currentLiabilities.reduce(
    (sum, line) => sum + line.amount,
    0,
  );
  const totalLongTermLiabilities = longTermLiabilities.reduce(
    (sum, line) => sum + line.amount,
    0,
  );
  const totalLiabilities = totalCurrentLiabilities + totalLongTermLiabilities;

  const retainedEarnings = equityLines
    .filter((line) => line.label.toLowerCase().includes("retained"))
    .reduce((sum, line) => sum + line.amount, 0);

  const totalEquity = equityLines.reduce((sum, line) => sum + line.amount, 0);
  const liabilitiesPlusEquity = totalLiabilities + totalEquity;
  const balanceDifference = (Math.round(totalAssets * 100) - Math.round(liabilitiesPlusEquity * 100)) / 100;
  const isBalanced = balanceDifference === 0;

  const maxVisualValue = Math.max(
    Math.abs(totalAssets),
    Math.abs(totalLiabilities),
    Math.abs(totalEquity),
    Math.abs(balanceDifference),
    1,
  );

  const recentBankRows = businessTransactions.slice(0, 10).map((transaction) => ({
    id: transaction.transaction_id || transaction.id,
    date: formatDateShort(transaction.date || transaction.created_at),
    description:
      asTrimmedString(transaction.merchant_name) ||
      asTrimmedString(transaction.name) ||
      "Bank transaction",
    category: getTransactionCategory(transaction),
    type: getTransactionType(transaction),
    amount: toNumber(transaction.amount),
    status: transaction.pending ? "Pending" : "Posted",
  }));

  const recentManualExpenses = activeExpenses.slice(0, 8).map((expense, index) => ({
    id: asTrimmedString(expense.id) || `${getManualExpenseName(expense)}-${index}`,
    date: formatDateShort(getManualExpenseDate(expense)),
    name: getManualExpenseName(expense),
    amount: getManualExpenseAmount(expense),
    category: getManualExpenseCategory(expense),
  }));

  const readinessItems = getReadinessItems({
    businessAccountCount: businessAccounts.length,
    bankTransactionCount: businessTransactions.length,
    needsReviewCount: needsReviewTransactions.length,
    manualLineCount: normalizedManualLines.length,
    totalAssets,
    totalLiabilities,
    totalEquity,
    isBalanced,
    trustSafetyReceivableTotal,
    pendingReferralRewardLiability,
    stripeClearingBalance,
    salesTaxPayable,
  });

  const latestBalanceUpdate = businessAccounts.map((account) => account.updated_at || "").filter(Boolean).sort().at(0);
  const staleBalance = !latestBalanceUpdate || Date.now() - Date.parse(latestBalanceUpdate) > 48 * 60 * 60 * 1000;
  readinessItems.unshift(
    { label: "Reporting status", status: "needs_review", detail: "Provisional operational snapshot, not a reconciled general ledger. Verify opening balances, historical coverage, owner funding versus loans, manual expense overlaps and outstanding liabilities before CPA use." },
    { label: "Bank balance freshness", status: staleBalance ? "needs_review" : "ready", detail: latestBalanceUpdate ? `Oldest active account balance update: ${latestBalanceUpdate}. Transaction sync alone does not refresh balances.` : "No verified bank balance timestamp." },
    { label: "Plaid connection history", status: accounts.length > businessAccounts.length ? "needs_review" : "ready", detail: `${businessAccounts.length} active business accounts; ${accounts.length - businessAccounts.length} other or superseded records excluded. Check prior connection history for missing transactions.` },
  );

  return {
    currentAssets,
    nonCurrentAssets,
    currentLiabilities,
    longTermLiabilities,
    equityLines,
    readinessItems,
    recentBankRows,
    recentManualExpenses,
    savedLineCount: normalizedManualLines.length,
    totals: {
      businessAccountCount: businessAccounts.length,
      businessCheckingBalance: checkingBalance,
      businessSavingsBalance: savingsBalance,
      currentCashBalance,
      availableCashBalance,
      totalCurrentAssets,
      totalNonCurrentAssets,
      totalAssets,
      totalCurrentLiabilities,
      totalLongTermLiabilities,
      totalLiabilities,
      ownerContributions,
      ownerDraws,
      currentNetIncome,
      retainedEarnings,
      totalEquity,
      liabilitiesPlusEquity,
      balanceDifference,
      isBalanced,
      bankTransactionCount: businessTransactions.length,
      needsReviewCount: needsReviewTransactions.length,
      manualExpenseCount: activeExpenses.length,
      trustSafetyReceivableTotal,
      pendingReferralRewardLiability,
      pawstepReceivable,
      bookAndBarkReceivable,
      maxVisualValue,
    },
  };
}

