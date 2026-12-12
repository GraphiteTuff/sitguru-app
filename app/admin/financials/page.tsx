"use client";

import Link from "next/link";
import FinancialVisualGallery, { type FinancialVisuals } from "@/components/admin/financials/FinancialVisualGallery";
import { ArrowUpRight, ArrowLeftRight, BarChart3, ChevronDown, CircleDollarSign, ClipboardCheck, FileText, Landmark, ListChecks, RefreshCw, Search, Wallet, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

type KpiTone = "green" | "blue" | "red";

type KpiCard = {
  label: string;
  value: string;
  rawValue: number;
  change: string;
  helper: string;
  tone: KpiTone;
};

type ReportCard = {
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  tone: "green" | "blue" | "purple" | "orange" | "red" | "slate";
  wiring?: "live" | "next";
};

type PeriodCard = {
  title: string;
  description: string;
  href: string;
};

type FunnelRow = {
  label: string;
  value: string;
  rawValue: number;
  widthClass: string;
};

type PayoutStatus = {
  paid: number;
  processing: number;
  pending: number;
  total: number;
};

type CommissionStatus = {
  paid: number;
  processing: number;
  pending: number;
  total: number;
};

type CashRunway = {
  months: number;
  cashBalance: number;
  monthlyBurn: number;
  runwayEndLabel: string;
};

type RevenueTrendPoint = {
  label: string;
  platformRevenue: number;
  grossBookings: number;
};

type ExpenseTrendPoint = {
  month: string;
  payouts: number;
  commissions: number;
  fees: number;
  other: number;
};

type CashFlowCategory = {
  label: string;
  value: number;
  displayValue: string;
  type: "inflow" | "outflow" | "net";
};

type ManagementAlert = {
  id: string;
  title: string;
  description: string;
  severity: "info" | "warning" | "critical" | "success";
  href: string;
};

type SourceHealth = {
  id?: string;
  table: string;
  ok: boolean;
  rowCount: number;
  message: string;
};

type PlaidBankingSummary = {
  connectedBusinessAccounts: number;
  businessCheckingAccounts: number;
  businessSavingsAccounts: number;
  currentCashBalance: number;
  availableCashBalance: number;
  postedTransactions: number;
  pendingTransactions: number;
  needsReviewTransactions: number;
  manualCategorizedTransactions: number;
  uncategorizedTransactions: number;
  businessOnlyFeed: boolean;
  lastSyncedAt: string | null;
  balanceUpdatedAt?: string | null;
  currentBalanceAvailable?: boolean;
  availableBalanceAvailable?: boolean;
  incompleteReconnect?: boolean;
};

type FinancialOverviewResponse = {
  ok: boolean;
  isLive: boolean;
  generatedAt: string;
  filters: {
    range: string;
    startDate: string | null;
    endDate: string | null;
    segment: string;
  };
  sourceHealth: SourceHealth[];
  plaidBanking?: PlaidBankingSummary;
  kpis: KpiCard[];
  breakEven: {
    percent: number;
    target: number;
    currentContribution: number;
    remaining: number;
    runwayMonths: number;
  };
  bookingsToCashFunnel: FunnelRow[];
  guruPayoutStatus: PayoutStatus;
  partnerCommissionStatus: CommissionStatus;
  cashRunway: CashRunway;
  revenueTrend: RevenueTrendPoint[];
  expenseTrend: ExpenseTrendPoint[];
  cashFlowByCategory: CashFlowCategory[];
  visuals?: FinancialVisuals;
  managementAlerts: ManagementAlert[];
  fallbackUsed: boolean;
};

type ExportHistoryItem = {
  id: string;
  title: string;
  period: string;
  format: string;
  status: "Ready" | "Processing" | "Sent" | "Needs Review" | "Failed";
  createdBy: string;
  createdAt: string;
  href: string;
};

type ExportHistoryResponse = {
  ok: boolean;
  isLive: boolean;
  history: ExportHistoryItem[];
  message?: string;
};

type TrustSafetyPlanRollup = {
  planKey: string;
  planName: string;
  purchases: number;
  revenueCents: number;
  outstandingCents: number;
  bookingDeductionRemainingCents: number;
  approvalPending: number;
  checkrReady: number;
  clearCount: number;
  bookableCount: number;
};

type TrustSafetyFinancialsResponse = {
  ok: boolean;
  isLive: boolean;
  generatedAt: string;
  message?: string;
  totals: {
    purchases: number;
    revenueCents: number;
    outstandingCents: number;
    bookingDeductionRemainingCents: number;
    approvalPending: number;
    checkrReady: number;
    clearCount: number;
    bookableCount: number;
  };
  plans: TrustSafetyPlanRollup[];
};

type GrowthFinancialSummaryRow = {
  financial_category: string;
  financial_statement_section: string;
  row_count: number;
  total_amount: number;
  first_activity_date: string | null;
  last_activity_date: string | null;
  source: string;
};

type GrowthCampaignRoiRow = {
  campaign_id: string | null;
  campaign_name: string;
  campaign_slug: string | null;
  channel: string;
  campaign_type: string;
  source: string | null;
  clicks: number;
  leads: number;
  signups: number;
  bookings: number;
  attributed_revenue: number;
  total_cost: number;
  net_growth_return: number;
  roi_percent: number | null;
  signup_conversion_percent: number | null;
  booking_conversion_percent: number | null;
  cost_per_signup: number | null;
  cost_per_booking: number | null;
  growth_signal: string;
  admin_recommendation: string;
  last_event_at: string | null;
  last_cost_date: string | null;
};

type GrowthReferralFinancialsResponse = {
  ok: boolean;
  isLive: boolean;
  generatedAt: string;
  message?: string;
  totals: {
    marketingExpense: number;
    pendingRewardLiability: number;
    issuedReferralRewards: number;
    totalAttributedRevenue: number;
    totalGrowthCost: number;
    netGrowthReturn: number;
    overallRoiPercent: number | null;
    campaignsTracked: number;
    clicks: number;
    leads: number;
    signups: number;
    bookings: number;
  };
  summaryRows: GrowthFinancialSummaryRow[];
  roiRows: GrowthCampaignRoiRow[];
};

const fallbackTrustSafetyFinancials: TrustSafetyFinancialsResponse = {
  ok: true,
  isLive: false,
  generatedAt: new Date().toISOString(),
  message: "Trust & Safety financial data is loading.",
  totals: {
    purchases: 0,
    revenueCents: 0,
    outstandingCents: 0,
    bookingDeductionRemainingCents: 0,
    approvalPending: 0,
    checkrReady: 0,
    clearCount: 0,
    bookableCount: 0,
  },
  plans: [
    {
      planKey: "paw_in_full",
      planName: "Paw in Full",
      purchases: 0,
      revenueCents: 0,
      outstandingCents: 0,
      bookingDeductionRemainingCents: 0,
      approvalPending: 0,
      checkrReady: 0,
      clearCount: 0,
      bookableCount: 0,
    },
    {
      planKey: "pawstep_plan",
      planName: "Pawstep Plan",
      purchases: 0,
      revenueCents: 0,
      outstandingCents: 0,
      bookingDeductionRemainingCents: 0,
      approvalPending: 0,
      checkrReady: 0,
      clearCount: 0,
      bookableCount: 0,
    },
    {
      planKey: "book_and_bark_plan",
      planName: "Book & Bark Plan",
      purchases: 0,
      revenueCents: 0,
      outstandingCents: 0,
      bookingDeductionRemainingCents: 0,
      approvalPending: 0,
      checkrReady: 0,
      clearCount: 0,
      bookableCount: 0,
    },
  ],
};

const fallbackGrowthReferralFinancials: GrowthReferralFinancialsResponse = {
  ok: true,
  isLive: false,
  generatedAt: new Date().toISOString(),
  message: "Growth, referral, and marketing ROI financial data is loading.",
  totals: {
    marketingExpense: 0,
    pendingRewardLiability: 0,
    issuedReferralRewards: 0,
    totalAttributedRevenue: 0,
    totalGrowthCost: 0,
    netGrowthReturn: 0,
    overallRoiPercent: null,
    campaignsTracked: 0,
    clicks: 0,
    leads: 0,
    signups: 0,
    bookings: 0,
  },
  summaryRows: [],
  roiRows: [],
};

const fallbackOverview: FinancialOverviewResponse = {
  ok: true,
  isLive: false,
  generatedAt: new Date().toISOString(),
  filters: {
    range: "month",
    startDate: null,
    endDate: null,
    segment: "all",
  },
  sourceHealth: [
    {
      id: "live-data-unavailable-source",
      table: "live_financial_overview",
      ok: false,
      rowCount: 0,
      message:
        "Live financial overview data is unavailable. No preview or estimated financial numbers are being shown.",
    },
  ],
  plaidBanking: {
    connectedBusinessAccounts: 0,
    businessCheckingAccounts: 0,
    businessSavingsAccounts: 0,
    currentCashBalance: 0,
    availableCashBalance: 0,
    postedTransactions: 0,
    pendingTransactions: 0,
    needsReviewTransactions: 0,
    manualCategorizedTransactions: 0,
    uncategorizedTransactions: 0,
    businessOnlyFeed: true,
    lastSyncedAt: null,
  },
  kpis: [
    {
      label: "Gross Bookings",
      value: "$0",
      rawValue: 0,
      change: "Live data unavailable",
      helper: "no fallback shown",
      tone: "green",
    },
    {
      label: "Platform Revenue",
      value: "$0",
      rawValue: 0,
      change: "Live data unavailable",
      helper: "no fallback shown",
      tone: "green",
    },
    {
      label: "Guru Payouts",
      value: "$0",
      rawValue: 0,
      change: "Live data unavailable",
      helper: "no fallback shown",
      tone: "green",
    },
    {
      label: "Partner Commissions",
      value: "$0",
      rawValue: 0,
      change: "Live data unavailable",
      helper: "no fallback shown",
      tone: "blue",
    },
    {
      label: "Stripe Fees",
      value: "$0",
      rawValue: 0,
      change: "Live data unavailable",
      helper: "no fallback shown",
      tone: "blue",
    },
    {
      label: "Refunds / Chargebacks",
      value: "$0",
      rawValue: 0,
      change: "Live data unavailable",
      helper: "no fallback shown",
      tone: "red",
    },
    {
      label: "Net Margin",
      value: "0%",
      rawValue: 0,
      change: "Live data unavailable",
      helper: "no fallback shown",
      tone: "green",
    },
    {
      label: "Cash Balance",
      value: "$0",
      rawValue: 0,
      change: "Live data unavailable",
      helper: "no fallback shown",
      tone: "green",
    },
  ],
  breakEven: {
    percent: 0,
    target: 0,
    currentContribution: 0,
    remaining: 0,
    runwayMonths: 0,
  },
  bookingsToCashFunnel: [
    {
      label: "Gross Bookings",
      value: "$0",
      rawValue: 0,
      widthClass: "w-full",
    },
    {
      label: "Less Cancellations",
      value: "$0",
      rawValue: 0,
      widthClass: "w-full",
    },
    {
      label: "Net Bookings",
      value: "$0",
      rawValue: 0,
      widthClass: "w-full",
    },
    {
      label: "Collected Cash",
      value: "$0",
      rawValue: 0,
      widthClass: "w-full",
    },
    {
      label: "Payouts & Fees",
      value: "$0",
      rawValue: 0,
      widthClass: "w-full",
    },
    {
      label: "Net Cash Retained",
      value: "$0",
      rawValue: 0,
      widthClass: "w-full",
    },
  ],
  guruPayoutStatus: {
    paid: 0,
    processing: 0,
    pending: 0,
    total: 0,
  },
  partnerCommissionStatus: {
    paid: 0,
    pending: 0,
    processing: 0,
    total: 0,
  },
  cashRunway: {
    months: 0,
    cashBalance: 0,
    monthlyBurn: 0,
    runwayEndLabel: "Live data unavailable",
  },
  revenueTrend: [],
  expenseTrend: [],
  cashFlowByCategory: [
    {
      label: "Platform Revenue",
      value: 0,
      displayValue: "$0",
      type: "inflow",
    },
    {
      label: "Payouts",
      value: 0,
      displayValue: "$0",
      type: "outflow",
    },
    {
      label: "Partner Commissions",
      value: 0,
      displayValue: "$0",
      type: "outflow",
    },
    {
      label: "Stripe Fees",
      value: 0,
      displayValue: "$0",
      type: "outflow",
    },
    {
      label: "Refunds / Chargebacks",
      value: 0,
      displayValue: "$0",
      type: "outflow",
    },
    {
      label: "Operating Expenses",
      value: 0,
      displayValue: "$0",
      type: "outflow",
    },
    {
      label: "Net Cash Flow",
      value: 0,
      displayValue: "$0",
      type: "net",
    },
  ],
  managementAlerts: [
    {
      id: "live-financial-data-unavailable",
      title: "Live financial data unavailable",
      description:
        "SitGuru is showing zero-only placeholders because the live financial overview API did not return usable data. No preview, estimated, or make-believe financial numbers are displayed.",
      severity: "warning",
      href: "/admin/financials",
    },
  ],
  fallbackUsed: true,
};

const reportingPeriods: PeriodCard[] = [
  {
    title: "Reports Hub",
    description:
      "Daily, weekly, and custom financial report command center with generate + export deep links.",
    href: "/admin/financials/reports",
  },
  {
    title: "Daily Report",
    description:
      "Today or yesterday owner snapshot, bookings, Stripe activity, refunds, deposits, disputes, and operating activity.",
    href: "/admin/financials/reports/daily",
  },
  {
    title: "Weekly Report",
    description:
      "Weekly performance, guru payouts, partner commissions, cash movement, booking trends, and exceptions.",
    href: "/admin/financials/reports/weekly",
  },
  {
    title: "Monthly CPA Package",
    description:
      "Monthly close package with statements, reconciliations, general ledger, payout records, and CPA checklist.",
    href: "/admin/financials/cpa-handoff?period=monthly",
  },
  {
    title: "Quarterly CPA Package",
    description:
      "Quarterly review package for CPA planning, estimated taxes, 1099 tracking, and owner review.",
    href: "/admin/financials/cpa-handoff?period=quarterly",
  },
  {
    title: "Annual Tax Package",
    description:
      "Year-end tax package with full-year statements, categorized deductions, contractor payments, and export files.",
    href: "/admin/financials/tax-reports?period=annual",
  },
  {
    title: "YTD / Custom Range",
    description:
      "Generate reports for year-to-date, investor review, audit support, lender requests, or custom CPA periods.",
    href: "/admin/financials/reports/custom",
  },
];

const coreStatements: ReportCard[] = [
  {
    eyebrow: "Income Statement",
    title: "Profit & Loss",
    description:
      "Track revenue, refunds, guru payouts, partner commissions, operating expenses, and net income by period.",
    href: "/admin/financials/profit-loss",
    tone: "green",
    wiring: "live",
  },
  {
    eyebrow: "Assets = Liabilities + Equity",
    title: "Balance Sheet",
    description:
      "Review SitGuru assets, liabilities, owner equity, retained earnings, receivables, payables, and cash position.",
    href: "/admin/financials/balance-sheet",
    tone: "blue",
    wiring: "live",
  },
  {
    eyebrow: "Liquidity",
    title: "Cash Flow",
    description:
      "Understand cash coming in and out across operations, investing, financing, Stripe activity, and bank deposits.",
    href: "/admin/financials/cash-flow",
    tone: "blue",
    wiring: "live",
  },
  {
    eyebrow: "Forecasting",
    title: "Pro Forma",
    description:
      "Model projected bookings, platform revenue, Guru payouts, refunds, operating expenses, cash runway, and break-even timing.",
    href: "/admin/financials/pro-forma",
    tone: "green",
    wiring: "live",
  },
  {
    eyebrow: "Ownership",
    title: "Members’ Equity",
    description:
      "Track ownership contributions, retained earnings, distributions, equity changes, and founder investment history.",
    href: "/admin/financials/equity",
    tone: "purple",
    wiring: "next",
  },
];

const supportingRecords: ReportCard[] = [
  {
    eyebrow: "A/R Aging",
    title: "Accounts Receivable Aging",
    description:
      "Monitor customer balances, open invoices, unpaid bookings, failed payments, chargebacks, and collection risk.",
    href: "/admin/financials/accounts-receivable",
    wiring: "next",
    tone: "orange",
  },
  {
    eyebrow: "A/P Aging",
    title: "Accounts Payable Aging",
    description:
      "Track vendor bills, platform expenses, contractor obligations, subscription costs, and upcoming payment due dates.",
    href: "/admin/financials/accounts-payable",
    wiring: "next",
    tone: "orange",
  },
  {
    eyebrow: "Variance",
    title: "Budget vs. Actual",
    description:
      "Compare projected revenue, operating spend, partner growth, payroll, marketing, and technology costs against actuals.",
    href: "/admin/financials/budget-vs-actual",
    wiring: "next",
    tone: "blue",
  },
  {
    eyebrow: "Audit Detail",
    title: "General Ledger",
    description:
      "View accounting-ready transaction detail across customers, gurus, partners, admins, vendors, payouts, and adjustments.",
    href: "/admin/financials/general-ledger",
    wiring: "live",
    tone: "slate",
  },
  {
    eyebrow: "Monthly Close",
    title: "Bank & Card Reconciliation",
    description:
      "Reconcile Stripe settlements, NFCU/Plaid business banking, credit card transactions, deposits, and fees.",
    href: "/admin/financials/reconciliation",
    wiring: "live",
    tone: "green",
  },
  {
    eyebrow: "Labor Costs",
    title: "Staff & Contractor Records",
    description:
      "Separate employee payroll, contractor payments, guru earnings, taxes, benefits, and quarterly reporting support.",
    href: "/admin/financials/payroll",
    wiring: "next",
    tone: "red",
  },
];

const operatingFinance: ReportCard[] = [
  {
    eyebrow: "Guru Payments",
    title: "Guru Payouts",
    description:
      "Track completed stays, payable guru balances, payout batches, payout status, exceptions, and payment references.",
    href: "/admin/financials/payouts",
    wiring: "live",
    tone: "green",
  },
  {
    eyebrow: "Partners",
    title: "Partner Commissions",
    description:
      "Review ambassador payments, affiliate commissions, partner referrals, commission rates, and approved payout batches.",
    href: "/admin/financials/commissions",
    wiring: "live",
    tone: "green",
  },
  {
    eyebrow: "Payments",
    title: "Payment Gateway",
    description:
      "Track Stripe, PayPal, Apple Pay, Google Pay, Venmo, and Plaid banking volume, fees, refunds, merchant readiness, and deposit matching by provider.",
    href: "/admin/financials/payment-gateway",
    wiring: "live",
    tone: "purple",
  },
  {
    eyebrow: "Checkout Options",
    title: "Payment Options Dashboard",
    description:
      "Review desktop/mobile checkout preferences, wallet options, saved methods, ACH placeholders, PawPerks, referral credits, promo codes, gift/SitGuru credits, and Guru tips.",
    href: "/admin/payments",
    wiring: "live",
    tone: "blue",
  },
  {
    eyebrow: "Banking",
    title: "NFCU / Plaid Business Banking",
    description:
      "Review connected NFCU Business Checking/Savings accounts, masks, balances, posted/pending transactions, review status, and sync health.",
    href: "/admin/financials/plaid",
    wiring: "live",
    tone: "green",
  },
  {
    eyebrow: "Expenses",
    title: "Vendor & Admin Expenses",
    description:
      "Categorize software, insurance, supplies, marketing, background checks, banking fees, and administrative expenses.",
    href: "/admin/financials/vendors",
    wiring: "next",
    tone: "slate",
  },
  {
    eyebrow: "Trust & Safety",
    title: "Screening Plan Financials",
    description:
      "Review Paw in Full, Pawstep, and Book & Bark plan revenue, balances, approvals, and Checkr-ready financial clearance.",
    href: "/admin/background-checks",
    wiring: "live",
    tone: "green",
  },
];

const cpaChecklist = [
  "Review Stripe payments, refunds, fees, disputes, and transfers.",
  "Reconcile Stripe payouts to NFCU/Plaid business banking deposits.",
  "Confirm guru payouts, partner commissions, and payout exceptions.",
  "Categorize vendor expenses by operating, administrative, payroll, contractor, and technology costs.",
  "Review A/R aging, A/P aging, balance sheet accounts, and general ledger detail.",
  "Export CPA-ready CSV files and supporting records for QuickBooks or bookkeeping review.",
];

const statementExportLinks = [
  {
    title: "Profit & Loss Export",
    description: "CSV, Excel, Word, PDF/print, and email-ready P&L statement.",
    href: "/api/admin/financials/profit-loss/export?format=excel",
  },
  {
    title: "Balance Sheet Export",
    description: "Assets, liabilities, equity, reconciliation notes, and CPA-ready account mapping.",
    href: "/api/admin/financials/balance-sheet/export?format=excel",
  },
  {
    title: "Cash Flow Export",
    description: "Operating cash movement, Stripe payout deposits, NFCU/Plaid business activity, and transfers.",
    href: "/api/admin/financials/cash-flow/export?format=excel",
  },
  {
    title: "Pro Forma Export",
    description: "Forecasted bookings, platform revenue, cash runway, net income, and scenario planning.",
    href: "/api/admin/financials/pro-forma/export?format=excel",
  },
];

const rangeFilters = [
  { label: "All Time", value: "all" },
  { label: "Today", value: "today" },
  { label: "Last 7 days", value: "week" },
  { label: "Last month", value: "month" },
  { label: "Last 3 months", value: "quarter" },
  { label: "Last 12 months", value: "annual" },
  { label: "YTD", value: "ytd" },
];

const segmentFilters = [
  { label: "All", value: "all" },
  { label: "Bookings", value: "bookings" },
  { label: "Gurus", value: "gurus" },
  { label: "Customers", value: "customers" },
  { label: "Partners", value: "partners" },
  { label: "Payouts", value: "payouts" },
  { label: "Banking", value: "banking" },
  { label: "Growth", value: "growth" },
  { label: "Trust & Safety", value: "trust-safety" },
];

function toneClasses(tone: ReportCard["tone"] | KpiTone) {
  const tones = {
    green: "border-emerald-200 bg-emerald-50 text-emerald-800",
    blue: "border-blue-200 bg-blue-50 text-blue-800",
    purple: "border-purple-200 bg-purple-50 text-purple-800",
    orange: "border-amber-200 bg-amber-50 text-amber-800",
    red: "border-rose-200 bg-rose-50 text-rose-800",
    slate: "border-slate-200 bg-slate-50 text-slate-700",
  };

  return tones[tone];
}

function exportStatusClasses(status: ExportHistoryItem["status"]) {
  const statuses = {
    Ready: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Processing: "border-blue-200 bg-blue-50 text-blue-800",
    Sent: "border-emerald-200 bg-emerald-50 text-emerald-800",
    "Needs Review": "border-amber-200 bg-amber-50 text-amber-800",
    Failed: "border-rose-200 bg-rose-50 text-rose-800",
  };

  return statuses[status];
}

function alertClasses(severity: ManagementAlert["severity"]) {
  const classes = {
    success: "border-emerald-100 bg-emerald-50 text-emerald-800",
    info: "border-blue-100 bg-blue-50 text-blue-800",
    warning: "border-amber-100 bg-amber-50 text-amber-800",
    critical: "border-rose-100 bg-rose-50 text-rose-800",
  };

  return classes[severity];
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatCents(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format((value || 0) / 100);
}

function formatDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function safeNumber(value: unknown, fallback = 0) {
  const numberValue = Number(value);

  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function getRangeDates(range: string) {
  if (range === "all") return { startDate: "", endDate: "" };
  const now = new Date();
  const end = new Date(now);
  const start = new Date(now);

  if (range === "today") {
    start.setHours(0, 0, 0, 0);
  }

  if (range === "week") {
    start.setDate(now.getDate() - 6);
  }

  if (range === "month") {
    start.setMonth(now.getMonth() - 1);
  }

  if (range === "quarter") {
    start.setMonth(now.getMonth() - 3);
  }

  if (range === "annual") {
    start.setFullYear(now.getFullYear() - 1);
  }

  if (range === "ytd") {
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
  }

  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

function getVisibleKpis(kpis: KpiCard[], segment: string) {
  if (segment === "all") return kpis;

  const allowedBySegment: Record<string, string[]> = {
    bookings: ["Gross Bookings", "Platform Revenue", "Refunds / Chargebacks", "Net Margin"],
    customers: ["Gross Bookings", "Platform Revenue", "Refunds / Chargebacks", "Net Margin"],
    gurus: ["Guru Payouts", "Net Margin"],
    partners: ["Partner Commissions", "Net Margin"],
    payouts: ["Guru Payouts", "Partner Commissions", "Stripe Fees", "Refunds / Chargebacks"],
    banking: ["Cash Balance", "Platform Revenue", "Stripe Fees", "Refunds / Chargebacks", "Net Margin"],
    growth: ["Platform Revenue", "Partner Commissions", "Stripe Fees", "Refunds / Chargebacks", "Net Margin", "Cash Balance"],
    "trust-safety": ["Platform Revenue", "Stripe Fees", "Net Margin", "Cash Balance"],
  };

  const allowed = allowedBySegment[segment] || [];

  return kpis.filter((kpi) => allowed.includes(kpi.label));
}

function sectionVisible(segment: string, allowedSegments: string[]) {
  return segment === "all" || allowedSegments.includes(segment);
}

function getSegmentLabel(segment: string) {
  return segmentFilters.find((filter) => filter.value === segment)?.label || "All";
}

function ArrowCircle() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-100 bg-white text-emerald-700 shadow-sm transition group-hover:border-emerald-200 group-hover:bg-emerald-700 group-hover:text-white">
      →
    </span>
  );
}

function ReportCardTile({ card }: { card: ReportCard }) {
  return (
    <Link
      href={card.href}
      className="group flex min-h-[190px] flex-col justify-between rounded-[1.5rem] border border-emerald-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg"
    >
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] ${toneClasses(
              card.tone,
            )}`}
          >
            {card.eyebrow}
          </span>
          {card.wiring ? (
            <span
              className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] ${
                card.wiring === "live"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {card.wiring === "live" ? "Available" : "Planned"}
            </span>
          ) : null}
        </div>

        <h3 className="mt-4 text-xl font-black leading-tight text-slate-950">
          {card.title}
        </h3>

        <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
          {card.description}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-sm font-black text-emerald-800">
          {card.wiring === "next" ? "View roadmap" : "Open report"}
        </span>
        <ArrowCircle />
      </div>
    </Link>
  );
}

function DonutMetric({
  value,
  label,
  percent = 0,
}: {
  value: string;
  label: string;
  percent?: number;
}) {
  const safePercent = Math.max(0, Math.min(100, percent));

  return (
    <div
      className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
      style={{
        background: `conic-gradient(#059669 0 ${safePercent}%, #e5e7eb ${safePercent}% 100%)`,
      }}
    >
      <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
        <span className="text-3xl font-black text-slate-950">{value}</span>
        <span className="text-[11px] font-black uppercase tracking-wide text-emerald-700">
          {label}
        </span>
      </div>
    </div>
  );
}

function getLinePoints(values: number[], width: number, height: number, max = Math.max(...values, 1), min = Math.min(...values, 0)) {
  const range = max - min || 1;

  return values
    .map((value, index) => {
      const x = values.length === 1 ? 0 : (index / (values.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    })
    .join(" ");
}

function getAreaPoints(values: number[], width: number, height: number, max: number, min: number) {
  const linePoints = getLinePoints(values, width, height, max, min);
  return `0,${height} ${linePoints} ${width},${height}`;
}

function ChartLegend({
  items,
}: {
  items: { label: string; colorClass: string }[];
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 text-[11px] font-black text-slate-600"
        >
          <span className={`h-2.5 w-2.5 rounded-full ${item.colorClass}`} />
          {item.label}
        </div>
      ))}
    </div>
  );
}

function RevenueTrendChart({ data }: { data: RevenueTrendPoint[] }) {
  const width = 420;
  const height = 180;
  const labels = data.length ? data.map((item) => item.label) : ["No data"];
  const platformValues = data.length ? data.map((item) => item.platformRevenue) : [0];
  const bookingValues = data.length ? data.map((item) => item.grossBookings) : [0];
  const maxValue = Math.max(...platformValues, ...bookingValues, 1);
  const minValue = Math.min(...platformValues, ...bookingValues, 0);
  const revenueLine = getLinePoints(platformValues, width, height, maxValue, minValue);
  const bookingsLine = getLinePoints(bookingValues, width, height, maxValue, minValue);
  const revenueArea = getAreaPoints(platformValues, width, height, maxValue, minValue);

  return (
    <div className="rounded-[1.5rem] border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-slate-950">Revenue Trend</h3>
          <p className="mt-1 text-xs font-bold text-slate-500">
            Recorded revenue and bookings · last six months within the selected period
          </p>
        </div>
      </div>

      <ChartLegend
        items={[
          { label: "Platform Revenue", colorClass: "bg-emerald-600" },
          { label: "Gross Bookings", colorClass: "bg-emerald-300" },
        ]}
      />

      <div className="mt-5 grid grid-cols-[56px_1fr] gap-3">
        <div className="flex h-[220px] flex-col justify-between pb-8 text-[11px] font-black text-slate-400">
          {[1, 0.75, 0.5, 0.25, 0].map((multiplier) => (
            <span key={multiplier}>{formatCurrency(minValue + (maxValue - minValue) * multiplier)}</span>
          ))}
        </div>

        <div className="relative h-[220px]">
          <div className="absolute inset-0 pb-8">
            <div className="flex h-full flex-col justify-between">
              {[0, 1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="border-t border-dashed border-slate-200"
                />
              ))}
            </div>
          </div>

          <div className="absolute inset-x-0 top-0 bottom-8">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-full w-full"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon points={revenueArea} fill="rgba(16,185,129,0.10)" />
              <polyline
                points={bookingsLine}
                fill="none"
                stroke="rgba(110,231,183,1)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={revenueLine}
                fill="none"
                stroke="rgba(5,150,105,1)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div
            className="absolute inset-x-0 bottom-0 grid text-center text-[11px] font-black text-slate-400"
            style={{
              gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))`,
            }}
          >
            {labels.map((month) => (
              <span key={month}>{month}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ExpenseTrendChart({ data }: { data: ExpenseTrendPoint[] }) {
  const maxTotal = Math.max(
    ...data.map((bar) => Math.max(0, bar.payouts) + Math.max(0, bar.commissions) + Math.max(0, bar.fees) + Math.max(0, bar.other)),
    1,
  );

  return (
    <div className="rounded-[1.5rem] border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-slate-950">Expense Trend</h3>
          <p className="mt-1 text-xs font-bold text-slate-500">
            Provisional recorded expense categories · last six months within the selected period
          </p>
        </div>
      </div>

      <ChartLegend
        items={[
          { label: "Payouts", colorClass: "bg-emerald-500" },
          { label: "Commissions", colorClass: "bg-amber-400" },
          { label: "Fees", colorClass: "bg-sky-400" },
          { label: "Other Expenses", colorClass: "bg-slate-400" },
        ]}
      />

      <div className="mt-5 grid grid-cols-[56px_1fr] gap-3">
        <div className="flex h-[220px] flex-col justify-between pb-8 text-[11px] font-black text-slate-400">
          {[1, 0.8, 0.6, 0.4, 0.2, 0].map((multiplier) => (
            <span key={multiplier}>{formatCurrency(maxTotal * multiplier)}</span>
          ))}
        </div>

        <div className="relative h-[220px]">
          <div className="absolute inset-0 pb-8">
            <div className="flex h-full flex-col justify-between">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <div
                  key={row}
                  className="border-t border-dashed border-slate-200"
                />
              ))}
            </div>
          </div>

          <div className="absolute inset-x-0 top-0 bottom-8">
            <div className="flex h-full items-end gap-4">
              {data.map((bar) => {
                const total =
                  bar.payouts + bar.commissions + bar.fees + bar.other;
                const scale = maxTotal ? 160 / maxTotal : 1;

                return (
                  <div
                    key={bar.month}
                    className="flex flex-1 items-end justify-center"
                  >
                    <div
                      className="flex w-full max-w-[42px] flex-col overflow-hidden rounded-t-xl"
                      style={{ height: `${Math.max(0, total * scale)}px` }}
                    >
                      <div
                        className="bg-slate-400"
                        style={{ height: `${Math.max(0, bar.other * scale)}px` }}
                      />
                      <div
                        className="bg-sky-400"
                        style={{ height: `${Math.max(0, bar.fees * scale)}px` }}
                      />
                      <div
                        className="bg-amber-400"
                        style={{
                          height: `${Math.max(0, bar.commissions * scale)}px`,
                        }}
                      />
                      <div
                        className="bg-emerald-500"
                        style={{
                          height: `${Math.max(0, bar.payouts * scale)}px`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="absolute inset-x-0 bottom-0 grid text-center text-[11px] font-black text-slate-400"
            style={{
              gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))`,
            }}
          >
            {data.map((bar) => (
              <span key={bar.month}>{bar.month}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CashFlowByCategoryChart({ data }: { data: CashFlowCategory[] }) {
  const maxAbsValue = Math.max(
    ...data.map((category) => Math.abs(category.value)),
    1,
  );

  return (
    <div className="rounded-[1.5rem] border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-base font-black text-slate-950">
            Posted Bank Cash Movement
          </h3>
          <p className="mt-1 text-xs font-bold text-slate-500">
            Posted credits and debits, including transfers and unclassified activity
          </p>
        </div>

        <span className="inline-flex w-fit rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-emerald-700">
          Live
        </span>
      </div>

      <ChartLegend
        items={[
          { label: "Cash In", colorClass: "bg-emerald-600" },
          { label: "Cash Out", colorClass: "bg-rose-500" },
          { label: "Net bank movement", colorClass: "bg-slate-800" },
        ]}
      />

      <div className="mt-5 space-y-3">
        {data.map((category) => {
          const widthPercent = Math.max(
            0,
            Math.round((Math.abs(category.value) / maxAbsValue) * 100),
          );

          const barColor =
            category.type === "inflow"
              ? "bg-emerald-600"
              : category.type === "net"
                ? "bg-slate-800"
                : "bg-rose-500";

          const rowBg =
            category.type === "net"
              ? "bg-slate-50 border-slate-200"
              : "bg-white border-slate-100";

          const valueColor =
            category.type === "inflow"
              ? "text-emerald-700"
              : category.type === "net"
                ? "text-slate-950"
                : "text-rose-600";

          return (
            <div
              key={category.label}
              className={`rounded-xl border px-3 py-2 ${rowBg}`}
            >
              <div className="grid grid-cols-[1fr_auto] gap-3 text-xs font-black">
                <span className="text-slate-600">{category.label}</span>
                <span className={valueColor}>{category.displayValue}</span>
              </div>

              <div className="mt-2 grid grid-cols-[1fr_1fr] items-center gap-0">
                {category.value < 0 ? (
                  <>
                    <div className="flex justify-end border-r border-slate-300 pr-1">
                      <span
                        className={`h-4 rounded-l-full ${barColor}`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                    <div />
                  </>
                ) : (
                  <>
                    <div className="border-r border-slate-300" />
                    <div className="pl-1">
                      <span
                        className={`block h-4 rounded-r-full ${barColor}`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">
              Net Posted Bank Movement
            </p>
            <p className="mt-1 text-sm font-bold text-slate-600">
              Bank postings for the selected period, not a reconciled cash balance or a profit statement.
            </p>
          </div>

          <p className="text-2xl font-black text-emerald-800">
            {data.find((item) => item.type === "net")?.displayValue || "$0"}
          </p>
        </div>
      </div>
    </div>
  );
}

function getPlaidBankingSummary(overview: FinancialOverviewResponse): PlaidBankingSummary {
  const kpis = Array.isArray(overview.kpis) ? overview.kpis : [];
  const cashBalance = safeNumber(
    kpis.find((kpi) => kpi.label === "Cash Balance")?.rawValue,
  );
  const availableCash = safeNumber(
    kpis.find((kpi) => kpi.label === "Available Cash")?.rawValue,
    cashBalance,
  );
  const banking: PlaidBankingSummary = overview.plaidBanking ?? {
    connectedBusinessAccounts: 0,
    businessCheckingAccounts: 0,
    businessSavingsAccounts: 0,
    currentCashBalance: cashBalance,
    availableCashBalance: availableCash,
    postedTransactions: 0,
    pendingTransactions: 0,
    needsReviewTransactions: 0,
    manualCategorizedTransactions: 0,
    uncategorizedTransactions: 0,
    businessOnlyFeed: true,
    lastSyncedAt: null,
  };

  return {
    connectedBusinessAccounts: safeNumber(banking.connectedBusinessAccounts),
    businessCheckingAccounts: safeNumber(banking.businessCheckingAccounts),
    businessSavingsAccounts: safeNumber(banking.businessSavingsAccounts),
    currentCashBalance: safeNumber(banking.currentCashBalance, cashBalance),
    availableCashBalance: safeNumber(
      banking.availableCashBalance,
      availableCash || cashBalance,
    ),
    postedTransactions: safeNumber(banking.postedTransactions),
    pendingTransactions: safeNumber(banking.pendingTransactions),
    needsReviewTransactions: safeNumber(banking.needsReviewTransactions),
    manualCategorizedTransactions: safeNumber(
      banking.manualCategorizedTransactions,
    ),
    uncategorizedTransactions: safeNumber(banking.uncategorizedTransactions),
    businessOnlyFeed:
      typeof banking.businessOnlyFeed === "boolean"
        ? banking.businessOnlyFeed
        : true,
    lastSyncedAt: banking.lastSyncedAt || null,
    balanceUpdatedAt: banking.balanceUpdatedAt || null,
    currentBalanceAvailable: banking.currentBalanceAvailable === true,
    availableBalanceAvailable: banking.availableBalanceAvailable === true,
    incompleteReconnect: banking.incompleteReconnect === true,
  };
}

function PlaidBankingSummaryPanel({
  overview,
}: {
  overview: FinancialOverviewResponse;
}) {
  const banking = getPlaidBankingSummary(overview);
  const hasBusinessAccounts = banking.connectedBusinessAccounts > 0;
  const reviewTotal = Math.max(banking.needsReviewTransactions, banking.uncategorizedTransactions);

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-700">
            Plaid / NFCU Business Banking
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Business Checking, Savings & Transaction Feed
          </h2>
          <p className="mt-2 max-w-5xl text-sm font-semibold leading-6 text-slate-600">
            This dashboard is wired to the same Plaid/NFCU banking foundation used
            by Banking, P&amp;L, Cash Flow, General Ledger, Balance Sheet,
            Reconciliation, and Pro Forma. It only summarizes business checking
            and business savings activity from the financial overview API.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ${
              hasBusinessAccounts
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {hasBusinessAccounts ? "Business Feed Connected" : "Needs Banking Review"}
          </span>

          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ${
              banking.businessOnlyFeed
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {banking.businessOnlyFeed ? "Business Only" : "Review Account Scope"}
          </span>

          <Link
            href="/admin/financials/plaid"
            className="rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-800"
          >
            Open Banking
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-[1.25rem] border border-emerald-100 bg-emerald-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
            Business Accounts
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {banking.connectedBusinessAccounts.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            {banking.businessCheckingAccounts} checking · {banking.businessSavingsAccounts} savings
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-blue-100 bg-blue-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-700">
            Current Cash
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {banking.currentBalanceAvailable ? formatCurrency(banking.currentCashBalance) : "Unavailable"}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Stored NFCU balance · {banking.balanceUpdatedAt ? formatDateTime(banking.balanceUpdatedAt) : "timestamp unknown"}
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-sky-100 bg-sky-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-sky-700">
            Available Cash
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {banking.availableBalanceAvailable ? formatCurrency(banking.availableCashBalance) : "Unavailable"}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Available for operations
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-emerald-100 bg-white p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
            Posted Rows
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {banking.postedTransactions.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Bank-posted transactions
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-amber-100 bg-amber-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700">
            Pending Rows
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {banking.pendingTransactions.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            May change when posted
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-rose-100 bg-rose-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-rose-700">
            Needs Review
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {reviewTotal.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Category cleanup queue
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefd] p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            Manual Categorized
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {banking.manualCategorizedTransactions.toLocaleString()}
          </p>
          <p className="mt-1 text-sm font-semibold leading-6 text-slate-600">
            Rows manually assigned to financial report categories and ready to
            feed P&amp;L, Cash Flow, General Ledger, Balance Sheet, and Reconciliation.
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefd] p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            Uncategorized
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {banking.uncategorizedTransactions.toLocaleString()}
          </p>
          <p className="mt-1 text-sm font-semibold leading-6 text-slate-600">
            Rows still needing income, expense, transfer, owner equity, owner draw,
            liability, or ignore classification.
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-slate-100 bg-[#fbfefd] p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            Last Sync
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {banking.lastSyncedAt ? formatDateTime(banking.lastSyncedAt) : "Not synced"}
          </p>
          <p className="mt-1 text-sm font-semibold leading-6 text-slate-600">
            This should update when the Plaid sync route pulls business banking
            activity into SitGuru.
          </p>
        </div>
      </div>
    </section>
  );
}

function TrustSafetyFinancialsPanel({
  financials,
}: {
  financials: TrustSafetyFinancialsResponse;
}) {
  const safeFinancials = financials ?? fallbackTrustSafetyFinancials;
  const rawTotals = safeFinancials.totals ?? fallbackTrustSafetyFinancials.totals;
  const totals = {
    purchases: safeNumber(rawTotals.purchases),
    revenueCents: safeNumber(rawTotals.revenueCents),
    outstandingCents: safeNumber(rawTotals.outstandingCents),
    bookingDeductionRemainingCents: safeNumber(
      rawTotals.bookingDeductionRemainingCents,
    ),
    approvalPending: safeNumber(rawTotals.approvalPending),
    checkrReady: safeNumber(rawTotals.checkrReady),
    clearCount: safeNumber(rawTotals.clearCount),
    bookableCount: safeNumber(rawTotals.bookableCount),
  };
  const plans = (
    Array.isArray(safeFinancials.plans)
      ? safeFinancials.plans
      : fallbackTrustSafetyFinancials.plans
  ).map((plan) => ({
    planKey: plan.planKey || "unknown-plan",
    planName: plan.planName || "Screening Plan",
    purchases: safeNumber(plan.purchases),
    revenueCents: safeNumber(plan.revenueCents),
    outstandingCents: safeNumber(plan.outstandingCents),
    bookingDeductionRemainingCents: safeNumber(
      plan.bookingDeductionRemainingCents,
    ),
    approvalPending: safeNumber(plan.approvalPending),
    checkrReady: safeNumber(plan.checkrReady),
    clearCount: safeNumber(plan.clearCount),
    bookableCount: safeNumber(plan.bookableCount),
  }));

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-700">
            Trust &amp; Safety Financials
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Screening Plan Revenue, Balances &amp; Recovery
          </h2>
          <p className="mt-2 max-w-5xl text-sm font-semibold leading-6 text-slate-600">
            Track Paw in Full, Pawstep Plan, and Book &amp; Bark Plan revenue,
            outstanding balances, booking deduction recovery, management approval
            exposure, and Checkr-ready financial clearance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ${
              safeFinancials.isLive
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {safeFinancials.isLive ? "Live Supabase" : "Unavailable / Offline"}
          </span>

          <Link
            href="/admin/background-checks"
            className="rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-800"
          >
            Open Trust &amp; Safety
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-[1.25rem] border border-emerald-100 bg-emerald-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">Revenue</p>
          <p className="mt-2 text-2xl font-black text-slate-950">{formatCents(totals.revenueCents)}</p>
          <p className="mt-1 text-xs font-bold text-slate-600">Trust &amp; Safety collected</p>
        </div>

        <div className="rounded-[1.25rem] border border-blue-100 bg-blue-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-700">Purchases</p>
          <p className="mt-2 text-2xl font-black text-slate-950">{totals.purchases.toLocaleString()}</p>
          <p className="mt-1 text-xs font-bold text-slate-600">Plans selected</p>
        </div>

        <div className="rounded-[1.25rem] border border-amber-100 bg-amber-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700">Outstanding</p>
          <p className="mt-2 text-2xl font-black text-slate-950">{formatCents(totals.outstandingCents)}</p>
          <p className="mt-1 text-xs font-bold text-slate-600">Remaining balances</p>
        </div>

        <div className="rounded-[1.25rem] border border-orange-100 bg-orange-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-orange-700">Book &amp; Bark</p>
          <p className="mt-2 text-2xl font-black text-slate-950">{formatCents(totals.bookingDeductionRemainingCents)}</p>
          <p className="mt-1 text-xs font-bold text-slate-600">Booking deduction recovery</p>
        </div>

        <div className="rounded-[1.25rem] border border-rose-100 bg-rose-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-rose-700">Approval Exposure</p>
          <p className="mt-2 text-2xl font-black text-slate-950">{totals.approvalPending.toLocaleString()}</p>
          <p className="mt-1 text-xs font-bold text-slate-600">Financed plans pending</p>
        </div>

        <div className="rounded-[1.25rem] border border-emerald-100 bg-white p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">Checkr Ready</p>
          <p className="mt-2 text-2xl font-black text-slate-950">{totals.checkrReady.toLocaleString()}</p>
          <p className="mt-1 text-xs font-bold text-slate-600">Financially cleared</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <Link
            key={plan.planKey}
            href={`/admin/background-checks?plan=${encodeURIComponent(plan.planKey)}`}
            className="group rounded-[1.5rem] border border-slate-100 bg-[#fbfefd] p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:bg-white hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">Plan Performance</p>
                <h3 className="mt-2 text-xl font-black text-slate-950">{plan.planName}</h3>
              </div>
              <ArrowCircle />
            </div>

            <div className="mt-5 grid gap-3 text-sm font-bold text-slate-600">
              <p className="flex justify-between gap-4">
                <span>Purchases</span>
                <span className="text-slate-950">{plan.purchases.toLocaleString()}</span>
              </p>
              <p className="flex justify-between gap-4">
                <span>Revenue</span>
                <span className="text-slate-950">{formatCents(plan.revenueCents)}</span>
              </p>
              <p className="flex justify-between gap-4">
                <span>Outstanding</span>
                <span className="text-slate-950">{formatCents(plan.outstandingCents)}</span>
              </p>
              <p className="flex justify-between gap-4">
                <span>Approvals Pending</span>
                <span className="text-slate-950">{plan.approvalPending.toLocaleString()}</span>
              </p>
              <p className="flex justify-between gap-4">
                <span>Checkr Ready</span>
                <span className="text-slate-950">{plan.checkrReady.toLocaleString()}</span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function GrowthReferralFinancialsPanel({
  financials,
}: {
  financials: GrowthReferralFinancialsResponse;
}) {
  const safeFinancials = financials ?? fallbackGrowthReferralFinancials;
  const totals = safeFinancials.totals ?? fallbackGrowthReferralFinancials.totals;
  const summaryRows = Array.isArray(safeFinancials.summaryRows)
    ? safeFinancials.summaryRows
    : [];
  const roiRows = Array.isArray(safeFinancials.roiRows)
    ? safeFinancials.roiRows
    : [];

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-700">
            Growth, Referrals &amp; Marketing ROI
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Growth Costs, Reward Liability &amp; Campaign Return
          </h2>
          <p className="mt-2 max-w-5xl text-sm font-semibold leading-6 text-slate-600">
            Financials now includes the same Growth &amp; Referrals foundation:
            campaign costs, referral reward liability, issued reward expense,
            attributed revenue, cost per signup, cost per booking, and campaign
            ROI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ${
              safeFinancials.isLive
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {safeFinancials.isLive ? "Live Supabase Views" : "Unavailable / Offline"}
          </span>

          <Link
            href="/admin/referrals"
            className="rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-800"
          >
            Open Growth &amp; Referrals
          </Link>
        </div>
      </div>

      {safeFinancials.message ? (
        <div
          className={`mb-5 rounded-[1.25rem] border p-4 ${
            safeFinancials.isLive
              ? "border-emerald-100 bg-emerald-50"
              : "border-amber-100 bg-amber-50"
          }`}
        >
          <p
            className={`text-xs font-black uppercase tracking-[0.18em] ${
              safeFinancials.isLive ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            Growth Financial Feed
          </p>
          <p className="mt-1 text-sm font-bold leading-6 text-slate-700">
            {safeFinancials.message}
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-[1.25rem] border border-emerald-100 bg-emerald-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
            Marketing Expense
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {formatCurrency(totals.marketingExpense)}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Campaign costs in financial views
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-amber-100 bg-amber-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700">
            Reward Liability
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {formatCurrency(totals.pendingRewardLiability)}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Pending referral reward exposure
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-blue-100 bg-blue-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-700">
            Issued Rewards
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {formatCurrency(totals.issuedReferralRewards)}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Referral rewards already expensed
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-emerald-100 bg-white p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
            Attributed Revenue
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {formatCurrency(totals.totalAttributedRevenue)}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Revenue tied to campaign events
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-sky-100 bg-sky-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-sky-700">
            Growth ROI
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {totals.overallRoiPercent === null
              ? "Need cost data"
              : `${Math.round(totals.overallRoiPercent)}%`}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            Revenue vs growth costs
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-purple-100 bg-purple-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-purple-700">
            Campaigns
          </p>
          <p className="mt-2 text-2xl font-black text-slate-950">
            {totals.campaignsTracked.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            ROI rows available
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[1.5rem] border border-slate-100 bg-[#fbfefd] p-5">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">
            Funnel tracked in financials
          </p>
          <h3 className="mt-2 text-xl font-black text-slate-950">
            Clicks → Leads → Signups → Bookings
          </h3>

          <div className="mt-5 grid gap-3 text-sm font-bold text-slate-600">
            <p className="flex justify-between gap-4">
              <span>Clicks / QR scans</span>
              <span className="text-slate-950">{totals.clicks.toLocaleString()}</span>
            </p>
            <p className="flex justify-between gap-4">
              <span>Leads / applications</span>
              <span className="text-slate-950">{totals.leads.toLocaleString()}</span>
            </p>
            <p className="flex justify-between gap-4">
              <span>Signups</span>
              <span className="text-slate-950">{totals.signups.toLocaleString()}</span>
            </p>
            <p className="flex justify-between gap-4">
              <span>Bookings</span>
              <span className="text-slate-950">{totals.bookings.toLocaleString()}</span>
            </p>
            <p className="flex justify-between gap-4 border-t border-slate-200 pt-3">
              <span>Net growth return</span>
              <span className="text-slate-950">{formatCurrency(totals.netGrowthReturn)}</span>
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.5rem] border border-slate-100 bg-white">
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">
              Top campaign ROI rows
            </p>
          </div>

          <div className="max-h-[360px] overflow-auto">
            {roiRows.length > 0 ? (
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-slate-400">
                      Campaign
                    </th>
                    <th className="px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-slate-400">
                      Bookings
                    </th>
                    <th className="px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-slate-400">
                      Revenue
                    </th>
                    <th className="px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-slate-400">
                      Cost
                    </th>
                    <th className="px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-slate-400">
                      ROI
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {roiRows.slice(0, 8).map((row) => (
                    <tr
                      key={`${row.campaign_slug || row.campaign_name}-${row.channel}`}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="px-5 py-4">
                        <p className="font-black text-slate-950">
                          {row.campaign_name}
                        </p>
                        <p className="text-xs font-bold text-slate-500">
                          {row.channel || "unknown"} · {row.growth_signal}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-bold text-slate-700">
                        {safeNumber(row.bookings).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 font-bold text-slate-700">
                        {formatCurrency(safeNumber(row.attributed_revenue))}
                      </td>
                      <td className="px-5 py-4 font-bold text-slate-700">
                        {formatCurrency(safeNumber(row.total_cost))}
                      </td>
                      <td className="px-5 py-4 font-black text-emerald-700">
                        {row.roi_percent === null
                          ? "Need cost"
                          : `${Math.round(safeNumber(row.roi_percent))}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-5">
                <p className="text-sm font-bold leading-6 text-slate-600">
                  No campaign ROI rows yet. Add campaign events and costs for
                  QR codes, flyers, paid ads, partner links, Ambassador links,
                  and referral campaigns to populate this table.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {summaryRows.length > 0 ? (
        <div className="mt-5 rounded-[1.5rem] border border-slate-100 bg-[#fbfefd] p-5">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">
            Financial category rollup
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {summaryRows.slice(0, 8).map((row) => (
              <div
                key={`${row.financial_category}-${row.financial_statement_section}-${row.source}`}
                className="rounded-[1.25rem] border border-slate-100 bg-white p-4"
              >
                <p className="text-sm font-black text-slate-950">
                  {row.financial_category}
                </p>
                <p className="mt-1 text-xs font-bold text-slate-500">
                  {row.financial_statement_section}
                </p>
                <p className="mt-3 text-xl font-black text-emerald-800">
                  {formatCurrency(safeNumber(row.total_amount))}
                </p>
                <p className="mt-1 text-xs font-bold text-slate-500">
                  {safeNumber(row.row_count).toLocaleString()} row(s)
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function PaymentOperationsPanel() {
  const paymentOptionRows = [
    {
      title: "Checkout methods",
      value: "Card, wallets, Link, saved method, ACH",
      helper:
        "Admin can verify which desktop/mobile payment preference was selected before Stripe checkout.",
      href: "/admin/payments",
    },
    {
      title: "Credits and codes",
      value: "PawPerks, referral, promo, gift credit",
      helper:
        "Keeps customer credit requests visible before reconciliation, support, refunds, and CPA review.",
      href: "/admin/payments",
    },
    {
      title: "Guru tips",
      value: "100% tip visibility",
      helper:
        "Separates optional tips from marketplace support so Guru payout reviews stay clear.",
      href: "/admin/financials/payouts",
    },
  ];

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-700">
            Payment Options Operations
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Desktop and Mobile Checkout Reconciliation
          </h2>
          <p className="mt-2 max-w-5xl text-sm font-semibold leading-6 text-slate-600">
            Financials now points directly to the Admin Payments dashboard so selected
            payment options, wallet choices, PawPerks/referral credits, promo codes,
            gift/SitGuru credits, custom quote requests, Guru tips, refunds, disputes,
            and payout exposure can be reviewed from one operations workflow.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/payments"
            className="rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-800"
          >
            Open Admin Payments
          </Link>
          <Link
            href="/admin/bookings"
            className="rounded-full border border-emerald-200 bg-white px-4 py-2.5 text-xs font-black text-emerald-800 shadow-sm transition hover:bg-emerald-50"
          >
            Audit Bookings
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {paymentOptionRows.map((item) => (
          <Link
            key={item.title}
            href={item.href}
            className="group rounded-[1.5rem] border border-slate-100 bg-[#fbfefd] p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:bg-white hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">
                  {item.title}
                </p>
                <h3 className="mt-2 text-xl font-black text-slate-950">
                  {item.value}
                </h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                  {item.helper}
                </p>
              </div>
              <ArrowCircle />
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-5 rounded-[1.5rem] border border-amber-100 bg-amber-50 p-5">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-700">
          Owner note
        </p>
        <p className="mt-2 text-sm font-bold leading-6 text-slate-700">
          Older bookings may show “Not selected” until the updated desktop/mobile booking
          payload is live. New booking rows should populate selected payment option,
          credit signals, promo/gift code signals, custom quote status, and tip data.
        </p>
      </div>
    </section>
  );
}

function ManagementAlerts({ alerts }: { alerts: ManagementAlert[] }) {
  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-slate-700">
            Management Alerts
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Needs attention
          </h2>
          <p className="mt-2 max-w-5xl text-sm font-semibold leading-6 text-slate-600">
            Review outstanding financial issues.
          </p>
        </div>

        <Link
          href="/admin/financials/cpa-handoff"
          className="inline-flex w-fit rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-800"
        >
          Open CPA Handoff
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {alerts.map((alert) => (
          <Link
            key={alert.id}
            href={alert.href}
            className={`group rounded-2xl border p-3.5 shadow-sm transition hover:shadow-md ${alertClasses(
              alert.severity,
            )}`}
          >
            <p className="text-xs font-black uppercase tracking-[0.18em] opacity-80">
              {alert.severity}
            </p>
            <h3 className="mt-2 text-sm font-black leading-tight">
              {alert.title}
            </h3>
            <p className="mt-1 text-xs leading-5 opacity-90">
              {alert.description}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-current/10 pt-4">
              <span className="text-sm font-black">Review</span>
              <ArrowCircle />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function RecentExportActivity() {
  const [history, setHistory] = useState<ExportHistoryItem[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("Loading recent export activity...");

  async function fetchLoadHistory() {
    return fetch("/api/admin/financials/export-history", {
        cache: "no-store",
      }).then(async (response) => {

      const json = (await response.json()) as ExportHistoryResponse;

      if (!response.ok || !json.ok) {
        setHistory([]);
        setIsLive(false);
        setMessage(json.message || "Unable to load recent export activity.");
        return;
      }

      setHistory(Array.isArray(json.history) ? json.history.slice(0, 5) : []);
      setIsLive(Boolean(json.isLive));
      setMessage(
        json.isLive
          ? "Live export history connected."
          : json.message || "Export activity is unavailable.",
      );
    }).catch((error) => {
      setHistory([]);
      setIsLive(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to load recent export activity.",
      );
    }).finally(() => {
      setLoading(false);
    });
  }

  function loadHistory() {
    setLoading(true);
    return fetchLoadHistory();
  }

  useEffect(() => {
    fetchLoadHistory();
  }, []);

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-slate-700">
            Recent Export Activity
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Latest CPA, Tax & Financial Exports
          </h2>
          <p className="mt-2 max-w-5xl text-sm font-semibold leading-6 text-slate-600">
            View the most recent export records created from the Financial Export
            Center, including CPA packages, tax packages, invoices, purchase
            orders, CSVs, Excel files, PDFs, and ZIP archives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ${
              isLive
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {isLive ? "Live Supabase" : "Unavailable / Offline"}
          </span>

          <button
            type="button"
            onClick={loadHistory}
            disabled={loading}
            className="rounded-full border border-emerald-100 bg-white px-4 py-2.5 text-xs font-black text-emerald-800 shadow-sm transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            href="/admin/financials/exports"
            className="rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-800"
          >
            Open Export Center
          </Link>
        </div>
      </div>

      <div
        className={`mb-4 rounded-[1.25rem] border p-4 ${
          isLive
            ? "border-emerald-100 bg-emerald-50"
            : "border-amber-100 bg-amber-50"
        }`}
      >
        <p
          className={`text-xs font-black uppercase tracking-[0.18em] ${
            isLive ? "text-emerald-700" : "text-amber-700"
          }`}
        >
          Export Feed Status
        </p>
        <p className="mt-1 text-sm font-bold leading-6 text-slate-700">
          {message}
        </p>
      </div>

      {history.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-5">
          {history.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="group flex min-h-[230px] flex-col justify-between rounded-[1.5rem] border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:bg-emerald-50/40 hover:shadow-lg"
            >
              <div>
                <span
                  className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] ${exportStatusClasses(
                    item.status,
                  )}`}
                >
                  {item.status}
                </span>

                <h3 className="mt-3 text-base font-black leading-tight text-slate-950">
                  {item.title}
                </h3>

                <p className="mt-2 text-xs font-bold leading-5 text-slate-500">
                  {item.period}
                </p>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                      Format
                    </p>
                    <p className="mt-1 text-sm font-black text-slate-700">
                      {item.format}
                    </p>
                  </div>

                  <ArrowCircle />
                </div>

                <p className="mt-3 text-[11px] font-bold text-slate-500">
                  {item.createdAt}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-[1.5rem] border border-slate-100 bg-slate-50 p-5">
          <p className="text-sm font-bold text-slate-600">
            No export activity found yet. Open the Export Center and generate a
            package, invoice, purchase order, PDF, Excel, CSV, or ZIP record.
          </p>
        </div>
      )}
    </section>
  );
}

function SourceHealthPanel({
  sources,
  isLive,
  fallbackUsed,
}: {
  sources: SourceHealth[];
  isLive: boolean;
  fallbackUsed: boolean;
}) {
  const normalizedSources = sources.map((source, index) => ({
    ...source,
    uniqueKey:
      source.id ||
      `${source.table}-${source.message}-${source.rowCount}-${source.ok}-${index}`,
  }));

  const goodSources = normalizedSources.filter((source) => source.ok).length;
  const rowsLoaded = normalizedSources.reduce(
    (total, source) => total + source.rowCount,
    0,
  );

  return (
    <section className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-slate-700">
            Live Data Health
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Supabase Financial Sources
          </h2>
          <p className="mt-2 max-w-5xl text-sm font-semibold leading-6 text-slate-600">
            The overview safely checks available tables and keeps the dashboard
            running even when some financial tables are not created yet.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-[1.25rem] border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
              Mode
            </p>
            <p className="mt-2 text-xl font-black text-slate-950">
              {isLive ? "Live" : "Fallback"}
            </p>
          </div>

          <div className="rounded-[1.25rem] border border-blue-100 bg-blue-50 p-4">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-700">
              Sources OK
            </p>
            <p className="mt-2 text-xl font-black text-slate-950">
              {goodSources}/{normalizedSources.length}
            </p>
          </div>

          <div className="rounded-[1.25rem] border border-amber-100 bg-amber-50 p-4">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700">
              Rows Loaded
            </p>
            <p className="mt-2 text-xl font-black text-slate-950">
              {rowsLoaded}
            </p>
          </div>
        </div>
      </div>

      {fallbackUsed ? (
        <div className="mt-5 rounded-[1.25rem] border border-amber-100 bg-amber-50 p-4">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-700">
            Live Data Unavailable
          </p>
          <p className="mt-1 text-sm font-bold leading-6 text-slate-700">
            Live financial data is unavailable for this section. SitGuru is showing
            no verified financial totals until the source recovers.
          </p>
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {normalizedSources.map((source) => (
          <div
            key={source.uniqueKey}
            className={`rounded-[1.25rem] border p-4 ${
              source.ok
                ? "border-emerald-100 bg-emerald-50"
                : "border-slate-100 bg-slate-50"
            }`}
          >
            <p
              className={`text-xs font-black uppercase tracking-[0.16em] ${
                source.ok ? "text-emerald-700" : "text-slate-500"
              }`}
            >
              {source.ok ? "Connected" : "Not Connected"}
            </p>
            <h3 className="mt-2 text-base font-black text-slate-950">
              {source.table}
            </h3>
            <p className="mt-1 text-sm font-bold text-slate-600">
              Rows: {source.rowCount}
            </p>
            <p className="mt-2 text-xs font-semibold leading-5 text-slate-500">
              {source.message}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}



type FinanceColor = "blue" | "teal" | "amber" | "violet" | "emerald" | "rose" | "slate";
const financeColors: Record<FinanceColor, {tile:string; icon:string; label:string}> = {
  blue: { tile:"border-blue-200 bg-blue-50 hover:border-blue-300", icon:"bg-blue-600 text-white",label:"text-blue-900" },
  teal: { tile:"border-teal-200 bg-teal-50 hover:border-teal-300", icon:"bg-teal-600 text-white",label:"text-teal-900" },
  amber: { tile:"border-orange-200 bg-orange-50 hover:border-orange-300", icon:"bg-orange-600 text-white",label:"text-orange-900" },
  violet: { tile:"border-violet-200 bg-violet-50 hover:border-violet-300", icon:"bg-violet-600 text-white",label:"text-violet-900" },
  emerald: { tile:"border-emerald-200 bg-emerald-50 hover:border-emerald-300", icon:"bg-emerald-700 text-white",label:"text-emerald-900" },
  rose: { tile:"border-rose-200 bg-rose-50 hover:border-rose-300", icon:"bg-rose-600 text-white",label:"text-rose-900" },
  slate: { tile:"border-slate-200 bg-slate-50 hover:border-slate-300", icon:"bg-slate-600 text-white",label:"text-slate-800" },
};

function FinanceSummaryTile({label,value,detail,href,tone,icon:Icon}:{label:string;value:string|number;detail:string;href:string;tone:FinanceColor;icon:LucideIcon}) {
  const color=financeColors[tone];
  return <Link href={href} className={"group flex min-w-0 flex-col rounded-2xl border p-3 shadow-sm transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 sm:p-4 "+color.tile}>
    <div className="flex items-start justify-between gap-1.5"><span className={"inline-flex shrink-0 rounded-xl p-2 "+color.icon}><Icon size={18} aria-hidden="true"/></span><ArrowUpRight size={16} className={"shrink-0 opacity-70 "+color.label} aria-hidden="true"/></div>
    <p className={"mt-2 text-xs font-bold leading-5 sm:text-sm "+color.label}>{label}</p>
    <p className="mt-1 break-words text-2xl font-black leading-tight tracking-tight text-[#0F2744] tabular-nums sm:text-3xl">{value}</p>
    <p className="mt-1.5 text-xs leading-5 text-slate-700">{detail}</p>
  </Link>;
}


function FinanceMiniChart({title,detail,href,items}:{title:string;detail:string;href:string;items:{label:string;value:number;color:string;display:string}[]}) {
  const max=Math.max(1,...items.map((item)=>Math.abs(item.value)));
  return <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-2"><h3 className="text-sm font-black text-[#0F2744] sm:text-base">{title}</h3><Link href={href} aria-label={"Open "+title} className="rounded-lg bg-blue-50 p-2 text-blue-700"><ArrowUpRight size={16}/></Link></div>
    <div className="mt-3 space-y-3">{items.map((item)=><div key={item.label}><div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold"><span className="text-slate-700">{item.label}</span><span className="font-black tabular-nums text-[#0F2744]">{item.display}</span></div><div aria-hidden="true" className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{width:Math.abs(item.value)/max*100+"%",backgroundColor:item.color}}/></div></div>)}</div>
    <p className="mt-3 text-[11px] leading-4 text-slate-600">{detail}</p>
  </div>;
}

function TransactionReviewChart({review,total,period}:{review:number;total:number;period:string}) {
  const valid=Number.isFinite(review)&&Number.isFinite(total)&&total>0&&review>=0&&review<=total;
  const pct=valid?review/total*100:0;
  return <div className="min-w-0 rounded-2xl border border-orange-200 bg-white p-3.5 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-2"><h3 className="text-sm font-black text-[#0F2744] sm:text-base">Transaction review</h3><Link href="/admin/financials/plaid" aria-label="Review transactions" className="rounded-lg bg-orange-50 p-2 text-orange-800"><ListChecks size={16}/></Link></div>
    <div className="mt-3 flex flex-wrap items-center gap-4">
      <div className="relative h-24 w-24 shrink-0 rounded-full" style={{background:valid?`conic-gradient(#ea580c 0 ${pct}%, #dbeafe ${pct}% 100%)`:"#e2e8f0"}} role="img" aria-label={valid?`${review} of ${total} loaded bank transactions flagged for review`:"No valid transaction breakdown"}><div className="absolute inset-2.5 flex flex-col items-center justify-center rounded-full bg-white"><span className="text-xl font-black tabular-nums text-[#0F2744]">{valid?Math.round(pct)+"%":"—"}</span><span className="text-[10px] font-semibold text-slate-600">flagged</span></div></div>
      <div className="min-w-0 flex-1 space-y-2 text-xs"><div className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full bg-orange-600"/><span className="text-slate-700">Needs review</span><strong className="ml-auto tabular-nums">{valid?review.toLocaleString():"—"}</strong></div><div className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full bg-blue-200"/><span className="text-slate-700">Other loaded</span><strong className="ml-auto tabular-nums">{valid?(total-review).toLocaleString():"—"}</strong></div></div>
    </div>
    <p className="mt-3 text-[11px] leading-4 text-slate-600">{period} · loaded records, not a reconciliation score.</p>
  </div>;
}

function FinanceDetails({ title, description, children, tone = "blue" }: { title: string; description: string; children: ReactNode; tone?: FinanceColor }) {
  const color=financeColors[tone];
  return <details className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <summary className={"flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 focus-visible:outline focus-visible:outline-blue-600 sm:p-5 [&::-webkit-details-marker]:hidden "+color.tile}>
      <div className="flex min-w-0 items-start gap-3"><span className={"shrink-0 rounded-xl p-2 "+color.icon}><FileText size={18} aria-hidden="true"/></span><div className="min-w-0"><h2 className="text-base font-bold text-[#0F2744]">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-700">{description}</p></div></div>
      <ChevronDown size={20} aria-hidden="true" className={"shrink-0 transition group-open:rotate-180 "+color.label}/>
    </summary>
    <div className="space-y-4 border-t border-slate-100 p-2 sm:p-4">{children}</div>
  </details>;
}

function FinanceDirectory() {
  const [query,setQuery] = useState("");
  const groups = [
    {title:"Statements & planning",tone:"bg-emerald-50 text-emerald-900",items:coreStatements},
    {title:"Accounting & monthly close",tone:"bg-sky-50 text-sky-900",items:supportingRecords},
    {title:"Banking & payments",tone:"bg-violet-50 text-violet-900",items:operatingFinance},
    {title:"Reports & taxes",tone:"bg-amber-50 text-amber-900",items:[...reportingPeriods,{title:"Tax Center",description:"Annual tax preparation and contractor reporting support",href:"/admin/financials/tax-reports"},{title:"Financial Export Center",description:"Saved financial reports and downloadable packages",href:"/admin/financials/exports"},...statementExportLinks]},
  ];
  const search=query.trim().toLowerCase();
  const matches=groups.map((group)=>({...group,items:group.items.filter((item)=>!search || search.split(/\s+/).every((word)=>(item.title+" "+item.description+" "+item.href).toLowerCase().includes(word)))})).filter((group)=>group.items.length);
  return <section id="finance-tools" className="scroll-mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Finance workspace</p><h2 className="mt-1 text-2xl font-black tracking-tight">Find a financial tool</h2><p className="mt-1 text-sm text-slate-600">Statements, payments, taxes & exports.</p></div><label className="block w-full sm:max-w-sm"><span className="sr-only">Search financial tools</span><input type="search" value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Search reports, tax, contractors..." className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"/></label></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">{matches.map((group)=><div key={group.title} className="rounded-2xl border border-slate-200 p-3"><h3 className={"rounded-xl border border-current/10 px-3 py-2.5 text-xs font-bold "+group.tone}>{group.title}</h3><div className="mt-2 divide-y divide-slate-100">{group.items.map((item)=><Link key={item.href+"-"+item.title} href={item.href} className="flex items-center justify-between gap-2 rounded-lg px-2 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"><span>{item.title}{"wiring" in item && item.wiring==="next"?<span className="ml-2 text-[10px] font-normal text-amber-800">Planned</span>:null}</span><span aria-hidden="true" className="shrink-0 text-emerald-700">→</span></Link>)}</div></div>)}</div>
    {!matches.length?<p className="mt-4 text-sm text-slate-600" role="status">No matching financial tools. Try a different search.</p>:null}
  </section>;
}

export default function AdminFinancialsPage() {
  const [overview, setOverview] =
    useState<FinancialOverviewResponse>(fallbackOverview);
  const [trustSafetyFinancials, setTrustSafetyFinancials] =
    useState<TrustSafetyFinancialsResponse>(fallbackTrustSafetyFinancials);
  const [growthReferralFinancials, setGrowthReferralFinancials] =
    useState<GrowthReferralFinancialsResponse>(fallbackGrowthReferralFinancials);
  const [range, setRange] = useState("ytd");
  const [refreshKey, setRefreshKey] = useState(0);
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState(60);
  const [segment, setSegment] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadMessage, setLoadMessage] = useState(
    "Loading live financial overview...",
  );

  const rangeDates = useMemo(() => getRangeDates(range), [range, refreshKey]);
  const visibleKpis = useMemo(
    () => getVisibleKpis(overview.kpis, segment),
    [overview.kpis, segment],
  );
  const segmentLabel = getSegmentLabel(segment);

  const showBreakEven = sectionVisible(segment, ["bookings", "customers", "banking"]);
  const showBookingsFunnel = sectionVisible(segment, [
    "bookings",
    "customers",
    "banking",
  ]);
  const showGuruPayouts = sectionVisible(segment, ["gurus", "payouts"]);
  const showPartnerCommissions = sectionVisible(segment, ["partners", "payouts"]);
  const showCashRunway = sectionVisible(segment, ["banking", "payouts"]);
  const showRevenueChart = sectionVisible(segment, ["bookings", "customers"]);
  const showExpenseChart = sectionVisible(segment, [
    "gurus",
    "partners",
    "payouts",
    "banking",
  ]);
  const showCashFlowChart = sectionVisible(segment, ["banking", "payouts"]);
  const showReportingCenter = sectionVisible(segment, ["banking", "payouts"]);
  const showStatements = sectionVisible(segment, ["banking"]);
  const showTrustSafetyFinancials = sectionVisible(segment, [
    "trust-safety",
    "gurus",
    "payouts",
    "banking",
  ]);
  const showGrowthReferralFinancials = sectionVisible(segment, [
    "growth",
    "partners",
    "payouts",
    "banking",
  ]);
  const showOperatingFinance = sectionVisible(segment, [
    "bookings",
    "customers",
    "gurus",
    "partners",
    "payouts",
    "banking",
    "growth",
    "trust-safety",
  ]);

  const showPaymentOperations = sectionVisible(segment, [
    "bookings",
    "customers",
    "payouts",
    "banking",
    "growth",
  ]);

  async function loadTrustSafetyFinancials() {
    return fetch("/api/admin/financials/trust-safety", {
        cache: "no-store",
      }).then(async (response) => {

      const json = (await response.json()) as TrustSafetyFinancialsResponse;

      if (!response.ok || !json.ok) {
        setTrustSafetyFinancials({
          ...fallbackTrustSafetyFinancials,
          message: json.message || "Unable to load Trust & Safety financials.",
        });
        return;
      }

      setTrustSafetyFinancials(json);
    }).catch((error) => {
      setTrustSafetyFinancials({
        ...fallbackTrustSafetyFinancials,
        message:
          error instanceof Error
            ? error.message
            : "Unable to load Trust & Safety financials.",
      });
    });
  }

  async function loadGrowthReferralFinancials() {
    return fetch("/api/admin/financials/growth-referrals", {
        cache: "no-store",
      }).then(async (response) => {

      const json = (await response.json()) as GrowthReferralFinancialsResponse;

      if (!response.ok || !json.ok) {
        setGrowthReferralFinancials({
          ...fallbackGrowthReferralFinancials,
          message:
            json.message ||
            "Unable to load Growth & Referrals financial summary.",
        });
        return;
      }

      setGrowthReferralFinancials(json);
    }).catch((error) => {
      setGrowthReferralFinancials({
        ...fallbackGrowthReferralFinancials,
        message:
          error instanceof Error
            ? error.message
            : "Unable to load Growth & Referrals financial summary.",
      });
    });
  }

  async function fetchLoadOverview(signal: AbortSignal) {
    const searchParams = new URLSearchParams({
        range,
        segment,
        startDate: rangeDates.startDate,
        endDate: rangeDates.endDate,
      });

    return fetch(
        `/api/admin/financials/overview?${searchParams.toString()}`,
        {
          cache: "no-store", signal,
        },
      ).then(async (response) => {

      const json = (await response.json()) as FinancialOverviewResponse;
      if (signal.aborted) return;

      if (!response.ok || !json.ok) {
        setOverview(fallbackOverview);
        setLoadMessage("Unable to load live overview. Showing an unavailable status until data is restored.");
        return;
      }

      setOverview(json);
      setLoadMessage(
        json.isLive
          ? "Live Supabase financial overview connected."
          : "Live overview API returned unavailable data. Showing zero-only placeholders — no fallback financial numbers.",
      );
    }).catch((error) => {
      if (signal.aborted) return;
      setOverview(fallbackOverview);
      setLoadMessage(
        error instanceof Error
          ? error.message
          : "Unable to load live financial overview.",
      );
    }).finally(() => {
      if (!signal.aborted) setLoading(false);
    });
  }


  const filterKey = range + ":" + segment + ":" + refreshKey;
  const [previousFilterKey, setPreviousFilterKey] = useState(filterKey);
  if (previousFilterKey !== filterKey) {
    setPreviousFilterKey(filterKey);
    setLoading(true);
    setLoadMessage("Loading live financial overview...");
  }

  useEffect(() => {
    if (!autoRefreshSeconds || loading) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setRefreshKey((value) => value + 1);
    }, autoRefreshSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [autoRefreshSeconds, loading]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchLoadOverview(controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, segment, refreshKey]);

  useEffect(() => {
    void loadTrustSafetyFinancials();
    void loadGrowthReferralFinancials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);


  const bank = getPlaidBankingSummary(overview);
  // Keep the last successful snapshot visible during a same-filter refresh, preserving chart selections.
  const ready = overview.isLive && !overview.fallbackUsed && overview.filters.range === range && overview.filters.segment === segment;
  const bankReady = ready && bank.connectedBusinessAccounts > 0 && ["admin_plaid_accounts","admin_plaid_items","admin_plaid_transactions"].every((table)=>overview.sourceHealth.some((source)=>source.table===table&&source.ok));
  const stale = !bank.balanceUpdatedAt || Date.parse(overview.generatedAt) - Date.parse(bank.balanceUpdatedAt) > 48*60*60*1000;
  const alerts = overview.managementAlerts.filter((alert)=>alert.severity==="critical" || alert.severity==="warning");
  const sourcesOk = overview.sourceHealth.filter((source)=>source.ok).length;
  const postedCredits=overview.cashFlowByCategory.filter((row)=>row.type==="inflow").reduce((total,row)=>total+row.value,0);
  const postedDebits=overview.cashFlowByCategory.filter((row)=>row.type==="outflow").reduce((total,row)=>total+Math.abs(row.value),0);
  const reviewCount=Math.max(bank.needsReviewTransactions,bank.uncategorizedTransactions);
  const periodLabel=rangeFilters.find((filter)=>filter.value===range)?.label||"Selected period";
  const kpiLinks: Record<string,string> = {
    "Gross Bookings":"/admin/bookings","Platform Revenue":"/admin/financials/profit-loss","Guru Payouts":"/admin/financials/payouts","Partner Commissions":"/admin/financials/commissions","Stripe Fees":"/admin/financials/payment-gateway","Refunds / Chargebacks":"/admin/payments","Net Margin":"/admin/financials/profit-loss","Cash Balance":"/admin/financials/plaid"
  };
  const kpiIcons: Record<string,LucideIcon> = {"Gross Bookings":BarChart3,"Platform Revenue":CircleDollarSign,"Guru Payouts":Wallet,"Partner Commissions":ArrowLeftRight,"Stripe Fees":FileText,"Refunds / Chargebacks":ArrowLeftRight,"Net Margin":BarChart3,"Cash Balance":Landmark};
  const kpiColors: Record<string,FinanceColor> = {"Gross Bookings":"blue","Platform Revenue":"emerald","Guru Payouts":"violet","Partner Commissions":"teal","Stripe Fees":"amber","Refunds / Chargebacks":"rose","Net Margin":"violet","Cash Balance":"blue"};
  const quickLinks: {label:string;desc:string;href:string;tone:FinanceColor;icon:LucideIcon}[] = [
    {label:"Profit & Loss",desc:"Income & expenses",href:"/admin/financials/profit-loss",tone:"emerald",icon:BarChart3},
    {label:"Balance Sheet",desc:"Assets & liabilities",href:"/admin/financials/balance-sheet",tone:"blue",icon:ClipboardCheck},
    {label:"Cash Flow",desc:"Cash activity",href:"/admin/financials/cash-flow",tone:"teal",icon:ArrowLeftRight},
    {label:"Banking",desc:"Review transactions",href:"/admin/financials/plaid",tone:"amber",icon:Landmark},
    {label:"Reconciliation",desc:"Match and verify",href:"/admin/financials/reconciliation",tone:"violet",icon:ListChecks},
    {label:"Tax Center",desc:"Year-end preparation",href:"/admin/financials/tax-reports",tone:"rose",icon:FileText},
  ];
  return (
    <main className="min-h-screen min-w-0 bg-[#F4F7FB] px-1.5 pt-3 pb-24 text-slate-950 sm:px-6 sm:py-5 lg:px-8">
      <div className="mx-auto min-w-0 max-w-[1640px] space-y-4 sm:space-y-5">
        <section className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm">
          <div className="h-1.5 bg-gradient-to-r from-blue-600 via-violet-500 to-teal-500"/>
          <header className="bg-gradient-to-br from-[#EDF7FF] via-[#F6F3FF] to-[#EAFBF5] p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-[.14em] text-blue-700 sm:text-xs">SitGuru · Finance & Accounting</p><h1 className="mt-2 text-3xl font-black leading-tight tracking-tight text-[#0F2744] sm:text-4xl">Financial Command Center</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">Cash · performance · payments · visual intelligence</p></div>
              <div className="flex flex-wrap items-center gap-2"><a href="#finance-tools" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 text-xs font-bold !text-blue-800 hover:bg-blue-50"><Search size={16} aria-hidden="true"/> Find a report</a><button type="button" onClick={()=>setRefreshKey((value)=>value+1)} disabled={loading} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-bold !text-white hover:bg-blue-700 disabled:opacity-60"><RefreshCw size={16} aria-hidden="true" className={loading?"animate-spin":""}/>{loading?"Refreshing…":"Refresh data"}</button></div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 text-xs font-semibold text-slate-700">Auto refresh<select value={autoRefreshSeconds} onChange={e=>setAutoRefreshSeconds(Number(e.target.value))} className="min-h-10 rounded-xl border border-blue-200 bg-white px-2 text-xs text-slate-900"><option value={0}>Manual</option><option value={30}>30 sec</option><option value={60}>1 min</option><option value={300}>5 min</option></select></label><a href="#financial-visuals" className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-violet-100 px-3 text-xs font-bold !text-violet-800"><BarChart3 size={16}/> Explore charts</a><span className="text-[11px] text-slate-600">Refreshes stored records while visible.</span></div>
            <div id="finance-period" className="mt-4 scroll-mt-4 rounded-2xl border border-blue-200 bg-white p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wide text-slate-700">Reporting period</p><span className="text-xs font-bold text-blue-800" aria-live="polite">{periodLabel}</span></div>
              <div role="group" aria-label="Reporting period" className="flex flex-wrap gap-2">{rangeFilters.map((filter)=><button key={filter.value} type="button" aria-pressed={range===filter.value} onClick={()=>setRange(filter.value)} className={"min-h-11 rounded-xl border px-3 py-2 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 "+(range===filter.value?"border-blue-700 bg-blue-600 !text-white shadow-sm":filter.value==="all"?"border-violet-300 bg-violet-100 !text-violet-900 hover:bg-violet-200":"border-slate-200 bg-white !text-slate-700 hover:bg-blue-50")}>{filter.label}</button>)}</div>
              {range==="all"&&<p className="mt-2 text-[11px] leading-4 text-slate-600">All available recorded dates. Stored balances remain current snapshots; trend charts may show recent months only.</p>}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
              <FinanceSummaryTile href="/admin/financials/plaid" tone="blue" icon={Landmark} label="Recorded bank balance" value={bankReady&&bank.currentBalanceAvailable?formatCurrency(bank.currentCashBalance):"—"} detail={bankReady&&bank.currentBalanceAvailable?(stale?"Stored balance · verify":"Latest stored balance"):"Balance unavailable"}/>
              <FinanceSummaryTile href="/admin/financials/plaid" tone="teal" icon={Wallet} label="Available bank cash" value={bankReady&&bank.availableBalanceAvailable?formatCurrency(bank.availableCashBalance):"—"} detail="Not an additional asset"/>
              <FinanceSummaryTile href="/admin/financials/plaid" tone="amber" icon={ListChecks} label="Transactions needing review" value={bankReady&&bank.connectedBusinessAccounts?Math.max(bank.needsReviewTransactions,bank.uncategorizedTransactions).toLocaleString():"—"} detail={periodLabel+" · active connection"}/>
              <FinanceSummaryTile href="/admin/financials/reconciliation" tone="violet" icon={ClipboardCheck} label="Financial review items" value={ready?alerts.length:"—"} detail="Review before accountant handoff"/>
            </div>
          </header>
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600" role="status"><span className="font-semibold">{loading?"Loading financial data":ready?`${sourcesOk}/${overview.sourceHealth.length} source checks passed · provisional reports`:"Financial data unavailable"}</span><span>{ready?`Overview refreshed ${formatDateTime(overview.generatedAt)}`:loadMessage}</span></div>
            {ready&&(!bank.currentBalanceAvailable||stale||bank.incompleteReconnect)?<div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950"><div><p className="font-bold">{!bank.currentBalanceAvailable?"Business bank balance unavailable":bank.incompleteReconnect?"New connection incomplete — last usable feed retained":"Stored bank balance needs verification"}</p><p className="mt-1 text-xs leading-5">Balance record: {bank.balanceUpdatedAt?formatDateTime(bank.balanceUpdatedAt):"Unknown"}. Transaction sync: {bank.lastSyncedAt?formatDateTime(bank.lastSyncedAt):"Unknown"}. A transaction sync does not establish a fresh balance.</p></div><Link href="/admin/financials/plaid" className="shrink-0 font-bold underline">Open banking</Link></div>:null}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{quickLinks.map((link)=>{const color=financeColors[link.tone];const Icon=link.icon;return <Link key={link.href} href={link.href} className={"group min-w-0 rounded-xl border p-3 shadow-sm transition hover:shadow-md focus-visible:outline focus-visible:outline-blue-600 "+color.tile}><span className={"inline-flex rounded-lg p-2 "+color.icon}><Icon size={16} aria-hidden="true"/></span><p className={"mt-2 flex items-center justify-between gap-1 text-xs font-bold sm:text-sm "+color.label}>{link.label}<ArrowUpRight size={14} aria-hidden="true" className="shrink-0 opacity-70"/></p><p className="mt-1 text-xs leading-5 text-slate-700">{link.desc}</p></Link>})}</div>
            {bankReady&&bank.connectedBusinessAccounts>0?<div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {bank.currentBalanceAvailable&&bank.availableBalanceAvailable?<FinanceMiniChart title="Cash availability" detail="Stored balances · magnitude comparison, not additive." href="/admin/financials/plaid" items={[{label:"Recorded",value:bank.currentCashBalance,color:"#2563eb",display:formatCurrency(bank.currentCashBalance)},{label:"Available",value:bank.availableCashBalance,color:"#0d9488",display:formatCurrency(bank.availableCashBalance)}]}/>:null}
              <TransactionReviewChart review={reviewCount} total={bank.postedTransactions+bank.pendingTransactions} period={periodLabel}/>
              <FinanceMiniChart title="Posted cash movement" detail={periodLabel+" · includes transfers."} href="/admin/financials/cash-flow" items={[{label:"Credits",value:postedCredits,color:"#0d9488",display:formatCurrency(postedCredits)},{label:"Debits",value:postedDebits,color:"#e11d48",display:formatCurrency(-postedDebits)}]}/>
            </div>:null}
          </div>
        </section>

        {ready && alerts.length ? <div id="finance-attention"><ManagementAlerts alerts={alerts}/></div>:null}

        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-violet-700">Operating snapshot</p><h2 className="mt-1 text-2xl font-black">Financial performance</h2><p className="mt-1 text-sm text-slate-600">{overview.filters.startDate||overview.filters.endDate?`${overview.filters.startDate||"Beginning"} – ${overview.filters.endDate||"Present"}`:"All available dates"} · {segmentLabel} · USD</p></div></div>
          <p className="mt-3 text-xs font-semibold text-blue-800">Reporting period: {periodLabel} <a href="#finance-period" className="ml-2 underline">Change period</a></p>
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Financial area">{segmentFilters.map((filter)=><button key={filter.value} type="button" aria-pressed={segment===filter.value} onClick={()=>setSegment(filter.value)} className={"rounded-full px-3 py-1.5 text-xs font-semibold "+(segment===filter.value?"bg-violet-700 !text-white":"bg-violet-50 text-violet-900 hover:bg-violet-100")}>{filter.label}</button>)}</div>
          <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">Provisional totals · source records may overlap. Reconcile before accounting use.</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">{visibleKpis.map((kpi)=><FinanceSummaryTile key={kpi.label} href={kpiLinks[kpi.label]||"/admin/financials/reports"} tone={kpi.tone==="red"?"rose":kpiColors[kpi.label]||"blue"} icon={kpiIcons[kpi.label]||CircleDollarSign} label={kpi.label==="Net Margin"?"Provisional net margin":kpi.label} value={ready?(kpi.label==="Cash Balance"?(bankReady&&bank.currentBalanceAvailable?formatCurrency(bank.currentCashBalance):"Unavailable"):kpi.label==="Net Margin"?kpi.value:formatCurrency(kpi.rawValue)):"—"} detail={kpi.label==="Cash Balance"?"Stored snapshot, not period activity":kpi.helper}/>)}</div>
          {ready?<div className="mt-4 grid gap-3 xl:grid-cols-2">{showRevenueChart?<RevenueTrendChart data={overview.revenueTrend}/>:null}{showExpenseChart?<ExpenseTrendChart data={overview.expenseTrend}/>:null}{showCashFlowChart&&bankReady&&bank.connectedBusinessAccounts?<div className="xl:col-span-2"><CashFlowByCategoryChart data={overview.cashFlowByCategory}/></div>:null}</div>:<p className="mt-4 text-sm text-slate-600">Charts are unavailable until the financial feed loads.</p>}
        </section>

        {ready&&overview.visuals?<FinancialVisualGallery data={overview.visuals} period={periodLabel} bankReady={bankReady} sourceHealth={overview.sourceHealth} segment={segment} credits={postedCredits} debits={postedDebits} trust={trustSafetyFinancials.isLive?{revenue:trustSafetyFinancials.totals.revenueCents/100,outstanding:trustSafetyFinancials.totals.outstandingCents/100}:null} growth={growthReferralFinancials.isLive?{marketing:growthReferralFinancials.totals.marketingExpense,rewards:growthReferralFinancials.totals.issuedReferralRewards,liability:growthReferralFinancials.totals.pendingRewardLiability,attributed:growthReferralFinancials.totals.totalAttributedRevenue}:null}/>:<div id="financial-visuals" className="rounded-2xl border border-blue-100 bg-white p-4 text-sm text-slate-600">{loading?"Refreshing financial visualizations…":"Visual analytics unavailable."}</div>}

        <FinanceDirectory/>

        {ready && (showGuruPayouts||showPartnerCommissions||showBookingsFunnel||showBreakEven||showCashRunway)?<FinanceDetails tone="violet" title="Marketplace activity & planning" description="Payout status, booking activity and links to forecasts">
          <div className="grid gap-4 lg:grid-cols-2">
            {showGuruPayouts?<div className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="font-bold">Guru payout status</h3><div className="mt-3 flex flex-wrap items-center gap-4"><DonutMetric value={overview.guruPayoutStatus.total.toLocaleString()} label="recorded" percent={overview.guruPayoutStatus.total>0?overview.guruPayoutStatus.paid/overview.guruPayoutStatus.total*100:0}/><div className="space-y-2 text-sm text-slate-600"><p>Paid: {overview.guruPayoutStatus.paid.toLocaleString()}</p><p>Processing: {overview.guruPayoutStatus.processing.toLocaleString()}</p><p>Pending: {overview.guruPayoutStatus.pending.toLocaleString()}</p><Link href="/admin/financials/payouts" className="font-bold text-emerald-700">Review payouts →</Link></div></div></div>:null}
            {showPartnerCommissions?<div className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="font-bold">Partner commission status</h3><div className="mt-3 flex flex-wrap items-center gap-4"><DonutMetric value={overview.partnerCommissionStatus.total.toLocaleString()} label="recorded" percent={overview.partnerCommissionStatus.total>0?overview.partnerCommissionStatus.paid/overview.partnerCommissionStatus.total*100:0}/><div className="space-y-2 text-sm text-slate-600"><p>Paid: {overview.partnerCommissionStatus.paid.toLocaleString()}</p><p>Processing: {overview.partnerCommissionStatus.processing.toLocaleString()}</p><p>Pending: {overview.partnerCommissionStatus.pending.toLocaleString()}</p><Link href="/admin/financials/commissions" className="font-bold text-emerald-700">Review commissions →</Link></div></div></div>:null}
            {showBookingsFunnel?<div className="rounded-2xl border border-slate-200 p-4"><h3 className="font-bold">Recorded booking activity</h3><p className="mt-1 text-xs text-slate-600">Marketplace activity is not the same as collected bank cash.</p><div className="mt-3 space-y-2">{overview.bookingsToCashFunnel.filter((row)=>["Gross Bookings","Payouts & Fees"].includes(row.label)).map((row)=><div key={row.label} className="flex justify-between gap-4 rounded-xl bg-slate-50 p-3 text-sm"><span>{row.label}</span><strong>{formatCurrency(row.rawValue)}</strong></div>)}</div></div>:null}
            {showBreakEven||showCashRunway?<div className="rounded-2xl border border-slate-200 p-4"><h3 className="font-bold">Break-even & cash runway</h3><p className="mt-2 text-sm leading-6 text-slate-600">Use saved forecast assumptions and reconciled cash balances to calculate monthly burn, break-even and runway. The overview does not substitute a fixed target or label selected-period spending as monthly burn.</p><div className="mt-4 flex flex-wrap gap-4"><Link href="/admin/financials/pro-forma" className="text-sm font-bold text-emerald-700">Open Pro Forma →</Link><Link href="/admin/financials/cash-flow" className="text-sm font-bold text-emerald-700">Cash Flow →</Link></div></div>:null}
          </div>
        </FinanceDetails>:null}

        {ready&&sectionVisible(segment,["banking","payouts","trust-safety"])?<FinanceDetails tone="blue" title="Business banking detail" description="Checking, savings, balances, sync and transaction review"><PlaidBankingSummaryPanel overview={overview}/></FinanceDetails>:null}
        {showTrustSafetyFinancials?<FinanceDetails tone="teal" title="Trust & Safety financials" description={trustSafetyFinancials.isLive?"Screening plan revenue, recoveries and approvals · independent feed":"Source unavailable — no verified totals"}>{trustSafetyFinancials.isLive?<TrustSafetyFinancialsPanel financials={trustSafetyFinancials}/>:<p className="p-3 text-sm text-slate-600">{trustSafetyFinancials.message||"Screening financials could not be loaded."} <Link href="/admin/background-checks" className="font-bold text-emerald-700">Open screening management →</Link></p>}</FinanceDetails>:null}
        {showGrowthReferralFinancials?<FinanceDetails tone="rose" title="Growth, referrals & marketing" description={growthReferralFinancials.isLive?"Campaign costs, liabilities, and attribution · independent feed":"Source unavailable — no verified totals"}>{growthReferralFinancials.isLive?<GrowthReferralFinancialsPanel financials={growthReferralFinancials}/>:<p className="p-3 text-sm text-slate-600">{growthReferralFinancials.message||"Growth financials could not be loaded."} <Link href="/admin/referrals" className="font-bold text-emerald-700">Open growth reports →</Link></p>}</FinanceDetails>:null}
        {showPaymentOperations?<FinanceDetails tone="emerald" title="Checkout and payment operations" description="Wallets, credits, tips and payment exceptions"><PaymentOperationsPanel/></FinanceDetails>:null}
        {showReportingCenter?<FinanceDetails tone="violet" title="Reports, taxes and export history" description="CPA packages, tax review and recent downloads"><RecentExportActivity/><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{reportingPeriods.map((period)=><Link key={period.href} href={period.href} className="rounded-xl border border-slate-200 p-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50">{period.title} →<p className="mt-1 text-xs font-normal text-slate-600">{period.description}</p></Link>)}</div></FinanceDetails>:null}
        {showStatements?<FinanceDetails tone="blue" title="Financial statement details" description="Core statements and supporting records"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{[...coreStatements,...supportingRecords].map((card)=><ReportCardTile key={card.title} card={card}/>)}</div></FinanceDetails>:null}
        {showOperatingFinance?<FinanceDetails tone="amber" title="Monthly close checklist" description="A review workflow — not a completed or certified close"><div className="grid gap-2 sm:grid-cols-2">{cpaChecklist.map((item,index)=><div key={item} className="flex gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700"><span className="font-bold text-emerald-700">{index+1}.</span>{item}</div>)}</div><Link href="/admin/financials/cpa-handoff" className="inline-flex rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white">Open CPA handoff →</Link></FinanceDetails>:null}
        <FinanceDetails tone="slate" title="Financial source diagnostics" description="Source connectivity, row counts and troubleshooting. Connectivity does not certify completeness."><SourceHealthPanel sources={overview.sourceHealth} isLive={overview.isLive} fallbackUsed={overview.fallbackUsed}/></FinanceDetails>
      </div>
    </main>
  );
}
