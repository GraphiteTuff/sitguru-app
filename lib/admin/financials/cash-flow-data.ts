import "server-only";
import { selectActiveBusinessAccounts, bankTransactionType, bankAmount, isUnresolvedFunding } from "@/lib/admin/financials/reporting-integrity";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type PeriodKey =
  | "today"
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly"
  | "annual"
  | "all";

type SafeQueryResponse = {
  data: unknown;
  error: unknown;
};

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
  plaid_environment?: string | null;
  is_business_account?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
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

type ExpenseLedgerRow = Record<string, unknown>;
type CashFlowLineRow = Record<string, unknown>;
type GrowthMarketingExpenseRow = Record<string, unknown>;
type ReferralRewardLiabilityRow = Record<string, unknown>;

type PeriodWindow = {
  key: PeriodKey;
  label: string;
  comparisonLabel: string;
  start: Date | null;
  end: Date | null;
  previousStart: Date | null;
  previousEnd: Date | null;
};

export type CashFlowSectionKey =
  | "operating"
  | "investing"
  | "financing"
  | "transfers"
  | "cash_position";

export type CashFlowLine = {
  id: string;
  dbId: string;
  isSaved: boolean;
  section: CashFlowSectionKey;
  label: string;
  amount: number;
  notes: string;
  displayOrder: number;
  source: string;
};

export type CashActivityRow = {
  id: string;
  date: string;
  description: string;
  merchant: string;
  category: string;
  type: string;
  section: string;
  bankStatus: string;
  source: "Plaid/NFCU" | "Manual" | "Growth/Referrals";
  amount: number;
};

type CashFlowMetrics = {
  cashIn: number;
  cashOut: number;
  operatingCashIn: number;
  operatingCashOut: number;
  stripePayoutDeposits: number;
  stripePayoutDepositCount: number;
  otherBankCashIn: number;
  netOperatingCash: number;
  netInvestingCash: number;
  netFinancingCash: number;
  transferIn: number;
  transferOut: number;
  netTransferCash: number;
  ownerContributions: number;
  ownerDraws: number;
  manualExpenses: number;
  growthMarketingCashOut: number;
  issuedReferralRewardCashOut: number;
  growthReferralCashOut: number;
  netChangeInCash: number;
  beginningCash: number;
  endingCash: number;
  reportableTransactions: number;
};

export type CashFlowData = {
  accounts: PlaidAccountRow[];
  plaidTransactions: PlaidTransactionRow[];
  manualExpenses: ExpenseLedgerRow[];
  growthMarketingExpenses: GrowthMarketingExpenseRow[];
  issuedReferralRewards: ReferralRewardLiabilityRow[];
  customLines: CashFlowLine[];
  operatingLines: CashFlowLine[];
  investingLines: CashFlowLine[];
  financingLines: CashFlowLine[];
  transferLines: CashFlowLine[];
  cashPositionLines: CashFlowLine[];
  recentActivity: CashActivityRow[];
  needsReviewActivity: CashActivityRow[];
  recentGrowthReferralActivity: CashActivityRow[];
  period: PeriodWindow;
  previousMetrics: CashFlowMetrics;
  totals: CashFlowMetrics & {
    connectedAccounts: number;
    currentBalance: number;
    availableBalance: number;
    totalBankTransactions: number;
    pendingCount: number;
    postedCount: number;
    needsReviewCount: number;
    manualExpenseCount: number;
    customLineCount: number;
    maxVisualValue: number;
  };
};

export const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "weekly", label: "This Week" },
  { key: "monthly", label: "This Month" },
  { key: "quarterly", label: "This Quarter" },
  { key: "yearly", label: "This Year" },
  { key: "annual", label: "Annual" },
  { key: "all", label: "All Time" },
];

export const SECTION_LABELS: Record<CashFlowSectionKey, string> = {
  operating: "Operating Activities",
  investing: "Investing Activities",
  financing: "Financing Activities",
  transfers: "Business Account Transfers",
  cash_position: "Cash Position",
};

export const SECTION_OPTIONS: { value: CashFlowSectionKey; label: string }[] = [
  { value: "operating", label: "Operating Activities" },
  { value: "investing", label: "Investing Activities" },
  { value: "financing", label: "Financing Activities" },
  { value: "transfers", label: "Business Account Transfers" },
  { value: "cash_position", label: "Cash Position" },
];

export const LINE_PRESETS = [
  { section: "operating", label: "Stripe / Payment Cash Received" },
  { section: "operating", label: "Other Operating Cash In" },
  { section: "operating", label: "Cash Paid for Operating Expenses" },
  { section: "operating", label: "Refunds / Credits Paid" },
  { section: "operating", label: "Payment Processing Fees" },
  { section: "investing", label: "Equipment Purchases" },
  { section: "investing", label: "Software / Platform Asset Investment" },
  { section: "investing", label: "Other Long-Term Asset Activity" },
  { section: "financing", label: "Owner Contributions" },
  { section: "financing", label: "Owner Draws" },
  { section: "financing", label: "Loans Received" },
  { section: "financing", label: "Loan Repayments" },
  { section: "transfers", label: "Transfer To Savings" },
  { section: "transfers", label: "Transfer From Savings" },
  { section: "cash_position", label: "Beginning Cash Balance" },
  { section: "cash_position", label: "Manual Cash Adjustment" },
] as const;

const DEFAULT_CASH_FLOW_LINES: CashFlowLine[] = [
  {
    id: "core-operating-cash-in",
    dbId: "",
    isSaved: false,
    section: "operating",
    label: "Reviewed Bank Cash In",
    amount: 0,
    notes:
      "Reviewed bank-credit transactions from NFCU Business Checking/Savings. Cash movement only; Stripe/payments drive P&L revenue.",
    displayOrder: 10,
    source: "admin_plaid_transactions",
  },
  {
    id: "core-stripe-payout-deposits",
    dbId: "",
    isSaved: false,
    section: "operating",
    label: "Stripe Payout Deposits (subset)",
    amount: 0,
    notes:
      "Bank credits matching Stripe payouts into NFCU. Already included in Reviewed Bank Cash In — shown for reconciliation only, not added again.",
    displayOrder: 15,
    source: "admin_plaid_transactions",
  },
  {
    id: "core-operating-cash-out",
    dbId: "",
    isSaved: false,
    section: "operating",
    label: "Cash Out for Expenses",
    amount: 0,
    notes: "Reviewed expense transactions from NFCU Business Checking/Savings.",
    displayOrder: 20,
    source: "admin_plaid_transactions",
  },
  {
    id: "core-manual-expenses",
    dbId: "",
    isSaved: false,
    section: "operating",
    label: "Manual Operating Expenses",
    amount: 0,
    notes: "Manual expenses added to the expense ledger.",
    displayOrder: 30,
    source: "expense_ledger",
  },
  {
    id: "core-growth-marketing-expenses",
    dbId: "",
    isSaved: false,
    section: "operating",
    label: "Growth Marketing Cash Out",
    amount: 0,
    notes: "Campaign costs from Growth & Referrals marketing expense views.",
    displayOrder: 40,
    source: "admin_growth_marketing_expenses",
  },
  {
    id: "core-issued-referral-rewards",
    dbId: "",
    isSaved: false,
    section: "operating",
    label: "Issued Referral Rewards Cash Out",
    amount: 0,
    notes:
      "Issued PawPerks, Ambassador, Guru, Partner, or referral rewards paid or credited.",
    displayOrder: 50,
    source: "admin_referral_reward_liability",
  },
  {
    id: "core-owner-contributions",
    dbId: "",
    isSaved: false,
    section: "financing",
    label: "Owner Contributions",
    amount: 0,
    notes: "Owner contribution or equity cash-in transactions.",
    displayOrder: 10,
    source: "admin_plaid_transactions",
  },
  {
    id: "core-owner-draws",
    dbId: "",
    isSaved: false,
    section: "financing",
    label: "Owner Draws",
    amount: 0,
    notes: "Owner draw or equity cash-out transactions.",
    displayOrder: 20,
    source: "admin_plaid_transactions",
  },
  {
    id: "core-transfer-in",
    dbId: "",
    isSaved: false,
    section: "transfers",
    label: "Transfer In",
    amount: 0,
    notes:
      "Transfers into the active business accounts. Shown separately from P&L.",
    displayOrder: 10,
    source: "admin_plaid_transactions",
  },
  {
    id: "core-transfer-out",
    dbId: "",
    isSaved: false,
    section: "transfers",
    label: "Transfer Out",
    amount: 0,
    notes:
      "Transfers out of the active business accounts. Shown separately from P&L.",
    displayOrder: 20,
    source: "admin_plaid_transactions",
  },
  {
    id: "core-current-cash",
    dbId: "",
    isSaved: false,
    section: "cash_position",
    label: "Current Cash Balance",
    amount: 0,
    notes:
      "Current balance across NFCU Business Checking and Business Savings.",
    displayOrder: 10,
    source: "admin_plaid_accounts",
  },
  {
    id: "core-available-cash",
    dbId: "",
    isSaved: false,
    section: "cash_position",
    label: "Available Cash Balance",
    amount: 0,
    notes: "Available cash across NFCU Business Checking and Business Savings.",
    displayOrder: 20,
    source: "admin_plaid_accounts",
  },
];

export function asTrimmedString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function toNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getOptionalBoolean(value: unknown) {
  if (typeof value === "boolean") return value;

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (["true", "yes", "1"].includes(normalized)) return true;
    if (["false", "no", "0"].includes(normalized)) return false;
  }

  return false;
}

export function money(value: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value || 0));

  return value < 0 ? `(${formatted})` : formatted;
}

export function moneyExact(value: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Math.abs(value));

  return value < 0 ? `(${formatted})` : formatted;
}

function formatSignedPercent(value: number) {
  if (!Number.isFinite(value)) return "0.0%";
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(1)}%`;
}

function formatSignedMoney(value: number) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${moneyExact(value)}`;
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

function startOfDay(value: Date) {
  const next = new Date(value);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(value: Date) {
  const next = new Date(value);
  next.setHours(23, 59, 59, 999);
  return next;
}

function addDays(value: Date, days: number) {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(value: Date, months: number) {
  const next = new Date(value);
  next.setMonth(next.getMonth() + months);
  return next;
}

function addYears(value: Date, years: number) {
  const next = new Date(value);
  next.setFullYear(next.getFullYear() + years);
  return next;
}

export function getPeriodKey(value?: string): PeriodKey {
  const normalized = String(value || "monthly").toLowerCase();

  if (
    normalized === "today" ||
    normalized === "weekly" ||
    normalized === "monthly" ||
    normalized === "quarterly" ||
    normalized === "yearly" ||
    normalized === "annual" ||
    normalized === "all"
  ) {
    return normalized;
  }

  return "monthly";
}

function getPeriodWindow(period: PeriodKey): PeriodWindow {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  if (period === "today") {
    const previousStart = addDays(todayStart, -1);
    const previousEnd = endOfDay(previousStart);

    return {
      key: period,
      label: "Today",
      comparisonLabel: "vs yesterday",
      start: todayStart,
      end: todayEnd,
      previousStart,
      previousEnd,
    };
  }

  if (period === "weekly") {
    const day = todayStart.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const start = addDays(todayStart, mondayOffset);
    const end = todayEnd;
    const previousStart = addDays(start, -7);
    const previousEnd = endOfDay(addDays(start, -1));

    return {
      key: period,
      label: "This Week",
      comparisonLabel: "vs previous week",
      start,
      end,
      previousStart,
      previousEnd,
    };
  }

  if (period === "monthly") {
    const start = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
    const end = todayEnd;
    const previousStart = addMonths(start, -1);
    const previousEnd = endOfDay(addDays(start, -1));

    return {
      key: period,
      label: "This Month",
      comparisonLabel: "vs previous month",
      start,
      end,
      previousStart,
      previousEnd,
    };
  }

  if (period === "quarterly") {
    const quarterStartMonth = Math.floor(todayStart.getMonth() / 3) * 3;
    const start = new Date(todayStart.getFullYear(), quarterStartMonth, 1);
    const end = todayEnd;
    const previousStart = addMonths(start, -3);
    const previousEnd = endOfDay(addDays(start, -1));

    return {
      key: period,
      label: "This Quarter",
      comparisonLabel: "vs previous quarter",
      start,
      end,
      previousStart,
      previousEnd,
    };
  }

  if (period === "yearly" || period === "annual") {
    const start = new Date(todayStart.getFullYear(), 0, 1);
    const end = todayEnd;
    const previousStart = addYears(start, -1);
    const previousEnd = endOfDay(addDays(start, -1));

    return {
      key: period,
      label: period === "annual" ? "Annual" : "This Year",
      comparisonLabel: "vs previous year",
      start,
      end,
      previousStart,
      previousEnd,
    };
  }

  return {
    key: "all",
    label: "All Time",
    comparisonLabel: "all available records",
    start: null,
    end: null,
    previousStart: null,
    previousEnd: null,
  };
}

function isWithinWindow(
  dateValue: string | null | undefined,
  window: PeriodWindow,
) {
  if (!window.start && !window.end) return true;
  if (!dateValue) return false;

  const parsed = new Date(dateValue);

  if (Number.isNaN(parsed.getTime())) return false;

  return (!window.start || parsed >= window.start) && (!window.end || parsed <= window.end);
}

function isWithinPreviousWindow(
  dateValue: string | null | undefined,
  window: PeriodWindow,
) {
  if (!window.previousStart || !window.previousEnd) return false;
  if (!dateValue) return false;

  const parsed = new Date(dateValue);

  if (Number.isNaN(parsed.getTime())) return false;

  return parsed >= window.previousStart && parsed <= window.previousEnd;
}

function getChangePercent(current: number, previous: number) {
  if (previous === 0 && current === 0) return 0;
  if (previous === 0) return 100;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function getMetricChange(current: number, previous: number) {
  const diff = current - previous;
  const pct = getChangePercent(current, previous);
  return `${formatSignedMoney(diff)} / ${formatSignedPercent(pct)}`;
}

export function getBarWidth(value: number, max: number) {
  if (max <= 0) return 0;
  return Math.max(4, Math.min(100, (Math.abs(value) / max) * 100));
}

async function safeRows<T>(
  query: PromiseLike<SafeQueryResponse>,
  label: string,
): Promise<T[]> {
  try {
    const result = await query;

    if (result.error) {
      console.warn(`Cash flow query skipped for ${label}:`, result.error);
      return [];
    }

    return Array.isArray(result.data) ? (result.data as T[]) : [];
  } catch (error) {
    console.warn(`Cash flow query skipped for ${label}:`, error);
    return [];
  }
}

function isArchivedExpense(row: ExpenseLedgerRow) {
  return Boolean(
    row.deleted_at ||
    row.voided_at ||
    row.archived_at ||
    row.is_deleted === true ||
    row.is_void === true ||
    row.is_active === false,
  );
}

function isArchivedCashFlowLine(row: CashFlowLineRow) {
  return Boolean(
    row.deleted_at ||
    row.archived_at ||
    row.is_deleted === true ||
    row.is_active === false,
  );
}

function getTransactionDate(transaction: PlaidTransactionRow) {
  return transaction.date || transaction.created_at || null;
}

function getTransactionCategory(transaction: PlaidTransactionRow) {
  return asTrimmedString(transaction.sitguru_category) || "Uncategorized";
}

function getTransactionType(transaction: PlaidTransactionRow) {
  return bankTransactionType(transaction);
}

function getTransactionSection(transaction: PlaidTransactionRow) {
  return asTrimmedString(transaction.sitguru_report_section) || "Needs Review";
}

function getReviewStatus(transaction: PlaidTransactionRow) {
  return asTrimmedString(transaction.review_status) || "needs_review";
}

function isReviewed(transaction: PlaidTransactionRow) {
  const reviewStatus = getReviewStatus(transaction);
  return reviewStatus === "reviewed" || reviewStatus === "auto_categorized";
}

function getBankStatus(transaction: PlaidTransactionRow) {
  return transaction.pending ? "Pending" : "Posted";
}

function getTransactionAmount(transaction: PlaidTransactionRow) {
  return Math.abs(toNumber(transaction.amount));
}

function isLikelyStripePayoutDeposit(transaction: PlaidTransactionRow) {
  const text =
    `${transaction.name || ""} ${transaction.merchant_name || ""} ${transaction.sitguru_category || ""} ${transaction.sitguru_notes || ""}`.toLowerCase();

  return (
    text.includes("stripe") &&
    (text.includes("payout") ||
      text.includes("deposit") ||
      text.includes("settlement") ||
      text.includes("transfer"))
  );
}

function getSignedCashAmount(transaction: PlaidTransactionRow) {
  return -bankAmount(transaction.amount);
}

function shouldIncludeCashTransaction(transaction: PlaidTransactionRow) {
  const type = getTransactionType(transaction);

  return (
    !transaction.removed_at &&
    !transaction.is_excluded_from_reports &&
    !transaction.pending &&
    isReviewed(transaction) &&
    [
      "income",
      "expense",
      "transfer",
      "owner_equity",
      "owner_draw",
      "liability",
    ].includes(type)
  );
}

function isNeedsReview(transaction: PlaidTransactionRow) {
  return (
    !transaction.removed_at &&
    !transaction.is_excluded_from_reports &&
    (getReviewStatus(transaction) === "needs_review" || isUnresolvedFunding(transaction))
  );
}

function getManualExpenseName(row: ExpenseLedgerRow) {
  return (
    asTrimmedString(row.name) ||
    asTrimmedString(row.description) ||
    "Manual operating expense"
  );
}

function getManualExpenseCategory(row: ExpenseLedgerRow) {
  return asTrimmedString(row.category) || "Manual Expense";
}

function getManualExpenseAmount(row: ExpenseLedgerRow) {
  return (
    toNumber(row.amount) ||
    toNumber(row.total_amount) ||
    toNumber(row.expense_amount) ||
    toNumber(row.cost)
  );
}

function getManualExpenseDate(row: ExpenseLedgerRow) {
  return (
    asTrimmedString(row.created_at) ||
    asTrimmedString(row.date) ||
    asTrimmedString(row.expense_date)
  );
}

function getManualExpenseId(row: ExpenseLedgerRow, index: number) {
  return (
    asTrimmedString(row.id) ||
    asTrimmedString(row.expense_id) ||
    `${getManualExpenseName(row)}-${index}`
  );
}

function getGrowthExpenseName(row: GrowthMarketingExpenseRow) {
  return (
    asTrimmedString(row.campaign_name) ||
    asTrimmedString(row.cost_type) ||
    "Growth marketing expense"
  );
}

function getGrowthExpenseCategory(row: GrowthMarketingExpenseRow) {
  return (
    asTrimmedString(row.financial_category) ||
    asTrimmedString(row.cost_type) ||
    "Growth Marketing Expense"
  );
}

function getGrowthExpenseAmount(row: GrowthMarketingExpenseRow) {
  return Math.abs(
    toNumber(row.amount) ||
      toNumber(row.spend) ||
      toNumber(row.ad_spend) ||
      toNumber(row.marketing_spend),
  );
}

function getGrowthExpenseDate(row: GrowthMarketingExpenseRow) {
  return (
    asTrimmedString(row.cost_date) ||
    asTrimmedString(row.created_at) ||
    asTrimmedString(row.updated_at)
  );
}

function getGrowthExpenseId(row: GrowthMarketingExpenseRow, index: number) {
  return (
    asTrimmedString(row.id) ||
    asTrimmedString(row.campaign_id) ||
    `${getGrowthExpenseName(row)}-${index}`
  );
}

function isIssuedReferralReward(row: ReferralRewardLiabilityRow) {
  const treatment = asTrimmedString(row.financial_treatment).toLowerCase();
  const status = asTrimmedString(row.normalized_status).toLowerCase();

  return (
    treatment === "issued_reward_expense" ||
    ["paid", "credited", "issued", "complete", "completed"].includes(status)
  );
}

function getReferralRewardName(row: ReferralRewardLiabilityRow) {
  return (
    asTrimmedString(row.financial_category) ||
    asTrimmedString(row.reward_type) ||
    asTrimmedString(row.type) ||
    "Issued referral reward"
  );
}

function getReferralRewardAmount(row: ReferralRewardLiabilityRow) {
  return Math.abs(
    toNumber(row.normalized_amount) ||
      toNumber(row.reward_amount) ||
      toNumber(row.credit_amount) ||
      toNumber(row.payout_amount) ||
      toNumber(row.commission_amount) ||
      toNumber(row.amount),
  );
}

function getReferralRewardDate(row: ReferralRewardLiabilityRow) {
  return (
    asTrimmedString(row.paid_at) ||
    asTrimmedString(row.issued_at) ||
    asTrimmedString(row.credited_at) ||
    asTrimmedString(row.completed_at) ||
    asTrimmedString(row.updated_at) ||
    asTrimmedString(row.created_at)
  );
}

function getReferralRewardId(row: ReferralRewardLiabilityRow, index: number) {
  return (
    asTrimmedString(row.id) ||
    asTrimmedString(row.referral_code_id) ||
    asTrimmedString(row.reward_id) ||
    `${getReferralRewardName(row)}-${index}`
  );
}

function getCashFlowSection(value: unknown): CashFlowSectionKey {
  const section = asTrimmedString(value) as CashFlowSectionKey;

  if (
    section === "operating" ||
    section === "investing" ||
    section === "financing" ||
    section === "transfers" ||
    section === "cash_position"
  ) {
    return section;
  }

  return "operating";
}

function normalizeCashFlowLine(
  row: CashFlowLineRow,
  index: number,
): CashFlowLine {
  const section = getCashFlowSection(row.section);
  const dbId = asTrimmedString(row.id);

  return {
    id: dbId || `${section}-${asTrimmedString(row.label)}-${index}`,
    dbId,
    isSaved: Boolean(dbId),
    section,
    label: asTrimmedString(row.label) || "Cash flow line",
    amount: toNumber(row.amount),
    notes: asTrimmedString(row.notes),
    displayOrder: toNumber(row.display_order) || 100,
    source: asTrimmedString(row.source) || "manual_admin",
  };
}

function toCashActivity(transaction: PlaidTransactionRow): CashActivityRow {
  return {
    id: transaction.transaction_id || transaction.id,
    date: formatDateShort(getTransactionDate(transaction)),
    description: asTrimmedString(transaction.name) || "Bank transaction",
    merchant: asTrimmedString(transaction.merchant_name) || "—",
    category: getTransactionCategory(transaction),
    type: getTransactionType(transaction),
    section: getTransactionSection(transaction),
    bankStatus: getBankStatus(transaction),
    source: "Plaid/NFCU",
    amount: getSignedCashAmount(transaction),
  };
}

function toManualCashActivity(
  row: ExpenseLedgerRow,
  index: number,
): CashActivityRow {
  return {
    id: getManualExpenseId(row, index),
    date: formatDateShort(getManualExpenseDate(row)),
    description: getManualExpenseName(row),
    merchant: "Manual entry",
    category: getManualExpenseCategory(row),
    type: "expense",
    section: "Operating Expenses",
    bankStatus: "Manual",
    source: "Manual",
    amount: -Math.abs(getManualExpenseAmount(row)),
  };
}

function toGrowthMarketingCashActivity(
  row: GrowthMarketingExpenseRow,
  index: number,
): CashActivityRow {
  return {
    id: getGrowthExpenseId(row, index),
    date: formatDateShort(getGrowthExpenseDate(row)),
    description: getGrowthExpenseName(row),
    merchant:
      asTrimmedString(row.vendor) ||
      asTrimmedString(row.source) ||
      "Growth campaign",
    category: getGrowthExpenseCategory(row),
    type: "expense",
    section: "Operating Activities",
    bankStatus: "Financial View",
    source: "Growth/Referrals",
    amount: -Math.abs(getGrowthExpenseAmount(row)),
  };
}

function toReferralRewardCashActivity(
  row: ReferralRewardLiabilityRow,
  index: number,
): CashActivityRow {
  return {
    id: getReferralRewardId(row, index),
    date: formatDateShort(getReferralRewardDate(row)),
    description: getReferralRewardName(row),
    merchant: asTrimmedString(row.source_table) || "Referral rewards",
    category: asTrimmedString(row.financial_category) || "Referral Rewards",
    type: "expense",
    section: "Operating Activities",
    bankStatus: "Issued",
    source: "Growth/Referrals",
    amount: -Math.abs(getReferralRewardAmount(row)),
  };
}

function calculateCashFlowMetrics({
  transactions,
  manualExpenses,
  growthMarketingExpenses,
  issuedReferralRewards,
  currentBalance,
}: {
  transactions: PlaidTransactionRow[];
  manualExpenses: ExpenseLedgerRow[];
  growthMarketingExpenses: GrowthMarketingExpenseRow[];
  issuedReferralRewards: ReferralRewardLiabilityRow[];
  currentBalance: number;
}): CashFlowMetrics {
  const cashTransactions = transactions.filter(shouldIncludeCashTransaction);

  const incomeTransactions = cashTransactions.filter(
    (transaction) => getTransactionType(transaction) === "income",
  );

  const expenseTransactions = cashTransactions.filter(
    (transaction) => getTransactionType(transaction) === "expense",
  );

  const transferTransactions = cashTransactions.filter(
    (transaction) => getTransactionType(transaction) === "transfer",
  );

  const ownerContributionTransactions = cashTransactions.filter(
    (transaction) => getTransactionType(transaction) === "owner_equity",
  );

  const ownerDrawTransactions = cashTransactions.filter(
    (transaction) => getTransactionType(transaction) === "owner_draw",
  );

  const liabilityTransactions = cashTransactions.filter(
    (transaction) => getTransactionType(transaction) === "liability",
  );

  const operatingCashIn = incomeTransactions.reduce(
    (sum, transaction) => sum - bankAmount(transaction.amount),
    0,
  );

  const stripePayoutDepositTransactions = incomeTransactions.filter(
    isLikelyStripePayoutDeposit,
  );
  const stripePayoutDeposits = stripePayoutDepositTransactions.reduce(
    (sum, transaction) => sum - bankAmount(transaction.amount),
    0,
  );
  const otherBankCashIn = Math.max(0, operatingCashIn - stripePayoutDeposits);

  const operatingCashOut = expenseTransactions.reduce(
    (sum, transaction) => sum + bankAmount(transaction.amount),
    0,
  );

  const manualExpenseTotal = manualExpenses.reduce(
    (sum, row) => sum + Math.abs(getManualExpenseAmount(row)),
    0,
  );

  const growthMarketingCashOut = growthMarketingExpenses.reduce(
    (sum, row) => sum + Math.abs(getGrowthExpenseAmount(row)),
    0,
  );

  const issuedReferralRewardCashOut = issuedReferralRewards.reduce(
    (sum, row) => sum + Math.abs(getReferralRewardAmount(row)),
    0,
  );

  const growthReferralCashOut =
    growthMarketingCashOut + issuedReferralRewardCashOut;

  const transferIn = transferTransactions
    .map(getSignedCashAmount)
    .filter((amount) => amount > 0)
    .reduce((sum, amount) => sum + amount, 0);

  const transferOut = transferTransactions
    .map(getSignedCashAmount)
    .filter((amount) => amount < 0)
    .reduce((sum, amount) => sum + Math.abs(amount), 0);

  const ownerContributions = ownerContributionTransactions.reduce(
    (sum, transaction) => sum - bankAmount(transaction.amount),
    0,
  );

  const ownerDraws = ownerDrawTransactions.reduce(
    (sum, transaction) => sum + bankAmount(transaction.amount),
    0,
  );

  const liabilityCashImpact = liabilityTransactions.reduce(
    (sum, transaction) => sum + getSignedCashAmount(transaction),
    0,
  );

  const netOperatingCash =
    operatingCashIn -
    operatingCashOut -
    manualExpenseTotal -
    growthReferralCashOut;
  const netInvestingCash = 0;
  const netFinancingCash =
    ownerContributions - ownerDraws + liabilityCashImpact;
  const netTransferCash = transferIn - transferOut;
  const cashIn =
    operatingCashIn + ownerContributions + Math.max(0, liabilityCashImpact);
  const cashOut =
    operatingCashOut +
    manualExpenseTotal +
    growthReferralCashOut +
    ownerDraws +
    Math.abs(Math.min(0, liabilityCashImpact));

  const netChangeInCash =
    netOperatingCash + netInvestingCash + netFinancingCash;
  const beginningCash = currentBalance - netChangeInCash;
  const endingCash = beginningCash + netChangeInCash;

  return {
    cashIn,
    cashOut,
    operatingCashIn,
    operatingCashOut,
    stripePayoutDeposits,
    stripePayoutDepositCount: stripePayoutDepositTransactions.length,
    otherBankCashIn,
    netOperatingCash,
    netInvestingCash,
    netFinancingCash,
    transferIn,
    transferOut,
    netTransferCash,
    ownerContributions,
    ownerDraws,
    manualExpenses: manualExpenseTotal,
    growthMarketingCashOut,
    issuedReferralRewardCashOut,
    growthReferralCashOut,
    netChangeInCash,
    beginningCash,
    endingCash,
    reportableTransactions:
      cashTransactions.length +
      manualExpenses.length +
      growthMarketingExpenses.length +
      issuedReferralRewards.length,
  };
}

function buildCoreLines({
  metrics,
  currentBalance,
  availableBalance,
}: {
  metrics: CashFlowMetrics;
  currentBalance: number;
  availableBalance: number;
}) {
  return DEFAULT_CASH_FLOW_LINES.map((line) => {
    if (line.id === "core-operating-cash-in") {
      return { ...line, amount: metrics.operatingCashIn };
    }

    if (line.id === "core-stripe-payout-deposits") {
      return { ...line, amount: metrics.stripePayoutDeposits };
    }

    if (line.id === "core-operating-cash-out") {
      return { ...line, amount: -metrics.operatingCashOut };
    }

    if (line.id === "core-manual-expenses") {
      return { ...line, amount: -Math.abs(metrics.manualExpenses) };
    }

    if (line.id === "core-growth-marketing-expenses") {
      return { ...line, amount: -Math.abs(metrics.growthMarketingCashOut) };
    }

    if (line.id === "core-issued-referral-rewards") {
      return {
        ...line,
        amount: -Math.abs(metrics.issuedReferralRewardCashOut),
      };
    }

    if (line.id === "core-owner-contributions") {
      return { ...line, amount: metrics.ownerContributions };
    }

    if (line.id === "core-owner-draws") {
      return { ...line, amount: -metrics.ownerDraws };
    }

    if (line.id === "core-transfer-in") {
      return { ...line, amount: metrics.transferIn };
    }

    if (line.id === "core-transfer-out") {
      return { ...line, amount: -Math.abs(metrics.transferOut) };
    }

    if (line.id === "core-current-cash") {
      return { ...line, amount: currentBalance };
    }

    if (line.id === "core-available-cash") {
      return { ...line, amount: availableBalance };
    }

    return line;
  });
}

export async function getCashFlowData(periodKey: PeriodKey, explicitWindow?: PeriodWindow): Promise<CashFlowData> {
  const period = explicitWindow || getPeriodWindow(periodKey);
  const plaidEnvironment = process.env.PLAID_ENV || "production";

  const [
    accounts,
    items,
    transactions,
    manualExpenses,
    customLineRows,
    growthMarketingExpenseRows,
    referralRewardRows,
  ] = await Promise.all([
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
    safeRows<Record<string, unknown>>(supabaseAdmin.from("admin_plaid_items").select("item_id, plaid_environment, created_at").eq("plaid_environment", plaidEnvironment), "admin_plaid_items"),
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
    safeRows<ExpenseLedgerRow>(
      supabaseAdmin
        .from("expense_ledger")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(2500),
      "expense_ledger",
    ),
    safeRows<CashFlowLineRow>(
      supabaseAdmin
        .from("cash_flow_lines")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(500),
      "cash_flow_lines",
    ),
    safeRows<GrowthMarketingExpenseRow>(
      supabaseAdmin
        .from("admin_growth_marketing_expenses")
        .select("*")
        .order("cost_date", { ascending: false })
        .limit(2500),
      "admin_growth_marketing_expenses",
    ),
    safeRows<ReferralRewardLiabilityRow>(
      supabaseAdmin
        .from("admin_referral_reward_liability")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(2500),
      "admin_referral_reward_liability",
    ),
  ]);

  const businessAccounts = selectActiveBusinessAccounts(accounts, items, plaidEnvironment);
  const allowedAccountIds = new Set(
    businessAccounts.map((account) => account.account_id),
  );

  const businessTransactions = transactions
    .filter((transaction) => allowedAccountIds.has(transaction.account_id))
    .filter((transaction) => !transaction.removed_at);

  const periodTransactions = businessTransactions.filter((transaction) =>
    isWithinWindow(getTransactionDate(transaction), period),
  );

  const previousTransactions = businessTransactions.filter((transaction) =>
    isWithinPreviousWindow(getTransactionDate(transaction), period),
  );

  const activeManualExpenses = manualExpenses.filter(
    (row) => !isArchivedExpense(row),
  );

  const periodManualExpenses = activeManualExpenses.filter((row) =>
    isWithinWindow(getManualExpenseDate(row), period),
  );

  const previousManualExpenses = activeManualExpenses.filter((row) =>
    isWithinPreviousWindow(getManualExpenseDate(row), period),
  );

  const periodGrowthMarketingExpenses = growthMarketingExpenseRows.filter(
    (row) => isWithinWindow(getGrowthExpenseDate(row), period),
  );

  const previousGrowthMarketingExpenses = growthMarketingExpenseRows.filter(
    (row) => isWithinPreviousWindow(getGrowthExpenseDate(row), period),
  );

  const activeIssuedReferralRewards = referralRewardRows.filter(
    isIssuedReferralReward,
  );

  const periodIssuedReferralRewards = activeIssuedReferralRewards.filter(
    (row) => isWithinWindow(getReferralRewardDate(row), period),
  );

  const previousIssuedReferralRewards = activeIssuedReferralRewards.filter(
    (row) => isWithinPreviousWindow(getReferralRewardDate(row), period),
  );

  const currentBalance = businessAccounts.reduce(
    (sum, account) => sum + toNumber(account.current_balance),
    0,
  );

  const availableBalance = businessAccounts.reduce(
    (sum, account) => sum + toNumber(account.available_balance),
    0,
  );

  const metrics = calculateCashFlowMetrics({
    transactions: periodTransactions,
    manualExpenses: periodManualExpenses,
    growthMarketingExpenses: periodGrowthMarketingExpenses,
    issuedReferralRewards: periodIssuedReferralRewards,
    currentBalance,
  });

  const previousMetrics = calculateCashFlowMetrics({
    transactions: previousTransactions,
    manualExpenses: previousManualExpenses,
    growthMarketingExpenses: previousGrowthMarketingExpenses,
    issuedReferralRewards: previousIssuedReferralRewards,
    currentBalance,
  });

  const savedLines = customLineRows
    .filter((row) => !isArchivedCashFlowLine(row))
    .map(normalizeCashFlowLine);

  const coreLines = buildCoreLines({
    metrics,
    currentBalance,
    availableBalance,
  });

  const allLines = [...coreLines, ...savedLines].sort(
    (a, b) => a.displayOrder - b.displayOrder || a.label.localeCompare(b.label),
  );

  const operatingLines = allLines.filter(
    (line) => line.section === "operating",
  );
  const investingLines = allLines.filter(
    (line) => line.section === "investing",
  );
  const financingLines = allLines.filter(
    (line) => line.section === "financing",
  );
  const transferLines = allLines.filter((line) => line.section === "transfers");
  const cashPositionLines = allLines.filter(
    (line) => line.section === "cash_position",
  );

  const recentGrowthReferralActivity = [
    ...periodGrowthMarketingExpenses.map(toGrowthMarketingCashActivity),
    ...periodIssuedReferralRewards.map(toReferralRewardCashActivity),
  ];

  const recentActivity = [
    ...periodTransactions
      .filter(shouldIncludeCashTransaction)
      .map(toCashActivity),
    ...periodManualExpenses.map(toManualCashActivity),
    ...recentGrowthReferralActivity,
  ]
    .sort((a, b) => {
      const left = new Date(a.date).getTime();
      const right = new Date(b.date).getTime();

      if (Number.isNaN(left) || Number.isNaN(right)) return 0;

      return right - left;
    })
    .slice(0, 18);

  const needsReviewActivity = periodTransactions
    .filter(isNeedsReview)
    .slice(0, 12)
    .map(toCashActivity);

  const pendingCount = periodTransactions.filter(
    (transaction) => transaction.pending,
  ).length;

  const postedCount = periodTransactions.length - pendingCount;

  const needsReviewCount = periodTransactions.filter(isNeedsReview).length;

  const maxVisualValue = Math.max(
    Math.abs(metrics.cashIn),
    Math.abs(metrics.cashOut),
    Math.abs(metrics.netOperatingCash),
    Math.abs(metrics.netFinancingCash),
    Math.abs(metrics.netChangeInCash),
    Math.abs(currentBalance),
    1,
  );

  return {
    accounts: businessAccounts,
    plaidTransactions: periodTransactions,
    manualExpenses: periodManualExpenses,
    growthMarketingExpenses: periodGrowthMarketingExpenses,
    issuedReferralRewards: periodIssuedReferralRewards,
    customLines: savedLines,
    operatingLines,
    investingLines,
    financingLines,
    transferLines,
    cashPositionLines,
    recentActivity,
    needsReviewActivity,
    recentGrowthReferralActivity: recentGrowthReferralActivity.slice(0, 12),
    period,
    previousMetrics,
    totals: {
      ...metrics,
      connectedAccounts: businessAccounts.length,
      currentBalance,
      availableBalance,
      totalBankTransactions: periodTransactions.length,
      pendingCount,
      postedCount,
      needsReviewCount,
      manualExpenseCount: periodManualExpenses.length,
      customLineCount: savedLines.length,
      maxVisualValue,
    },
  };
}

// Date-only filters are interpreted in UTC, the same convention used for stored bank dates.
export function getExplicitReportWindow(startDate: string | null, endDate: string | null): PeriodWindow {
  const start = startDate ? new Date(startDate + "T00:00:00.000Z") : null;
  const end = endDate ? new Date(endDate + "T23:59:59.999Z") : null;
  return { key: "all", label: startDate || endDate ? `${startDate || "All records"} to ${endDate || "Present"}` : "All available records", comparisonLabel: "Custom reporting window", start, end, previousStart: null, previousEnd: null };
}
