import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  belongsToActiveBusinessConnection,
  selectBusinessConnection,
  selectReportingConnection,
} from "@/lib/admin/financials/business-connection";

const ACCOUNT_SELECT =
  "id, account_id, item_id, name, official_name, mask, type, subtype, current_balance, available_balance, iso_currency_code, plaid_environment, is_business_account, created_at, updated_at";

export type ActiveBusinessAccount = {
  id?: string | null;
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

export async function loadItemIdsWithTransactions(itemIds: string[]) {
  const found = new Set<string>();
  for (const itemId of itemIds) {
    if (!itemId) continue;
    const { count, error } = await supabaseAdmin
      .from("admin_plaid_transactions")
      .select("id", { count: "exact", head: true })
      .eq("item_id", itemId)
      .is("removed_at", null);
    if (error) continue;
    if ((count || 0) > 0) found.add(itemId);
  }
  return found;
}

export async function loadActiveBusinessConnection(environment: string) {
  const [itemResult, accountResult] = await Promise.all([
    supabaseAdmin
      .from("admin_plaid_items")
      .select("item_id, plaid_environment, created_at")
      .eq("plaid_environment", environment),
    supabaseAdmin
      .from("admin_plaid_accounts")
      .select(ACCOUNT_SELECT)
      .eq("plaid_environment", environment)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const items = itemResult.data || [];
  const accounts = (accountResult.data || []) as ActiveBusinessAccount[];
  const connection = selectBusinessConnection(items, accounts, environment);
  const itemIdsWithTransactions = await loadItemIdsWithTransactions(
    items.map((item) => String(item.item_id || "")).filter(Boolean),
  );
  const reporting = selectReportingConnection(
    connection,
    items,
    accounts,
    environment,
    itemIdsWithTransactions,
  );
  const accountIds = new Set(
    reporting.accounts
      .map((account) => String(account.account_id || "").trim())
      .filter(Boolean),
  );

  return {
    ...connection,
    liveItem: connection.activeItem,
    liveAccounts: connection.activeAccounts,
    activeItem: reporting.item,
    reportingAccounts: reporting.accounts,
    retainedPriorFeed: reporting.retainedPriorFeed,
    accountIds,
    error: itemResult.error || accountResult.error || null,
  };
}

export const BUSINESS_TRANSACTION_LOAD_LIMIT = 10000;
const TRANSACTION_PAGE_SIZE = 1000;

export async function loadActiveBusinessTransactions(
  connection: {
    accountIds: Set<string>;
    activeItem: { item_id?: unknown } | null;
  },
  select: string,
  limit = BUSINESS_TRANSACTION_LOAD_LIMIT,
) {
  const itemId =
    typeof connection.activeItem?.item_id === "string"
      ? connection.activeItem.item_id.trim()
      : "";
  const accountIds = [...connection.accountIds];

  if (!accountIds.length || !itemId) {
    return { rows: [] as Record<string, unknown>[], total: 0, truncated: false, error: null };
  }

  const rows: Record<string, unknown>[] = [];
  let total = 0;
  let error: { message?: string } | null = null;

  for (let from = 0; from < limit; from += TRANSACTION_PAGE_SIZE) {
    const to = Math.min(from + TRANSACTION_PAGE_SIZE, limit) - 1;
    const query = supabaseAdmin
      .from("admin_plaid_transactions")
      .select(select, from === 0 ? { count: "exact" } : undefined);
    const result = await query
      .in("account_id", accountIds)
      .eq("item_id", itemId)
      .eq("iso_currency_code", "USD")
      .is("removed_at", null)
      .order("date", { ascending: false })
      .order("transaction_id", { ascending: true })
      .range(from, to);

    if (result.error) {
      error = result.error;
      break;
    }

    if (from === 0) total = result.count || 0;
    const page = (result.data || []) as unknown as Record<string, unknown>[];
    rows.push(...page);
    if (page.length < to - from + 1) break;
  }

  return {
    rows,
    total,
    truncated: total > rows.length,
    error,
  };
}

export async function loadActiveBusinessTransactionRows(
  connection: {
    accountIds: Set<string>;
    activeItem: { item_id?: unknown } | null;
  },
  select = "*",
) {
  const loaded = await loadActiveBusinessTransactions(connection, select);
  if (loaded.error) {
    return { rows: [] as Record<string, unknown>[], error: loaded.error, truncated: loaded.truncated };
  }
  return loaded;
}

export function filterActiveBusinessTransactions<
  T extends {
    account_id?: unknown;
    item_id?: unknown;
    iso_currency_code?: unknown;
  },
>(
  rows: T[],
  connection: {
    accountIds: Set<string>;
    activeItem: { item_id?: unknown } | null;
  },
) {
  return rows.filter((row) =>
    belongsToActiveBusinessConnection(
      row,
      connection.accountIds,
      connection.activeItem?.item_id,
    ),
  );
}
