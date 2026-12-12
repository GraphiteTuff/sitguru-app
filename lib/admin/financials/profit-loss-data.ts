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

type ExpenseLedgerRow = Record<string, unknown>;
type FinancialLineRow = Record<string, unknown>;
type GrowthMarketingExpenseRow = Record<string, unknown>;
type ReferralRewardLiabilityRow = Record<string, unknown>;
type StripeFinancialRow = Record<string, unknown> & { __source_table?: string };

export type CategorySummary = {
  category: string;
  type: string;
  section: string;
  amount: number;
  count: number;
};

export type ReportTransaction = {
  id: string;
  date: string;
  name: string;
  merchant: string;
  category: string;
  type: string;
  section: string;
  amount: number;
  bankStatus: string;
  reviewStatus: string;
  manuallyCategorized: boolean;
  source: "Stripe/Payments" | "Plaid/NFCU" | "Manual" | "Growth/Referral";
};

type StatementLine = {
  id: string;
  label: string;
  section: string;
  sourceType: string;
  categoryMatch: string;
};

type PeriodWindow = {
  key: PeriodKey;
  label: string;
  comparisonLabel: string;
  start: Date | null;
  end: Date | null;
  previousStart: Date | null;
  previousEnd: Date | null;
};

type PeriodMetrics = {
  totalRevenue: number;
  totalExpenses: number;
  plaidExpenses: number;
  manualExpenses: number;
  grossProfit: number;
  operatingIncome: number;
  netIncome: number;
  netMargin: number;
  reportableTransactions: number;
  cashFlow: number;
};

export type ProfitLossData = {
  accounts: PlaidAccountRow[];
  reportTransactions: PlaidTransactionRow[];
  needsReviewTransactions: PlaidTransactionRow[];
  excludedTransactions: PlaidTransactionRow[];
  nonProfitLossTransactions: PlaidTransactionRow[];
  manualExpenses: ExpenseLedgerRow[];
  growthMarketingExpenses: GrowthMarketingExpenseRow[];
  issuedReferralRewards: ReferralRewardLiabilityRow[];
  statementLines: StatementLine[];
  revenueByCategory: CategorySummary[];
  expenseByCategory: CategorySummary[];
  expenseBySection: CategorySummary[];
  recentReportTransactions: ReportTransaction[];
  recentNeedsReview: ReportTransaction[];
  recentManualExpenses: ReportTransaction[];
  recentGrowthExpenses: ReportTransaction[];
  period: PeriodWindow;
  previousMetrics: PeriodMetrics;
  totals: PeriodMetrics & {
    connectedAccounts: number;
    totalBankTransactions: number;
    needsReviewCount: number;
    excludedCount: number;
    nonProfitLossCount: number;
    manualExpenseCount: number;
    growthMarketingExpenseCount: number;
    issuedReferralRewardCount: number;
    growthMarketingExpenseTotal: number;
    issuedReferralRewardExpenseTotal: number;
    growthAndReferralExpenseTotal: number;
    customStatementLineCount: number;
    currentBalance: number;
    availableBalance: number;
    pendingCount: number;
    postedCount: number;
    manualCategorizedCount: number;
    autoCategorizedCount: number;
    stripeRevenueCount: number;
    stripeExpenseCount: number;
    stripePaymentRevenueTotal: number;
    stripeFeeRefundExpenseTotal: number;
    bankIncomeNotRevenueTotal: number;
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

export const STATEMENT_CATEGORY_PRESETS = [
  {
    section: "revenue",
    label: "Booking Revenue",
    sourceType: "plaid",
    categoryMatch: "Booking Revenue",
  },
  {
    section: "revenue",
    label: "Service Revenue",
    sourceType: "plaid",
    categoryMatch: "Service Revenue",
  },
  {
    section: "revenue",
    label: "Stripe Deposit",
    sourceType: "plaid",
    categoryMatch: "Stripe Deposit",
  },
  {
    section: "revenue",
    label: "Referral Income",
    sourceType: "plaid",
    categoryMatch: "Referral Income",
  },
  {
    section: "revenue",
    label: "Other Income",
    sourceType: "plaid",
    categoryMatch: "Other Income",
  },
  {
    section: "cost_of_revenue",
    label: "Guru Payouts",
    sourceType: "plaid",
    categoryMatch: "Guru Payouts",
  },
  {
    section: "operating_expenses",
    label: "Contractor Payments / Contract Labor",
    sourceType: "plaid",
    categoryMatch: "Contractor Payments / Contract Labor",
  },
  {
    section: "operating_expenses",
    label: "Software / SaaS",
    sourceType: "plaid",
    categoryMatch: "Software / SaaS",
  },
  {
    section: "operating_expenses",
    label: "Marketing / Advertising",
    sourceType: "plaid",
    categoryMatch: "Marketing / Advertising",
  },
  {
    section: "operating_expenses",
    label: "Payment Processing Fees",
    sourceType: "plaid",
    categoryMatch: "Payment Processing Fees",
  },
  {
    section: "operating_expenses",
    label: "Bank Fees",
    sourceType: "plaid",
    categoryMatch: "Bank Fees",
  },
  {
    section: "operating_expenses",
    label: "Insurance",
    sourceType: "plaid",
    categoryMatch: "Insurance",
  },
  {
    section: "operating_expenses",
    label: "Office / Supplies",
    sourceType: "plaid",
    categoryMatch: "Office / Supplies",
  },
  {
    section: "operating_expenses",
    label: "Legal / Professional",
    sourceType: "plaid",
    categoryMatch: "Legal / Professional",
  },
  {
    section: "operating_expenses",
    label: "Taxes",
    sourceType: "plaid",
    categoryMatch: "Taxes",
  },
  {
    section: "operating_expenses",
    label: "Refunds",
    sourceType: "plaid",
    categoryMatch: "Refunds",
  },
  {
    section: "operating_expenses",
    label: "Other Expense",
    sourceType: "plaid",
    categoryMatch: "Other Expense",
  },
] as const;

export const MANUAL_EXPENSE_CATEGORIES = [
  {
    value: "Contractor Payments / Contract Labor",
    label: "Contractor Payments / Contract Labor",
    section: "Operating Expenses",
  },
  {
    value: "Software / SaaS",
    label: "Software / SaaS",
    section: "Operating Expenses",
  },
  {
    value: "Marketing / Advertising",
    label: "Marketing / Advertising",
    section: "Operating Expenses",
  },
  {
    value: "Marketing - Print",
    label: "Marketing - Print",
    section: "Operating Expenses",
  },
  {
    value: "Marketing - General",
    label: "Marketing - General",
    section: "Operating Expenses",
  },
  {
    value: "Referral Rewards",
    label: "Referral Rewards",
    section: "Sales & Marketing",
  },
  {
    value: "Referral Commissions",
    label: "Referral Commissions",
    section: "Sales & Marketing",
  },
  {
    value: "Payment Processing Fees",
    label: "Payment Processing Fees",
    section: "Operating Expenses",
  },
  {
    value: "Bank Fees",
    label: "Bank Fees",
    section: "Operating Expenses",
  },
  {
    value: "Insurance",
    label: "Insurance",
    section: "Operating Expenses",
  },
  {
    value: "Office / Supplies",
    label: "Office / Supplies",
    section: "Operating Expenses",
  },
  {
    value: "Legal / Professional",
    label: "Legal / Professional",
    section: "Operating Expenses",
  },
  {
    value: "Taxes",
    label: "Taxes",
    section: "Operating Expenses",
  },
  {
    value: "Guru Payouts",
    label: "Guru Payouts",
    section: "Cost of Services",
  },
  {
    value: "Ambassador Commissions",
    label: "Ambassador Commissions",
    section: "Sales & Marketing",
  },
  {
    value: "Refunds",
    label: "Refunds",
    section: "Refunds",
  },
  {
    value: "Other Expense",
    label: "Other Expense",
    section: "Operating Expenses",
  },
] as const;

function asTrimmedString(value: unknown) {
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
  }).format(Math.abs(value));

  return value < 0 ? `(${formatted})` : formatted;
}

export function moneyExact(value: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Math.abs(value));

  return value < 0 ? `(${formatted})` : formatted;
}

export function percent(value: number) {
  if (!Number.isFinite(value)) return "0.0%";
  return `${value.toFixed(1)}%`;
}

export function formatSignedPercent(value: number) {
  if (!Number.isFinite(value)) return "0.0%";
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(1)}%`;
}

export function formatSignedNumber(value: number) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toLocaleString()}`;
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

function isWithinWindow(dateValue: string | null | undefined, window: PeriodWindow) {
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

export function getChangePercent(current: number, previous: number) {
  if (previous === 0 && current === 0) return 0;
  if (previous === 0) return 100;
  return ((current - previous) / Math.abs(previous)) * 100;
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

function getBankStatus(transaction: PlaidTransactionRow) {
  return transaction.pending ? "Pending" : "Posted";
}

function isReviewedForReports(transaction: PlaidTransactionRow) {
  const reviewStatus = getReviewStatus(transaction);
  return reviewStatus === "reviewed" || reviewStatus === "auto_categorized";
}

function isProfitLossTransaction(transaction: PlaidTransactionRow) {
  const type = getTransactionType(transaction);

  return (
    !transaction.is_excluded_from_reports &&
    !transaction.removed_at &&
    !transaction.pending &&
    isReviewedForReports(transaction) &&
    type === "expense"
  );
}

function isNeedsReview(transaction: PlaidTransactionRow) {
  return (
    !transaction.is_excluded_from_reports &&
    !transaction.removed_at &&
    (getReviewStatus(transaction) === "needs_review" || isUnresolvedFunding(transaction))
  );
}

function getProfitLossAmount(transaction: PlaidTransactionRow) {
  return getTransactionType(transaction) === "income" ? -bankAmount(transaction.amount) : bankAmount(transaction.amount);
}

function getDisplayAmount(transaction: PlaidTransactionRow) {
  const amount = getProfitLossAmount(transaction);
  const type = getTransactionType(transaction);

  if (type === "income") return amount;
  if (type === "expense") return -amount;

  return amount;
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

function getManualExpenseName(row: ExpenseLedgerRow) {
  return (
    asTrimmedString(row.name) ||
    asTrimmedString(row.vendor) ||
    asTrimmedString(row.description) ||
    "Manual expense"
  );
}

function getManualExpenseCategory(row: ExpenseLedgerRow) {
  return asTrimmedString(row.category) || "Other Expense";
}

function getManualExpenseSection(row: ExpenseLedgerRow) {
  const category = getManualExpenseCategory(row);

  return (
    asTrimmedString(row.report_section) ||
    MANUAL_EXPENSE_CATEGORIES.find((item) => item.value === category)?.section ||
    "Operating Expenses"
  );
}

function getManualExpenseAmount(row: ExpenseLedgerRow) {
  return (
    toNumber(row.amount) ||
    toNumber(row.total_amount) ||
    toNumber(row.expense_amount) ||
    toNumber(row.cost)
  );
}

function getManualExpenseId(row: ExpenseLedgerRow, index: number) {
  return (
    asTrimmedString(row.id) ||
    asTrimmedString(row.expense_id) ||
    `${getManualExpenseName(row)}-${index}`
  );
}

function getManualExpenseDate(row: ExpenseLedgerRow) {
  return (
    asTrimmedString(row.expense_date) ||
    asTrimmedString(row.date) ||
    asTrimmedString(row.created_at)
  );
}

function isArchivedGrowthExpense(row: GrowthMarketingExpenseRow) {
  return Boolean(
    row.deleted_at ||
      row.removed_at ||
      row.voided_at ||
      row.archived_at ||
      row.is_deleted === true ||
      row.is_void === true ||
      row.is_active === false,
  );
}

function getGrowthExpenseId(row: GrowthMarketingExpenseRow, index: number) {
  return (
    asTrimmedString(row.id) ||
    asTrimmedString(row.campaign_id) ||
    `${getGrowthExpenseName(row)}-${index}`
  );
}

function getGrowthExpenseName(row: GrowthMarketingExpenseRow) {
  return (
    asTrimmedString(row.campaign_name) ||
    asTrimmedString(row.financial_category) ||
    "Growth campaign expense"
  );
}

function getGrowthExpenseCategory(row: GrowthMarketingExpenseRow) {
  const category = asTrimmedString(row.financial_category);

  if (category === "Marketing - Advertising") return "Marketing / Advertising";
  if (category) return category;

  return "Marketing - General";
}

function getGrowthExpenseSection(row: GrowthMarketingExpenseRow) {
  return asTrimmedString(row.financial_statement_section) || "Operating Expenses";
}

function getGrowthExpenseAmount(row: GrowthMarketingExpenseRow) {
  return (
    toNumber(row.amount) ||
    toNumber(row.total_amount) ||
    toNumber(row.marketing_spend) ||
    toNumber(row.ad_spend) ||
    toNumber(row.spend)
  );
}

function getGrowthExpenseDate(row: GrowthMarketingExpenseRow) {
  return (
    asTrimmedString(row.cost_date) ||
    asTrimmedString(row.created_at) ||
    asTrimmedString(row.updated_at)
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

function getReferralRewardId(row: ReferralRewardLiabilityRow, index: number) {
  return (
    asTrimmedString(row.id) ||
    asTrimmedString(row.referral_code_id) ||
    asTrimmedString(row.reward_id) ||
    `${getReferralRewardName(row)}-${index}`
  );
}

function getReferralRewardName(row: ReferralRewardLiabilityRow) {
  return (
    asTrimmedString(row.financial_category) ||
    asTrimmedString(row.source) ||
    asTrimmedString(row.referral_source) ||
    "Issued referral reward"
  );
}

function getReferralRewardCategory(row: ReferralRewardLiabilityRow) {
  return asTrimmedString(row.financial_category) || "Referral Rewards";
}

function getReferralRewardSection(row: ReferralRewardLiabilityRow) {
  return "Sales & Marketing";
}

function getReferralRewardAmount(row: ReferralRewardLiabilityRow) {
  return (
    toNumber(row.normalized_amount) ||
    toNumber(row.reward_amount) ||
    toNumber(row.credit_amount) ||
    toNumber(row.payout_amount) ||
    toNumber(row.commission_amount) ||
    toNumber(row.amount)
  );
}

function getReferralRewardDate(row: ReferralRewardLiabilityRow) {
  return (
    asTrimmedString(row.created_at) ||
    asTrimmedString(row.updated_at) ||
    asTrimmedString(row.paid_at) ||
    asTrimmedString(row.issued_at)
  );
}

function groupTransactionsByCategory(transactions: PlaidTransactionRow[]) {
  const map = new Map<string, CategorySummary>();

  for (const transaction of transactions) {
    const category = getTransactionCategory(transaction);
    const type = getTransactionType(transaction);
    const section = getTransactionSection(transaction);
    const key = `${type}:${section}:${category}`;
    const current = map.get(key);

    if (current) {
      current.amount += getProfitLossAmount(transaction);
      current.count += 1;
    } else {
      map.set(key, {
        category,
        type,
        section,
        amount: getProfitLossAmount(transaction),
        count: 1,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
}

function groupManualExpensesByCategory(expenses: ExpenseLedgerRow[]) {
  const map = new Map<string, CategorySummary>();

  for (const expense of expenses) {
    const category = getManualExpenseCategory(expense);
    const section = getManualExpenseSection(expense);
    const key = `expense:${section}:${category}`;
    const amount = getManualExpenseAmount(expense);
    const current = map.get(key);

    if (current) {
      current.amount += amount;
      current.count += 1;
    } else {
      map.set(key, {
        category,
        type: "expense",
        section,
        amount,
        count: 1,
      });
    }
  }

  return Array.from(map.values());
}

function groupGrowthExpensesByCategory(
  marketingExpenses: GrowthMarketingExpenseRow[],
  issuedRewards: ReferralRewardLiabilityRow[],
) {
  const map = new Map<string, CategorySummary>();

  for (const expense of marketingExpenses) {
    const category = getGrowthExpenseCategory(expense);
    const section = getGrowthExpenseSection(expense);
    const key = `expense:${section}:${category}`;
    const amount = getGrowthExpenseAmount(expense);
    const current = map.get(key);

    if (current) {
      current.amount += amount;
      current.count += 1;
    } else {
      map.set(key, {
        category,
        type: "expense",
        section,
        amount,
        count: 1,
      });
    }
  }

  for (const reward of issuedRewards) {
    const category = getReferralRewardCategory(reward);
    const section = getReferralRewardSection(reward);
    const key = `expense:${section}:${category}`;
    const amount = getReferralRewardAmount(reward);
    const current = map.get(key);

    if (current) {
      current.amount += amount;
      current.count += 1;
    } else {
      map.set(key, {
        category,
        type: "expense",
        section,
        amount,
        count: 1,
      });
    }
  }

  return Array.from(map.values());
}

function mergeCategorySummaries(rows: CategorySummary[]) {
  const map = new Map<string, CategorySummary>();

  for (const row of rows) {
    const key = `${row.type}:${row.section}:${row.category}`;
    const current = map.get(key);

    if (current) {
      current.amount += row.amount;
      current.count += row.count;
    } else {
      map.set(key, { ...row });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
}

function groupExpensesBySection(rows: CategorySummary[]) {
  const map = new Map<string, CategorySummary>();

  for (const row of rows) {
    const key = `expense:${row.section}`;
    const current = map.get(key);

    if (current) {
      current.amount += row.amount;
      current.count += row.count;
    } else {
      map.set(key, {
        category: row.section,
        type: "expense",
        section: row.section,
        amount: row.amount,
        count: row.count,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
}

function toReportTransaction(transaction: PlaidTransactionRow): ReportTransaction {
  return {
    id: transaction.transaction_id || transaction.id,
    date: formatDateShort(transaction.date),
    name: asTrimmedString(transaction.name) || "Bank transaction",
    merchant: asTrimmedString(transaction.merchant_name) || "—",
    category: getTransactionCategory(transaction),
    type: getTransactionType(transaction),
    section: getTransactionSection(transaction),
    amount: getDisplayAmount(transaction),
    bankStatus: getBankStatus(transaction),
    reviewStatus: getReviewStatus(transaction),
    manuallyCategorized: Boolean(transaction.manually_categorized),
    source: "Plaid/NFCU",
  };
}

function toManualExpenseTransaction(
  expense: ExpenseLedgerRow,
  index: number,
): ReportTransaction {
  return {
    id: getManualExpenseId(expense, index),
    date: formatDateShort(getManualExpenseDate(expense)),
    name: getManualExpenseName(expense),
    merchant: "Manual entry",
    category: getManualExpenseCategory(expense),
    type: "expense",
    section: getManualExpenseSection(expense),
    amount: -Math.abs(getManualExpenseAmount(expense)),
    bankStatus: "Manual",
    reviewStatus: "reviewed",
    manuallyCategorized: true,
    source: "Manual",
  };
}

function toGrowthMarketingExpenseTransaction(
  expense: GrowthMarketingExpenseRow,
  index: number,
): ReportTransaction {
  return {
    id: getGrowthExpenseId(expense, index),
    date: formatDateShort(getGrowthExpenseDate(expense)),
    name: getGrowthExpenseName(expense),
    merchant: asTrimmedString(expense.vendor) || "Growth campaign",
    category: getGrowthExpenseCategory(expense),
    type: "expense",
    section: getGrowthExpenseSection(expense),
    amount: -Math.abs(getGrowthExpenseAmount(expense)),
    bankStatus: "Supabase View",
    reviewStatus: "reviewed",
    manuallyCategorized: true,
    source: "Growth/Referral",
  };
}

function toIssuedReferralRewardTransaction(
  reward: ReferralRewardLiabilityRow,
  index: number,
): ReportTransaction {
  return {
    id: getReferralRewardId(reward, index),
    date: formatDateShort(getReferralRewardDate(reward)),
    name: getReferralRewardName(reward),
    merchant: "Issued referral reward",
    category: getReferralRewardCategory(reward),
    type: "expense",
    section: getReferralRewardSection(reward),
    amount: -Math.abs(getReferralRewardAmount(reward)),
    bankStatus: "Supabase View",
    reviewStatus: "reviewed",
    manuallyCategorized: true,
    source: "Growth/Referral",
  };
}

export function getBarWidth(value: number, max: number) {
  if (max <= 0) return 0;
  return Math.max(4, Math.min(100, (Math.abs(value) / max) * 100));
}

function normalizeStatementLine(row: FinancialLineRow): StatementLine {
  return {
    id: asTrimmedString(row.id),
    label: asTrimmedString(row.label) || "Statement category",
    section: asTrimmedString(row.section) || "operating_expenses",
    sourceType: asTrimmedString(row.source_type) || "manual",
    categoryMatch: asTrimmedString(row.category_match),
  };
}


function getStripeText(row: StripeFinancialRow, keys: string[]) {
  for (const key of keys) {
    const value = asTrimmedString(row[key]);

    if (value) return value;
  }

  return "";
}

function getStripeDate(row: StripeFinancialRow) {
  return (
    getStripeText(row, [
      "created_at",
      "updated_at",
      "created",
      "date",
      "paid_at",
      "posted_at",
      "available_on",
      "occurred_at",
    ]) || null
  );
}

function getStripeSourceTable(row: StripeFinancialRow) {
  return asTrimmedString(row.__source_table);
}

function toCentsAwareAmount(value: unknown) {
  const amount = toNumber(value);

  if (Math.abs(amount) >= 10000 && Number.isInteger(amount)) {
    return amount / 100;
  }

  return amount;
}

function getStripeMoney(row: StripeFinancialRow, keys: string[]) {
  for (const key of keys) {
    if (!(key in row)) continue;

    const value = toNumber(row[key]);

    if (!value) continue;

    const lowerKey = key.toLowerCase();

    if (
      lowerKey.includes("cents") ||
      lowerKey.includes("_cent") ||
      lowerKey === "amount_received" ||
      lowerKey === "amount_captured" ||
      lowerKey === "amount_refunded" ||
      lowerKey === "application_fee_amount"
    ) {
      return value / 100;
    }

    return toCentsAwareAmount(value);
  }

  return 0;
}

function rowHasStripePaymentReference(row: StripeFinancialRow) {
  return Boolean(
    getStripeText(row, [
      "stripe_reference",
      "stripe_id",
      "stripe_checkout_session_id",
      "stripe_session_id",
      "stripe_payment_intent_id",
      "payment_intent_id",
      "stripe_charge_id",
      "charge_id",
      "balance_transaction_id",
      "stripe_balance_transaction_id",
      "stripe_customer_id",
      "stripe_subscription_id",
      "stripe_refund_id",
      "stripe_dispute_id",
    ]),
  );
}

function getStripeStatus(row: StripeFinancialRow) {
  return getStripeText(row, [
    "status",
    "payment_status",
    "stripe_status",
    "charge_status",
    "repayment_status",
  ]).toLowerCase();
}

function getStripeActivityText(row: StripeFinancialRow) {
  return [
    getStripeSourceTable(row),
    getStripeText(row, ["type", "event_type", "transaction_type", "reporting_category"]),
    getStripeText(row, ["description", "memo", "name", "statement_descriptor"]),
    getStripeStatus(row),
  ]
    .join(" ")
    .toLowerCase();
}

function isArchivedStripeRow(row: StripeFinancialRow) {
  return Boolean(
    row.deleted_at ||
      row.voided_at ||
      row.archived_at ||
      row.removed_at ||
      row.is_deleted === true ||
      row.is_void === true ||
      row.is_active === false,
  );
}

function isSuccessfulStripeRow(row: StripeFinancialRow) {
  const status = getStripeStatus(row);

  if (!status) return true;

  if (
    status.includes("fail") ||
    status.includes("cancel") ||
    status.includes("void") ||
    status.includes("unpaid")
  ) {
    return false;
  }

  return (
    status.includes("paid") ||
    status.includes("posted") ||
    status.includes("succeeded") ||
    status.includes("complete") ||
    status.includes("confirmed") ||
    status.includes("available") ||
    status.includes("recorded")
  );
}

function isStripeRevenueRow(row: StripeFinancialRow) {
  const source = getStripeSourceTable(row).toLowerCase();
  const text = getStripeActivityText(row);
  const provider = getStripeText(row, ["provider"]).toLowerCase();

  if (provider && provider !== "stripe") return false;
  if (!rowHasStripePaymentReference(row)) return false;
  if (!isSuccessfulStripeRow(row)) return false;

  if (
    text.includes("refund") ||
    text.includes("dispute") ||
    text.includes("chargeback") ||
    text.includes("payout") ||
    text.includes("transfer") ||
    text.includes("fee")
  ) {
    return false;
  }

  return (
    source === "payments" ||
    source === "booking_payments" ||
    source === "stripe_transactions" ||
    source === "stripe_balance_transactions"
  );
}

function isStripeExpenseRow(row: StripeFinancialRow) {
  const text = getStripeActivityText(row);

  if (!rowHasStripePaymentReference(row)) return false;

  return (
    text.includes("fee") ||
    text.includes("refund") ||
    text.includes("dispute") ||
    text.includes("chargeback") ||
    getStripeMoney(row, [
      "stripe_fee",
      "stripe_fee_cents",
      "fee",
      "fee_cents",
      "fee_amount",
      "fee_amount_cents",
      "processing_fee",
      "processing_fee_cents",
      "amount_refunded",
      "amount_refunded_cents",
      "refund_amount",
      "refund_amount_cents",
      "dispute_amount",
      "dispute_amount_cents",
    ]) > 0
  );
}

function getStripeRevenueAmount(row: StripeFinancialRow) {
  const source = getStripeSourceTable(row).toLowerCase();

  if (source === "booking_payments") {
    return Math.abs(
      getStripeMoney(row, [
        "marketplace_support_cents",
        "platform_fee_cents",
        "platform_fee",
        "application_fee_amount",
        "sitguru_fee_cents",
        "sitguru_fee",
      ]),
    );
  }

  return Math.abs(
    getStripeMoney(row, [
      "platform_revenue",
      "platform_revenue_cents",
      "platform_fee",
      "platform_fee_cents",
      "sitguru_fee",
      "sitguru_fee_cents",
      "sitguru_fee_amount",
      "sitguru_fee_amount_cents",
      "application_fee_amount",
      "application_fee_amount_cents",
      "marketplace_support_cents",
      "net_amount",
      "net_amount_cents",
      "net",
      "amount",
      "amount_cents",
      "amount_received",
      "amount_captured",
      "gross_amount",
      "gross_amount_cents",
    ]),
  );
}

function getStripeExpenseAmount(row: StripeFinancialRow) {
  const text = getStripeActivityText(row);

  if (text.includes("refund") || text.includes("dispute") || text.includes("chargeback")) {
    return Math.abs(
      getStripeMoney(row, [
        "amount_refunded",
        "amount_refunded_cents",
        "refund_amount",
        "refund_amount_cents",
        "dispute_amount",
        "dispute_amount_cents",
        "chargeback_amount",
        "chargeback_amount_cents",
        "amount",
        "amount_cents",
      ]),
    );
  }

  return Math.abs(
    getStripeMoney(row, [
      "stripe_fee",
      "stripe_fee_cents",
      "fee",
      "fee_cents",
      "fee_amount",
      "fee_amount_cents",
      "processing_fee",
      "processing_fee_cents",
    ]),
  );
}

function getStripeRevenueCategory(row: StripeFinancialRow) {
  const source = getStripeSourceTable(row);

  if (source === "booking_payments") return "Platform Fee Revenue";
  if (source === "payments") return "Platform Revenue";

  return "Stripe Customer Revenue";
}

function getStripeExpenseCategory(row: StripeFinancialRow) {
  const text = getStripeActivityText(row);

  if (text.includes("refund")) return "Refunds";
  if (text.includes("dispute") || text.includes("chargeback")) return "Disputes / Chargebacks";

  return "Payment Processing Fees";
}

function groupStripeRevenueByCategory(rows: StripeFinancialRow[]) {
  const map = new Map<string, CategorySummary>();

  for (const row of rows) {
    const category = getStripeRevenueCategory(row);
    const key = `income:Stripe/Payments:${category}`;
    const current = map.get(key);
    const amount = getStripeRevenueAmount(row);

    if (current) {
      current.amount += amount;
      current.count += 1;
    } else {
      map.set(key, {
        category,
        type: "income",
        section: "Stripe/Payments",
        amount,
        count: 1,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
}

function groupStripeExpensesByCategory(rows: StripeFinancialRow[]) {
  const map = new Map<string, CategorySummary>();

  for (const row of rows) {
    const category = getStripeExpenseCategory(row);
    const key = `expense:Stripe/Payments:${category}`;
    const current = map.get(key);
    const amount = getStripeExpenseAmount(row);

    if (current) {
      current.amount += amount;
      current.count += 1;
    } else {
      map.set(key, {
        category,
        type: "expense",
        section: "Stripe/Payments",
        amount,
        count: 1,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
}

function toStripeReportTransaction(row: StripeFinancialRow, index: number): ReportTransaction {
  const isExpense = isStripeExpenseRow(row) && !isStripeRevenueRow(row);
  const category = isExpense ? getStripeExpenseCategory(row) : getStripeRevenueCategory(row);
  const amount = isExpense ? -Math.abs(getStripeExpenseAmount(row)) : getStripeRevenueAmount(row);

  return {
    id:
      getStripeText(row, [
        "id",
        "stripe_payment_intent_id",
        "payment_intent_id",
        "stripe_charge_id",
        "charge_id",
        "balance_transaction_id",
        "stripe_balance_transaction_id",
      ]) || `stripe-row-${index}`,
    date: formatDateShort(getStripeDate(row)),
    name:
      getStripeText(row, ["description", "name", "statement_descriptor", "type"]) ||
      "Stripe payment activity",
    merchant: getStripeSourceTable(row) || "Stripe",
    category,
    type: isExpense ? "expense" : "income",
    section: "Stripe/Payments",
    amount,
    bankStatus: "Stripe",
    reviewStatus: "reviewed",
    manuallyCategorized: false,
    source: "Stripe/Payments",
  };
}

function calculatePeriodMetrics({
  reportTransactions,
  manualExpenses,
  stripeRevenueRows = [],
  stripeExpenseRows = [],
  growthMarketingExpenses = [],
  issuedReferralRewards = [],
}: {
  reportTransactions: PlaidTransactionRow[];
  manualExpenses: ExpenseLedgerRow[];
  stripeRevenueRows?: StripeFinancialRow[];
  stripeExpenseRows?: StripeFinancialRow[];
  growthMarketingExpenses?: GrowthMarketingExpenseRow[];
  issuedReferralRewards?: ReferralRewardLiabilityRow[];
}): PeriodMetrics {
  const expenseTransactions = reportTransactions.filter(
    (transaction) => getTransactionType(transaction) === "expense",
  );

  const totalRevenue = stripeRevenueRows.reduce(
    (sum, row) => sum + getStripeRevenueAmount(row),
    0,
  );

  const plaidExpenses = expenseTransactions.reduce(
    (sum, transaction) => sum + getProfitLossAmount(transaction),
    0,
  );

  const stripeExpenseTotal = stripeExpenseRows.reduce(
    (sum, row) => sum + getStripeExpenseAmount(row),
    0,
  );

  const manualExpenseTotal = manualExpenses.reduce(
    (sum, expense) => sum + getManualExpenseAmount(expense),
    0,
  );

  const growthMarketingExpenseTotal = growthMarketingExpenses.reduce(
    (sum, expense) => sum + getGrowthExpenseAmount(expense),
    0,
  );

  const issuedReferralRewardExpenseTotal = issuedReferralRewards.reduce(
    (sum, reward) => sum + getReferralRewardAmount(reward),
    0,
  );

  const totalExpenses =
    plaidExpenses +
    stripeExpenseTotal +
    manualExpenseTotal +
    growthMarketingExpenseTotal +
    issuedReferralRewardExpenseTotal;
  const netIncome = totalRevenue - totalExpenses;

  return {
    totalRevenue,
    totalExpenses,
    plaidExpenses,
    manualExpenses: manualExpenseTotal,
    grossProfit: netIncome,
    operatingIncome: netIncome,
    netIncome,
    netMargin: totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0,
    reportableTransactions:
      reportTransactions.length +
      manualExpenses.length +
      stripeRevenueRows.length +
      stripeExpenseRows.length,
    cashFlow: netIncome,
  };
}

export async function getProfitLossData(periodKey: PeriodKey, explicitWindow?: PeriodWindow): Promise<ProfitLossData> {
  const period = explicitWindow || getPeriodWindow(periodKey);
  const plaidEnvironment = process.env.PLAID_ENV || "production";

  const [
    accountsResult,
    itemsResult,
    transactionsResult,
    expensesResult,
    statementLinesResult,
    growthMarketingExpensesResult,
    referralRewardLiabilityResult,
    paymentsResult,
    bookingPaymentsResult,
    stripeTransactionsResult,
    stripeBalanceTransactionsResult,
  ] = await Promise.all([
      supabaseAdmin
        .from("admin_plaid_accounts")
        .select(
          "id, account_id, item_id, name, official_name, mask, type, subtype, current_balance, available_balance, iso_currency_code, plaid_environment, is_business_account, created_at, updated_at",
        )
        .eq("plaid_environment", plaidEnvironment)
        .order("created_at", { ascending: false }),
      supabaseAdmin.from("admin_plaid_items").select("item_id, plaid_environment, created_at").eq("plaid_environment", plaidEnvironment),
      supabaseAdmin
        .from("admin_plaid_transactions")
        .select(
          "id, transaction_id, item_id, account_id, name, merchant_name, amount, iso_currency_code, date, pending, payment_channel, sitguru_category, sitguru_category_type, sitguru_report_section, sitguru_notes, review_status, is_excluded_from_reports, manually_categorized, removed_at, created_at, updated_at",
        )
        .is("removed_at", null)
        .order("date", { ascending: false })
        .limit(5000),
      supabaseAdmin
        .from("expense_ledger")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(2500),
      supabaseAdmin
        .from("financial_statement_lines")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(500),
      supabaseAdmin
        .from("admin_growth_marketing_expenses")
        .select("*")
        .order("cost_date", { ascending: false })
        .limit(2500),
      supabaseAdmin
        .from("admin_referral_reward_liability")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(2500),
      supabaseAdmin
        .from("payments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000),
      supabaseAdmin
        .from("booking_payments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000),
      supabaseAdmin
        .from("stripe_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000),
      supabaseAdmin
        .from("stripe_balance_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000),
    ]);

  if (accountsResult.error) {
    console.warn("Profit & Loss Plaid accounts query skipped:", accountsResult.error);
  }

  if (transactionsResult.error) {
    console.warn(
      "Profit & Loss Plaid transactions query skipped:",
      transactionsResult.error,
    );
  }

  if (expensesResult.error) {
    console.warn("Profit & Loss manual expense query skipped:", expensesResult.error);
  }

  if (statementLinesResult.error) {
    console.warn(
      "Profit & Loss statement line query skipped:",
      statementLinesResult.error,
    );
  }

  if (growthMarketingExpensesResult.error) {
    console.warn(
      "Profit & Loss growth marketing expense query skipped:",
      growthMarketingExpensesResult.error,
    );
  }

  if (referralRewardLiabilityResult.error) {
    console.warn(
      "Profit & Loss referral reward liability query skipped:",
      referralRewardLiabilityResult.error,
    );
  }

  if (paymentsResult.error) {
    console.warn("Profit & Loss payments query skipped:", paymentsResult.error);
  }

  if (bookingPaymentsResult.error) {
    console.warn(
      "Profit & Loss booking_payments query skipped:",
      bookingPaymentsResult.error,
    );
  }

  if (stripeTransactionsResult.error) {
    console.warn(
      "Profit & Loss Stripe transactions query skipped:",
      stripeTransactionsResult.error,
    );
  }

  if (stripeBalanceTransactionsResult.error) {
    console.warn(
      "Profit & Loss Stripe balance transactions query skipped:",
      stripeBalanceTransactionsResult.error,
    );
  }

  const accounts = selectActiveBusinessAccounts((accountsResult.data || []) as PlaidAccountRow[], itemsResult.data || [], plaidEnvironment);

  const allowedAccountIds = new Set(accounts.map((account) => account.account_id));

  const allTransactions = ((transactionsResult.data || []) as PlaidTransactionRow[])
    .filter((transaction) => allowedAccountIds.has(transaction.account_id))
    .filter((transaction) => !transaction.removed_at);

  const allManualExpenses = ((expensesResult.data || []) as ExpenseLedgerRow[]).filter(
    (row) => !isArchivedExpense(row),
  );

  const allGrowthMarketingExpenses = (
    (growthMarketingExpensesResult.data || []) as GrowthMarketingExpenseRow[]
  ).filter((row) => !isArchivedGrowthExpense(row));

  const allIssuedReferralRewards = (
    (referralRewardLiabilityResult.data || []) as ReferralRewardLiabilityRow[]
  ).filter(isIssuedReferralReward);

  const expandedBookingPayments = (
    (bookingPaymentsResult.data || []) as StripeFinancialRow[]
  ).flatMap((row) => {
    const provider = asTrimmedString(row.provider).toLowerCase();
    if (provider && provider !== "stripe") return [] as StripeFinancialRow[];

    const base: StripeFinancialRow = {
      ...row,
      __source_table: "booking_payments",
    };
    const rows: StripeFinancialRow[] = [base];

    const refundCents = toNumber(row.refund_amount_cents);
    if (refundCents > 0) {
      rows.push({
        ...row,
        __source_table: "booking_payments",
        type: "refund",
        event_type: "refund",
        status: "refunded",
        amount_cents: refundCents,
        created_at: row.refunded_at || row.updated_at || row.created_at,
        description: `Refund for booking ${asTrimmedString(row.booking_id)}`,
      });
    }

    const disputeCents = toNumber(row.dispute_amount_cents);
    if (disputeCents > 0 || asTrimmedString(row.dispute_status)) {
      rows.push({
        ...row,
        __source_table: "booking_payments",
        type: "dispute",
        event_type: "dispute",
        status: "disputed",
        amount_cents: disputeCents || toNumber(row.amount_cents),
        description:
          asTrimmedString(row.dispute_reason) || "Stripe dispute / chargeback",
      });
    }

    return rows;
  });

  const allStripeRows: StripeFinancialRow[] = [
    ...((paymentsResult.data || []) as StripeFinancialRow[]).map((row) => ({
      ...row,
      __source_table: "payments",
    })),
    ...expandedBookingPayments,
    ...((stripeTransactionsResult.data || []) as StripeFinancialRow[]).map((row) => ({
      ...row,
      __source_table: "stripe_transactions",
    })),
    ...((stripeBalanceTransactionsResult.data || []) as StripeFinancialRow[]).map(
      (row) => ({
        ...row,
        __source_table: "stripe_balance_transactions",
      }),
    ),
  ].filter((row) => !isArchivedStripeRow(row));

  const statementLines = ((statementLinesResult.data || []) as FinancialLineRow[])
    .map(normalizeStatementLine)
    .filter((line) => line.id);

  const filteredTransactions = allTransactions.filter((transaction) =>
    isWithinWindow(transaction.date, period),
  );

  const filteredManualExpenses = allManualExpenses.filter((expense) =>
    isWithinWindow(getManualExpenseDate(expense), period),
  );

  const filteredGrowthMarketingExpenses = allGrowthMarketingExpenses.filter((expense) =>
    isWithinWindow(getGrowthExpenseDate(expense), period),
  );

  const filteredIssuedReferralRewards = allIssuedReferralRewards.filter((reward) =>
    isWithinWindow(getReferralRewardDate(reward), period),
  );

  const filteredStripeRevenueRows = allStripeRows
    .filter(isStripeRevenueRow)
    .filter((row) => isWithinWindow(getStripeDate(row), period));

  const filteredStripeExpenseRows = allStripeRows
    .filter(isStripeExpenseRow)
    .filter((row) => isWithinWindow(getStripeDate(row), period));

  const previousTransactions = allTransactions.filter((transaction) =>
    isWithinPreviousWindow(transaction.date, period),
  );

  const previousManualExpenses = allManualExpenses.filter((expense) =>
    isWithinPreviousWindow(getManualExpenseDate(expense), period),
  );

  const previousGrowthMarketingExpenses = allGrowthMarketingExpenses.filter((expense) =>
    isWithinPreviousWindow(getGrowthExpenseDate(expense), period),
  );

  const previousIssuedReferralRewards = allIssuedReferralRewards.filter((reward) =>
    isWithinPreviousWindow(getReferralRewardDate(reward), period),
  );

  const previousStripeRevenueRows = allStripeRows
    .filter(isStripeRevenueRow)
    .filter((row) => isWithinPreviousWindow(getStripeDate(row), period));

  const previousStripeExpenseRows = allStripeRows
    .filter(isStripeExpenseRow)
    .filter((row) => isWithinPreviousWindow(getStripeDate(row), period));

  const reportTransactions = filteredTransactions.filter(isProfitLossTransaction);
  const needsReviewTransactions = filteredTransactions.filter(isNeedsReview);
  const excludedTransactions = filteredTransactions.filter((transaction) =>
    Boolean(transaction.is_excluded_from_reports),
  );

  const previousReportTransactions =
    previousTransactions.filter(isProfitLossTransaction);

  const nonProfitLossTransactions = filteredTransactions.filter((transaction) => {
    const type = getTransactionType(transaction);

    return (
      !transaction.is_excluded_from_reports &&
      !transaction.removed_at &&
      isReviewedForReports(transaction) &&
      !["income", "expense"].includes(type)
    );
  });

  const bankIncomeNotRevenueTransactions = filteredTransactions.filter(
    (transaction) =>
      !transaction.is_excluded_from_reports &&
      !transaction.removed_at &&
      isReviewedForReports(transaction) &&
      getTransactionType(transaction) === "income",
  );

  const expenseTransactions = reportTransactions.filter(
    (transaction) => getTransactionType(transaction) === "expense",
  );

  const revenueByCategory = groupStripeRevenueByCategory(filteredStripeRevenueRows);
  const plaidExpenseByCategory = groupTransactionsByCategory(expenseTransactions);
  const stripeExpenseByCategory = groupStripeExpensesByCategory(filteredStripeExpenseRows);
  const manualExpenseByCategory = groupManualExpensesByCategory(filteredManualExpenses);
  const growthExpenseByCategory = groupGrowthExpensesByCategory(
    filteredGrowthMarketingExpenses,
    filteredIssuedReferralRewards,
  );
  const expenseByCategory = mergeCategorySummaries([
    ...plaidExpenseByCategory,
    ...stripeExpenseByCategory,
    ...manualExpenseByCategory,
    ...growthExpenseByCategory,
  ]);
  const expenseBySection = groupExpensesBySection(expenseByCategory);

  const periodMetrics = calculatePeriodMetrics({
    reportTransactions,
    manualExpenses: filteredManualExpenses,
    stripeRevenueRows: filteredStripeRevenueRows,
    stripeExpenseRows: filteredStripeExpenseRows,
    growthMarketingExpenses: filteredGrowthMarketingExpenses,
    issuedReferralRewards: filteredIssuedReferralRewards,
  });

  const previousMetrics = calculatePeriodMetrics({
    reportTransactions: previousReportTransactions,
    manualExpenses: previousManualExpenses,
    stripeRevenueRows: previousStripeRevenueRows,
    stripeExpenseRows: previousStripeExpenseRows,
    growthMarketingExpenses: previousGrowthMarketingExpenses,
    issuedReferralRewards: previousIssuedReferralRewards,
  });

  const currentBalance = accounts.reduce(
    (sum, account) => sum + toNumber(account.current_balance),
    0,
  );

  const availableBalance = accounts.reduce(
    (sum, account) => sum + toNumber(account.available_balance),
    0,
  );

  const pendingCount = filteredTransactions.filter(
    (transaction) => transaction.pending,
  ).length;

  const postedCount = filteredTransactions.length - pendingCount;

  const manualCategorizedCount = filteredTransactions.filter(
    (transaction) => transaction.manually_categorized,
  ).length;

  const autoCategorizedCount = filteredTransactions.filter(
    (transaction) => getReviewStatus(transaction) === "auto_categorized",
  ).length;

  const recentStripeReportTransactions = [
    ...filteredStripeRevenueRows,
    ...filteredStripeExpenseRows,
  ]
    .slice(0, 10)
    .map(toStripeReportTransaction);

  const recentPlaidReportTransactions = reportTransactions
    .slice(0, 10)
    .map(toReportTransaction);

  const recentManualExpenses = filteredManualExpenses
    .slice(0, 10)
    .map(toManualExpenseTransaction);

  const recentGrowthMarketingExpenses = filteredGrowthMarketingExpenses
    .slice(0, 10)
    .map(toGrowthMarketingExpenseTransaction);

  const recentIssuedReferralRewards = filteredIssuedReferralRewards
    .slice(0, 10)
    .map(toIssuedReferralRewardTransaction);

  const recentGrowthExpenses = [
    ...recentGrowthMarketingExpenses,
    ...recentIssuedReferralRewards,
  ].slice(0, 16);

  const recentReportTransactions = [
    ...recentStripeReportTransactions,
    ...recentPlaidReportTransactions,
    ...recentManualExpenses,
    ...recentGrowthExpenses,
  ].slice(0, 16);

  return {
    accounts,
    reportTransactions,
    needsReviewTransactions,
    excludedTransactions,
    nonProfitLossTransactions,
    manualExpenses: filteredManualExpenses,
    growthMarketingExpenses: filteredGrowthMarketingExpenses,
    issuedReferralRewards: filteredIssuedReferralRewards,
    statementLines,
    revenueByCategory,
    expenseByCategory,
    expenseBySection,
    recentReportTransactions,
    recentNeedsReview: needsReviewTransactions
      .slice(0, 8)
      .map(toReportTransaction),
    recentManualExpenses,
    recentGrowthExpenses,
    period,
    previousMetrics,
    totals: {
      connectedAccounts: accounts.length,
      totalBankTransactions: filteredTransactions.length,
      reportableTransactions: periodMetrics.reportableTransactions,
      needsReviewCount: needsReviewTransactions.length,
      excludedCount: excludedTransactions.length,
      nonProfitLossCount: nonProfitLossTransactions.length,
      manualExpenseCount: filteredManualExpenses.length,
      growthMarketingExpenseCount: filteredGrowthMarketingExpenses.length,
      issuedReferralRewardCount: filteredIssuedReferralRewards.length,
      growthMarketingExpenseTotal: filteredGrowthMarketingExpenses.reduce(
        (sum, expense) => sum + getGrowthExpenseAmount(expense),
        0,
      ),
      issuedReferralRewardExpenseTotal: filteredIssuedReferralRewards.reduce(
        (sum, reward) => sum + getReferralRewardAmount(reward),
        0,
      ),
      growthAndReferralExpenseTotal:
        filteredGrowthMarketingExpenses.reduce(
          (sum, expense) => sum + getGrowthExpenseAmount(expense),
          0,
        ) +
        filteredIssuedReferralRewards.reduce(
          (sum, reward) => sum + getReferralRewardAmount(reward),
          0,
        ),
      customStatementLineCount: statementLines.length,
      totalRevenue: periodMetrics.totalRevenue,
      plaidExpenses: periodMetrics.plaidExpenses,
      manualExpenses: periodMetrics.manualExpenses,
      totalExpenses: periodMetrics.totalExpenses,
      grossProfit: periodMetrics.grossProfit,
      operatingIncome: periodMetrics.operatingIncome,
      netIncome: periodMetrics.netIncome,
      netMargin: periodMetrics.netMargin,
      cashFlow: periodMetrics.cashFlow,
      currentBalance,
      availableBalance,
      pendingCount,
      postedCount,
      manualCategorizedCount,
      autoCategorizedCount,
      stripeRevenueCount: filteredStripeRevenueRows.length,
      stripeExpenseCount: filteredStripeExpenseRows.length,
      stripePaymentRevenueTotal: filteredStripeRevenueRows.reduce(
        (sum, row) => sum + getStripeRevenueAmount(row),
        0,
      ),
      stripeFeeRefundExpenseTotal: filteredStripeExpenseRows.reduce(
        (sum, row) => sum + getStripeExpenseAmount(row),
        0,
      ),
      bankIncomeNotRevenueTotal: bankIncomeNotRevenueTransactions.reduce(
        (sum, transaction) => sum + getProfitLossAmount(transaction),
        0,
      ),
    },
  };
}

// Date-only filters are interpreted in UTC, the same convention used for stored bank dates.
export function getExplicitReportWindow(startDate: string | null, endDate: string | null): PeriodWindow {
  const start = startDate ? new Date(startDate + "T00:00:00.000Z") : null;
  const end = endDate ? new Date(endDate + "T23:59:59.999Z") : null;
  return { key: "all", label: startDate || endDate ? `${startDate || "All records"} to ${endDate || "Present"}` : "All available records", comparisonLabel: "Custom reporting window", start, end, previousStart: null, previousEnd: null };
}
