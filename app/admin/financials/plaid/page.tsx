import Link from "next/link";
import PlaidTransactionCategoryControls from "@/components/admin/PlaidTransactionCategoryControls";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getPlaidEnvironment } from "@/lib/plaid";
import {
  selectBusinessConnection,
  selectReportingConnection,
} from "@/lib/admin/financials/business-connection";
import {
  BUSINESS_TRANSACTION_LOAD_LIMIT,
  loadActiveBusinessTransactions,
  loadItemIdsWithTransactions,
} from "@/lib/admin/financials/active-business-banking";
import { getFinanceAdminIdentity as getSharedFinanceAdminIdentity } from "@/lib/admin/financials/access";

type TransactionFilter =
  | "all"
  | "needs_review"
  | "auto_categorized"
  | "manual"
  | "pending"
  | "posted"
  | "transfers"
  | "income"
  | "expenses";

type PlaidAccount = {
  id: string;
  account_id: string;
  item_id: string;
  name?: string | null;
  official_name?: string | null;
  mask?: string | null;
  is_business_account?: boolean | null;
  type?: string | null;
  subtype?: string | null;
  current_balance?: number | null;
  available_balance?: number | null;
  iso_currency_code?: string | null;
  plaid_environment?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type PlaidItem = {
  item_id: string;
  institution_name?: string | null;
  plaid_environment?: string | null;
  transactions_last_synced_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type PlaidTransaction = {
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
  created_at?: string | null;
  sitguru_category?: string | null;
  sitguru_category_type?: string | null;
  sitguru_report_section?: string | null;
  sitguru_notes?: string | null;
  review_status?: string | null;
  is_excluded_from_reports?: boolean | null;
  manually_categorized?: boolean | null;
};

type AdminPlaidFinancialsPageProps = {
  searchParams?: Promise<{
    error?: string;
    status?: string;
    filter?: string;
    page?: string;
    q?: string;
  }>;
};

type BankingData = {
  accounts: PlaidAccount[];
  items: PlaidItem[];
  reconnectAccounts: PlaidAccount[];
  incompleteReconnect: boolean;
  retainedPriorFeed: boolean;
  accountDirectory: PlaidAccount[];
  loadError: boolean;
  truncated: boolean;
  filteredTotal: number;
  page: number;
  transactions: PlaidTransaction[];
  totalTransactions: number;
  postedTransactions: number;
  pendingTransactions: number;
  needsReviewTransactions: number;
  autoCategorizedTransactions: number;
  manualCategorizedTransactions: number;
  transferTransactions: number;
  incomeTransactions: number;
  expenseTransactions: number;
  lastSyncedAt: string | null;
  plaidEnvironment: string;
};

const transactionFilters: Array<{
  label: string;
  value: TransactionFilter;
  description: string;
}> = [
  {
    label: "All",
    value: "all",
    description: "All business banking transactions.",
  },
  {
    label: "Needs Review",
    value: "needs_review",
    description: "Uncategorized or review-needed transactions.",
  },
  {
    label: "Auto Categorized",
    value: "auto_categorized",
    description: "Transactions categorized by SitGuru rules.",
  },
  {
    label: "Manual",
    value: "manual",
    description: "Transactions manually reviewed by admin.",
  },
  {
    label: "Pending",
    value: "pending",
    description: "Pending NFCU/Plaid transactions.",
  },
  {
    label: "Posted",
    value: "posted",
    description: "Posted NFCU/Plaid transactions.",
  },
  {
    label: "Transfers",
    value: "transfers",
    description: "Internal checking/savings transfers.",
  },
  {
    label: "Income",
    value: "income",
    description: "Bank transactions categorized as income.",
  },
  {
    label: "Expenses",
    value: "expenses",
    description: "Bank transactions categorized as expenses.",
  },
];

function getMessageText(value?: string) {
  if (!value) return "";

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function normalizeFilter(value?: string): TransactionFilter {
  const allowed = transactionFilters.map((filter) => filter.value);

  if (value && allowed.includes(value as TransactionFilter)) {
    return value as TransactionFilter;
  }

  return "all";
}

function bankingHref(
  filter: TransactionFilter,
  page = 1,
  search = "",
) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("filter", filter);
  if (search) params.set("q", search);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/financials/plaid?${query}` : "/admin/financials/plaid";
}

function exportHref(filter: TransactionFilter, search = "") {
  const params = new URLSearchParams();
  params.set("filter", filter);
  if (search) params.set("q", search);
  return `/api/admin/financials/plaid/export?${params.toString()}`;
}

function accountLabel(account: PlaidAccount | undefined) {
  if (!account) return "Unassigned account";
  const name = account.name || account.official_name || "Business account";
  return account.mask ? `${name} •••• ${account.mask}` : name;
}

function transactionMatchesSearch(
  transaction: PlaidTransaction,
  search: string,
  accountsById: Map<string, PlaidAccount>,
) {
  if (!search) return true;
  const account = accountsById.get(transaction.account_id);
  const haystack = [
    transaction.name,
    transaction.merchant_name,
    transaction.sitguru_category,
    transaction.sitguru_notes,
    transaction.payment_channel,
    account?.name,
    account?.official_name,
    account?.mask,
    account?.subtype,
  ]
    .map((value) => String(value || "").toLowerCase())
    .join(" ");
  return haystack.includes(search);
}

function getFilterLabel(filterValue: TransactionFilter) {
  return (
    transactionFilters.find((filter) => filter.value === filterValue)?.label ||
    "All"
  );
}

function money(value?: number | null, currency = "USD") {
  if (value == null || !Number.isFinite(Number(value))) return "Unavailable";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function titleCase(value?: string | null) {
  if (!value) return "Unknown";

  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function formatDate(value?: string | null) {
  if (!value) return "—";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null) {
  if (!value) return "Not synced yet";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not synced yet";

  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York", timeZoneName: "short",
  });
}

function transactionMatchesFilter(
  transaction: PlaidTransaction,
  filter: TransactionFilter,
) {
  const categoryType = String(
    transaction.sitguru_category_type || "",
  ).toLowerCase();
  const reviewStatus = String(transaction.review_status || "").toLowerCase();

  if (filter === "all") return true;
  if (filter === "needs_review") {
    return (
      reviewStatus === "needs_review" ||
      !transaction.sitguru_category ||
      transaction.sitguru_category === "Uncategorized"
    );
  }
  if (filter === "auto_categorized") return reviewStatus === "auto_categorized";
  if (filter === "manual") return Boolean(transaction.manually_categorized);
  if (filter === "pending") return Boolean(transaction.pending);
  if (filter === "posted") return !transaction.pending;
  if (filter === "transfers") return categoryType === "transfer";
  if (filter === "income") return categoryType === "income";
  if (filter === "expenses") return categoryType === "expense";

  return true;
}

function getTransactionTone(transaction: PlaidTransaction) {
  const categoryType = String(
    transaction.sitguru_category_type || "",
  ).toLowerCase();

  if (categoryType === "income") {
    return "text-emerald-700";
  }

  if (categoryType === "transfer") {
    return "text-blue-700";
  }

  if (categoryType === "expense") {
    return "text-slate-950";
  }

  return "text-slate-950";
}

function getAmountDisplay(transaction: PlaidTransaction) {
  const amount = Number(transaction.amount || 0);
  const categoryType = String(
    transaction.sitguru_category_type || "",
  ).toLowerCase();

  /*
    Plaid uses positive amounts for money leaving an account and negative amounts
    for money entering an account. For admin readability, income is displayed as
    positive cash-in and expenses stay positive cash-out.
  */
  if (categoryType === "income" && amount < 0) {
    return `+${money(Math.abs(amount), transaction.iso_currency_code || "USD")}`;
  }

  if (categoryType === "transfer") {
    return money(Math.abs(amount), transaction.iso_currency_code || "USD");
  }

  return money(amount, transaction.iso_currency_code || "USD");
}

function categoryBadgeClasses(transaction: PlaidTransaction) {
  const reviewStatus = String(transaction.review_status || "").toLowerCase();

  if (transaction.manually_categorized) {
    return "border-blue-200 bg-blue-50 text-blue-800";
  }

  if (reviewStatus === "auto_categorized") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }

  if (reviewStatus === "needs_review") {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }

  return "border-slate-200 bg-slate-50 text-slate-700";
}

type FinanceAdminIdentity = {
  id: string;
  email: string;
  role: string;
  canAccessFinancials: boolean;
};

async function getFinanceAdminIdentity(): Promise<FinanceAdminIdentity | null> {
  const identity = await getSharedFinanceAdminIdentity();

  if (!identity) return null;

  return {
    id: identity.id,
    email: identity.email,
    role: identity.role,
    canAccessFinancials: true,
  };
}

async function getBankingData(
  selectedFilter: TransactionFilter,
  requestedPage: number,
  search: string,
): Promise<BankingData> {
  const actor = await getFinanceAdminIdentity();

  if (!actor) {
    return {
      accounts: [],
      items: [],
      reconnectAccounts: [], incompleteReconnect: false, retainedPriorFeed: false, accountDirectory: [], loadError: false, truncated: false, filteredTotal: 0, page: 1,
      transactions: [],
      totalTransactions: 0,
      postedTransactions: 0,
      pendingTransactions: 0,
      needsReviewTransactions: 0,
      autoCategorizedTransactions: 0,
      manualCategorizedTransactions: 0,
      transferTransactions: 0,
      incomeTransactions: 0,
      expenseTransactions: 0,
      lastSyncedAt: null,
      plaidEnvironment: process.env.PLAID_ENV || "unknown",
    };
  }

  const currentEnvironment = getPlaidEnvironment();

  const { data: accountRows, error: accountError } = await supabaseAdmin
    .from("admin_plaid_accounts")
    .select(
      "id, account_id, item_id, name, official_name, mask, type, subtype, current_balance, available_balance, iso_currency_code, plaid_environment, is_business_account, created_at, updated_at",
    )
    .eq("plaid_environment", currentEnvironment)
    .order("created_at", { ascending: false });

  if (accountError) {
    console.error("Plaid accounts load error:", accountError);
  }

  const {data:itemRows,error:itemError}=await supabaseAdmin.from("admin_plaid_items")
    .select("item_id, institution_name, plaid_environment, transactions_last_synced_at, created_at, updated_at")
    .eq("plaid_environment",currentEnvironment).order("created_at",{ascending:false});
  const savedAccounts=(accountRows||[]) as PlaidAccount[];
  const connection=selectBusinessConnection((itemRows||[]) as PlaidItem[],savedAccounts,currentEnvironment);
  const accounts=connection.activeAccounts;
  const items=connection.activeItem?[connection.activeItem]:[];
  const incompleteReconnect=connection.incompleteReconnect;
  const reconnectAccounts=incompleteReconnect?savedAccounts.filter(account=>account.item_id===connection.newestItem?.item_id && ["checking","savings"].includes(String(account.subtype||"").toLowerCase())):[];
  const reporting=selectReportingConnection(
    connection,
    (itemRows||[]) as PlaidItem[],
    savedAccounts,
    currentEnvironment,
    await loadItemIdsWithTransactions(((itemRows||[]) as PlaidItem[]).map((item)=>item.item_id)),
  );
  const retainedPriorFeed=reporting.retainedPriorFeed;
  let loadError=Boolean(accountError||itemError);
  let truncated=false;

  let allTransactions: PlaidTransaction[] = [];

  if (reporting.accounts.length && reporting.item?.item_id) {
    const loaded = await loadActiveBusinessTransactions(
      {
        accountIds: new Set(reporting.accounts.map((account) => account.account_id)),
        activeItem: reporting.item,
      },
      "id, transaction_id, item_id, account_id, name, merchant_name, amount, iso_currency_code, date, pending, payment_channel, created_at, sitguru_category, sitguru_category_type, sitguru_report_section, sitguru_notes, review_status, is_excluded_from_reports, manually_categorized",
    );

    truncated = loaded.truncated;
    if (loaded.error) {
      loadError = true;
      console.error("Plaid transactions load error:", loaded.error);
    }

    allTransactions = loaded.rows as PlaidTransaction[];
  }

  const totalTransactions = allTransactions.length;
  const postedTransactions = allTransactions.filter(
    (transaction) => !transaction.pending,
  ).length;
  const pendingTransactions = allTransactions.filter(
    (transaction) => transaction.pending,
  ).length;
  const needsReviewTransactions = allTransactions.filter((transaction) =>
    transactionMatchesFilter(transaction, "needs_review"),
  ).length;
  const autoCategorizedTransactions = allTransactions.filter((transaction) =>
    transactionMatchesFilter(transaction, "auto_categorized"),
  ).length;
  const manualCategorizedTransactions = allTransactions.filter((transaction) =>
    transactionMatchesFilter(transaction, "manual"),
  ).length;
  const transferTransactions = allTransactions.filter((transaction) =>
    transactionMatchesFilter(transaction, "transfers"),
  ).length;
  const incomeTransactions = allTransactions.filter((transaction) =>
    transactionMatchesFilter(transaction, "income"),
  ).length;
  const expenseTransactions = allTransactions.filter((transaction) =>
    transactionMatchesFilter(transaction, "expenses"),
  ).length;

  const accountsById = new Map(savedAccounts.map((account) => [account.account_id, account]));
  const filtered=allTransactions.filter((transaction)=>
    transactionMatchesFilter(transaction,selectedFilter) &&
    transactionMatchesSearch(transaction, search, accountsById),
  );
  const page=Math.max(1,Math.min(requestedPage,Math.ceil(filtered.length/50)||1));
  const transactions=filtered.slice((page-1)*50,page*50);

  const lastSyncedAt =
    items
      .map((item) => item.transactions_last_synced_at)
      .filter(Boolean)
      .sort()
      .reverse()[0] || null;

  const plaidEnvironment =
    items.find((item) => item.plaid_environment)?.plaid_environment ||
    accounts.find((account) => account.plaid_environment)?.plaid_environment ||
    currentEnvironment ||
    "unknown";

  return {
    accounts,
    items,
    reconnectAccounts,incompleteReconnect,retainedPriorFeed,accountDirectory:savedAccounts,loadError,truncated,filteredTotal:filtered.length,page,
    transactions,
    totalTransactions,
    postedTransactions,
    pendingTransactions,
    needsReviewTransactions,
    autoCategorizedTransactions,
    manualCategorizedTransactions,
    transferTransactions,
    incomeTransactions,
    expenseTransactions,
    lastSyncedAt,
    plaidEnvironment,
  };
}

export default async function AdminPlaidFinancialsPage({
  searchParams,
}: AdminPlaidFinancialsPageProps) {
  const params = await searchParams;
  const errorMessage = getMessageText(params?.error);
  const statusMessage = getMessageText(params?.status);
  const selectedFilter = normalizeFilter(params?.filter);
  const searchQuery = getMessageText(params?.q);
  const search = searchQuery.toLowerCase();

  const {
    accounts,
    items,
    reconnectAccounts,incompleteReconnect,retainedPriorFeed,accountDirectory,loadError,truncated,filteredTotal,page,
    transactions,
    totalTransactions,
    postedTransactions,
    pendingTransactions,
    needsReviewTransactions,
    autoCategorizedTransactions,
    manualCategorizedTransactions,
    transferTransactions,
    incomeTransactions,
    expenseTransactions,
    lastSyncedAt,
    plaidEnvironment,
  } = await getBankingData(
    selectedFilter,
    Math.max(1, parseInt(params?.page || "1", 10) || 1),
    search,
  );

  const accountsById = new Map(accountDirectory.map((account) => [account.account_id, account]));

  const totalCurrentBalance = accounts.reduce(
    (total, account) => total + Number(account.current_balance || 0),
    0,
  );

  const totalAvailableBalance = accounts.reduce(
    (total, account) => total + Number(account.available_balance || 0),
    0,
  );

  const hasProductionConnection = plaidEnvironment === "production" && accounts.length > 0 && !loadError;
  const balanceAsOf = accounts
    .map((account) => account.updated_at || "")
    .filter(Boolean)
    .sort()
    .reverse()[0];
  const hasCurrentBalance=!loadError&&accounts.length>0&&accounts.every(account=>account.current_balance!=null&&Number.isFinite(Number(account.current_balance)));
  const hasAvailableBalance=!loadError&&accounts.length>0&&accounts.every(account=>account.available_balance!=null&&Number.isFinite(Number(account.available_balance)));

  const metricCards = [
    {
      label: "Connected Accounts",
      value: loadError?"Unavailable":accounts.length.toLocaleString(),
      helper: "Verified accounts · active connection only",
    },
    {
      label: truncated?"Loaded Transactions":"Total Transactions",
      value: loadError?"Unavailable":totalTransactions.toLocaleString(),
      helper: `${postedTransactions} posted · ${pendingTransactions} pending`,
    },
    {
      label: "Needs Review",
      value: loadError?"Unavailable":needsReviewTransactions.toLocaleString(),
      helper: "Uncategorized or review queue",
    },
    {
      label: "Auto Categorized",
      value: loadError?"Unavailable":autoCategorizedTransactions.toLocaleString(),
      helper: `${manualCategorizedTransactions} manually categorized`,
    },
    {
      label: "Current Balance",
      value: hasCurrentBalance?money(totalCurrentBalance):"Unavailable",
      helper: "Stored balance · "+formatDateTime(balanceAsOf),
    },
    {
      label: "Available Balance",
      value: hasAvailableBalance?money(totalAvailableBalance):"Unavailable",
      helper: "Stored available balance · not additive",
    },
  ];

  const filterCounts: Record<TransactionFilter, number> = {
    all: totalTransactions,
    needs_review: needsReviewTransactions,
    auto_categorized: autoCategorizedTransactions,
    manual: manualCategorizedTransactions,
    pending: pendingTransactions,
    posted: postedTransactions,
    transfers: transferTransactions,
    income: incomeTransactions,
    expenses: expenseTransactions,
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1680px]">
        <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <Link
              href="/admin/financials"
              className="text-sm font-black text-emerald-700 hover:text-emerald-800"
            >
              ← Back to Financials
            </Link>

            <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 xl:text-5xl">
              Plaid Bank Connections
            </h1>

            <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-slate-600">
              Connect, sync, categorize, and review NFCU Business Checking and
              Business Savings activity. Category choices feed SitGuru financial
              reports.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/api/plaid/start" prefetch={false}
              className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-emerald-200 bg-white px-5 py-3 text-sm font-black text-emerald-800 shadow-sm transition hover:bg-emerald-50"
            >
              Connect / Reconnect Bank
            </Link>

            <Link
              href="/api/plaid/sync-transactions" prefetch={false}
              className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-black text-white shadow-lg shadow-emerald-900/15 transition hover:bg-emerald-800"
            >
              Sync Transactions
            </Link>

            <Link
              href="/api/plaid/update-mode" prefetch={false}
              className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-emerald-200 bg-white px-5 py-3 text-sm font-black text-emerald-800 shadow-sm transition hover:bg-emerald-50"
            >
              Authorize Transactions
            </Link>
          </div>
        </div>

        {loadError?<div role="alert" className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-900">Some banking records could not be loaded. Displayed totals may be incomplete.</div>:null}
        {retainedPriorFeed?<section className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-black text-emerald-950">New connection matches the verified business accounts</p>
          <p className="mt-1 text-xs leading-5 text-emerald-900">Navy Federal returned the same masked checking and savings accounts. Balances below are from the new connection. Transactions stay on the last synced feed until you run Sync Transactions.</p>
        </section>:null}
        {incompleteReconnect?<section className="mb-4 rounded-2xl border border-orange-200 bg-orange-50 p-4">
          <p className="text-sm font-black text-orange-950">New bank connection requires verification</p>
          <p className="mt-1 text-xs leading-5 text-orange-900">Plaid returned a newer connection without a verified USD business checking or savings account. The dashboard and normal sync continue using the last verified connection. Compare these masked account endings with your business bank statement; never approve personal accounts.</p>
          {reconnectAccounts.length>0?<div className="mt-3 grid gap-2 sm:grid-cols-2">{reconnectAccounts.map(account=><div key={account.account_id} className="rounded-xl border border-orange-200 bg-white p-3 text-xs"><strong>{titleCase(account.subtype)} · {account.mask?"•••• "+account.mask:"Ending unavailable"}</strong><p className="mt-1 text-slate-600">New connection · not included in reports</p></div>)}</div>:null}
          <p className="mt-2 text-xs text-orange-900">Verify account identity before switching connections. Earlier transactions and manual categories are preserved.</p>
        </section>:null}
        <section className="mb-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            Statement Wiring
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              ["Cash Flow", "/admin/financials/cash-flow"],
              ["Profit & Loss", "/admin/financials/profit-loss"],
              ["Balance Sheet", "/admin/financials/balance-sheet"],
              ["Reconciliation", "/admin/financials/reconciliation"],
              ["Financials Hub", "/admin/financials"],
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-black text-slate-800 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
              >
                {label}
              </Link>
            ))}
          </div>
          <p className="mt-3 text-xs font-semibold leading-5 text-slate-500">
            Categories you set here feed Cash Flow, P&amp;L, Balance Sheet, and
            month-end reconciliation. Sync is org-wide for finance admins.
          </p>
        </section>

        <section className="mb-6 rounded-3xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">
                {accounts.length?"NFCU Business Banking":"Business connection unavailable"}
              </p>

              <p className="mt-2 text-sm font-bold leading-6 text-emerald-950">
                {accounts.length?"Showing the last verified business connection. Previous reconnects are retained but not added to these balances.":"No verified business account is available in this environment."}
              </p>
            </div>

            <span
              className={`inline-flex w-fit rounded-full border px-4 py-2 text-xs font-black uppercase tracking-[0.16em] ${
                hasProductionConnection
                  ? "border-emerald-300 bg-white text-emerald-800"
                  : "border-amber-300 bg-amber-50 text-amber-800"
              }`}
            >
              {hasProductionConnection ? "Production · saved connection" : "Review connection"}
            </span>
          </div>

          <div className="mt-4 grid gap-3 text-xs font-bold text-slate-700 md:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-white p-3">
              <p className="text-slate-500">Plaid Mode</p>
              <p className="mt-1 text-slate-950">{titleCase(plaidEnvironment)}</p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-white p-3">
              <p className="text-slate-500">Products</p>
              <p className="mt-1 text-slate-950">Auth + Transactions configured</p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-white p-3">
              <p className="text-slate-500">Active Item</p>
              <p className="mt-1 text-slate-950">{items.length}</p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-white p-3">
              <p className="text-slate-500">Last Sync</p>
              <p className="mt-1 text-slate-950">{formatDateTime(lastSyncedAt)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href={bankingHref("needs_review", 1, searchQuery)}
              className="inline-flex items-center justify-center rounded-2xl border border-emerald-200 bg-white px-5 py-2.5 text-sm font-black text-emerald-800 transition hover:bg-emerald-100"
            >
              Review Uncategorized
            </Link>

            <Link
              href={exportHref(selectedFilter, searchQuery)}
              className="inline-flex items-center justify-center rounded-2xl border border-emerald-200 bg-white px-5 py-2.5 text-sm font-black text-emerald-800 transition hover:bg-emerald-100"
            >
              Export CSV
            </Link>

            <Link
              href="/admin/financials/plaid"
              className="inline-flex items-center justify-center rounded-2xl border border-emerald-200 bg-white px-5 py-2.5 text-sm font-black text-emerald-800 transition hover:bg-emerald-100"
            >
              Refresh Page
            </Link>
          </div>
        </section>

        {accounts.length === 0 ? (
          <section className="mb-6 rounded-3xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-800">
              No Business Accounts Linked
            </p>
            <h2 className="mt-2 text-2xl font-black text-amber-950">
              Connect NFCU Business Checking / Savings
            </h2>
            <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-amber-900">
              Once connected, Sync Transactions pulls bank activity for Cash
              Flow, P&amp;L, and Reconciliation. Finance admins share the same
              org-wide feed.
            </p>
            <Link
              href="/api/plaid/start" prefetch={false}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-black text-white transition hover:bg-emerald-800"
            >
              Start Plaid Link
            </Link>
          </section>
        ) : null}

        {errorMessage ? (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-bold text-red-700">
            {errorMessage}
          </div>
        ) : null}

        {statusMessage ? (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-700">
            {statusMessage}
          </div>
        ) : null}

        <section className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          {metricCards.map((card) => (
            <div
              key={card.label}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-xs font-black uppercase tracking-wide text-slate-500">
                {card.label}
              </p>
              <p className="mt-2 text-3xl font-black text-slate-950">
                {card.value}
              </p>
              <p className="mt-1 text-xs font-bold leading-5 text-slate-500">
                {card.helper}
              </p>
            </div>
          ))}
        </section>

        <section className="mb-6 grid gap-4 md:grid-cols-2">
          {accounts.length ? (
            accounts.map((account) => (
              <div
                key={account.account_id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <p className="text-xs font-black uppercase tracking-wide text-slate-500">
                  {titleCase(account.subtype) || "Business account"}
                </p>
                <h2 className="mt-2 text-3xl font-black text-slate-950">
                  {account.name || account.official_name || "Business account"}
                </h2>
                <p className="mt-1 text-sm font-bold text-slate-500">
                  Mask: {account.mask ? `•••• ${account.mask}` : "—"}
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-black uppercase tracking-wide text-slate-500">
                      Current
                    </p>
                    <p className="mt-1 text-2xl font-black text-slate-950">
                      {money(
                        account.current_balance,
                        account.iso_currency_code || "USD",
                      )}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-black uppercase tracking-wide text-slate-500">
                      Available
                    </p>
                    <p className="mt-1 text-2xl font-black text-slate-950">
                      {money(
                        account.available_balance,
                        account.iso_currency_code || "USD",
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2">
              <p className="text-sm font-bold text-slate-500">
                No verified business checking or savings account is currently saved.
              </p>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-wide text-slate-500">
                Recent Activity
              </p>

              <h2 className="mt-2 text-3xl font-black text-slate-950">
                Categorized business transactions
              </h2>

              <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-slate-600">
                Auto-categories feed SitGuru financial reports. Manual category
                changes are saved and will not be overwritten by future Plaid
                syncs. Transfers should stay marked as transfers so they do not
                inflate revenue or operating expense reporting.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href={exportHref(selectedFilter, searchQuery)}
                className="inline-flex w-fit items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-black text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
              >
                Export CSV
              </Link>

              <Link
                href="/api/plaid/sync-transactions" prefetch={false}
                className="inline-flex w-fit items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-black text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
              >
                Sync Now
              </Link>
            </div>
          </div>

          <form
            action="/admin/financials/plaid"
            method="get"
            className="mb-4 flex flex-col gap-3 sm:flex-row"
          >
            {selectedFilter !== "all" ? (
              <input type="hidden" name="filter" value={selectedFilter} />
            ) : null}
            <label className="sr-only" htmlFor="plaid-transaction-search">
              Search transactions
            </label>
            <input
              id="plaid-transaction-search"
              name="q"
              defaultValue={searchQuery}
              placeholder="Search description, merchant, category, notes, or account"
              className="min-h-11 flex-1 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-emerald-700 px-5 text-sm font-black text-white hover:bg-emerald-800"
            >
              Search
            </button>
            {search ? (
              <Link
                href={bankingHref(selectedFilter)}
                className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-700"
              >
                Clear search
              </Link>
            ) : null}
          </form>

          <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap gap-2">
              {transactionFilters.map((filter) => {
                const isActive = selectedFilter === filter.value;

                return (
                  <Link
                    key={filter.value}
                    href={bankingHref(filter.value, 1, searchQuery)}
                    title={filter.description}
                    className={`rounded-full border px-4 py-2 text-xs font-black transition ${
                      isActive
                        ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                    }`}
                  >
                    {filter.label}
                    <span className="ml-2 opacity-75">
                      {filterCounts[filter.value].toLocaleString()}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>
              {filteredTotal
                ? `${(page - 1) * 50 + 1}–${Math.min(page * 50, filteredTotal)} of ${filteredTotal} matching transactions`
                : "0 matching transactions"}
              {searchQuery ? ` for “${searchQuery}”` : ""}
              {truncated
                ? ` · showing the first ${BUSINESS_TRANSACTION_LOAD_LIMIT.toLocaleString()} saved rows`
                : ""}
            </span>
            <div className="flex gap-2">
              {page > 1 ? (
                <Link
                  href={bankingHref(selectedFilter, page - 1, searchQuery)}
                  className="rounded-lg border border-slate-200 px-3 py-2"
                >
                  Previous
                </Link>
              ) : null}
              {page * 50 < filteredTotal ? (
                <Link
                  href={bankingHref(selectedFilter, page + 1, searchQuery)}
                  className="rounded-lg border border-blue-200 px-3 py-2 text-blue-800"
                >
                  Next
                </Link>
              ) : null}
            </div>
          </div>
          {transactions.length ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full min-w-[1480px] text-left text-sm">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Category Controls</th>
                    <th className="px-4 py-3">Merchant</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Bank Status</th>
                    <th className="px-4 py-3">Review</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>

                <tbody className="bg-white">
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction.transaction_id}
                      className="border-b border-slate-100 align-top last:border-0"
                    >
                      <td className="px-4 py-5 font-bold text-slate-600">
                        {formatDate(transaction.date)}
                      </td>

                      <td className="px-4 py-5 text-xs font-bold text-slate-600">
                        {accountLabel(accountsById.get(transaction.account_id))}
                      </td>

                      <td className="w-[340px] max-w-[340px] px-4 py-5">
                        <p className="font-black leading-5 text-slate-950">
                          {transaction.name || "Transaction"}
                        </p>

                        {transaction.sitguru_category ? (
                          <p className="mt-2 text-xs font-black text-emerald-700">
                            Current: {transaction.sitguru_category}
                          </p>
                        ) : (
                          <p className="mt-2 text-xs font-black text-amber-700">
                            Current: Uncategorized
                          </p>
                        )}

                        {transaction.is_excluded_from_reports ? (
                          <p className="mt-2 inline-flex rounded-full bg-slate-100 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-slate-600">
                            Excluded from reports
                          </p>
                        ) : null}
                      </td>

                      <td className="w-[420px] px-4 py-5">
                        <div className="max-w-[390px]">
                          <PlaidTransactionCategoryControls
                            key={`${transaction.transaction_id}:${transaction.sitguru_category || ""}:${transaction.review_status || ""}:${transaction.manually_categorized ? "1" : "0"}`}
                            transactionId={transaction.transaction_id}
                            currentCategory={transaction.sitguru_category}
                            currentCategoryType={
                              transaction.sitguru_category_type
                            }
                            currentReportSection={
                              transaction.sitguru_report_section
                            }
                            currentNotes={transaction.sitguru_notes}
                            isExcludedFromReports={
                              transaction.is_excluded_from_reports
                            }
                            reviewStatus={transaction.review_status}
                            manuallyCategorized={
                              transaction.manually_categorized
                            }
                          />
                        </div>
                      </td>

                      <td className="px-4 py-5 font-bold text-slate-600">
                        {transaction.merchant_name || "—"}
                      </td>

                      <td className="px-4 py-5 font-bold capitalize text-slate-600">
                        {transaction.payment_channel || "—"}
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={
                            transaction.pending
                              ? "inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800"
                              : "inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800"
                          }
                        >
                          {transaction.pending ? "Pending" : "Posted"}
                        </span>
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-black ${categoryBadgeClasses(
                            transaction,
                          )}`}
                        >
                          {transaction.manually_categorized
                            ? "Manual"
                            : titleCase(transaction.review_status || "Needs Review")}
                        </span>
                      </td>

                      <td
                        className={`px-4 py-5 text-right font-black ${getTransactionTone(
                          transaction,
                        )}`}
                      >
                        {getAmountDisplay(transaction)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="text-lg font-black text-slate-950">
                No transactions displayed for {getFilterLabel(selectedFilter)}.
              </p>

              <p className="mx-auto mt-2 max-w-lg text-sm font-semibold leading-6 text-slate-600">
                Try another filter or search, click “Authorize Transactions” if Plaid says
                additional consent is required, or click “Sync Transactions” to
                pull the latest NFCU Business Checking and Business Savings
                activity into SitGuru.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}