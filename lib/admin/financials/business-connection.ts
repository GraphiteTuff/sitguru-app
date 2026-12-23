// Selection is shared across the banking page, synchronization and export.
// Reconnects can create another Item for the same underlying bank accounts.
// Navy Federal can return those same accounts as CHECKING/SAVINGS, without
// the word "business" in the name.
type Item = { item_id?: unknown; plaid_environment?: unknown; created_at?: unknown };
type Account = {
  account_id?: unknown;
  item_id?: unknown;
  plaid_environment?: unknown;
  name?: unknown;
  official_name?: unknown;
  mask?: unknown;
  subtype?: unknown;
  iso_currency_code?: unknown;
  is_business_account?: unknown;
};

const norm = (value: unknown) => (typeof value === "string" ? value.trim().toLowerCase() : "");

function isUsdCheckingOrSavings(account: Account) {
  const subtype = norm(account.subtype);
  return (
    (subtype === "checking" || subtype === "savings") &&
    norm(account.iso_currency_code) === "usd"
  );
}

function accountIdentity(account: Account) {
  const mask = norm(account.mask);
  const subtype = norm(account.subtype);
  if (!mask || (subtype !== "checking" && subtype !== "savings")) return "";
  return `${subtype}:${mask}`;
}

export function isVerifiedBusinessAccount(account: Account) {
  return (
    isUsdCheckingOrSavings(account) &&
    (account.is_business_account === true ||
      (norm(account.name) + " " + norm(account.official_name)).includes("business"))
  );
}

export function resolveVerifiedBusinessAccounts<A extends Account>(accounts: A[]) {
  const anchored = accounts.filter(isVerifiedBusinessAccount);
  const knownIdentities = new Set(anchored.map(accountIdentity).filter(Boolean));

  return accounts.filter((account) => {
    if (!norm(account.account_id) || !isUsdCheckingOrSavings(account)) return false;
    if (isVerifiedBusinessAccount(account)) return true;
    const identity = accountIdentity(account);
    return Boolean(identity && knownIdentities.has(identity));
  });
}

export function selectBusinessConnection<I extends Item, A extends Account>(
  items: I[],
  accounts: A[],
  environment: string,
) {
  const ordered = items
    .filter((item) => item.plaid_environment === environment)
    .sort(
      (a, b) =>
        (Date.parse(String(b.created_at || "")) || 0) -
        (Date.parse(String(a.created_at || "")) || 0),
    );
  const eligible = resolveVerifiedBusinessAccounts(
    accounts.filter((account) => account.plaid_environment === environment),
  );
  const activeItem =
    ordered.find((item) => eligible.some((account) => account.item_id === item.item_id)) ??
    null;
  const newestItem = ordered[0] ?? null;
  const seen = new Set<unknown>();
  const activeAccounts = activeItem
    ? eligible.filter((account) => {
        if (account.item_id !== activeItem.item_id || seen.has(account.account_id)) return false;
        seen.add(account.account_id);
        return true;
      })
    : [];
  return {
    activeItem,
    newestItem,
    activeAccounts,
    incompleteReconnect: Boolean(newestItem && newestItem.item_id !== activeItem?.item_id),
    linkedItems: ordered.length,
  };
}

export function selectReportingConnection<I extends Item, A extends Account>(
  connection: ReturnType<typeof selectBusinessConnection<I, A>>,
  items: I[],
  accounts: A[],
  environment: string,
  itemIdsWithTransactions: Set<string>,
) {
  const liveItemId =
    typeof connection.activeItem?.item_id === "string" ? connection.activeItem.item_id : "";
  if (liveItemId && itemIdsWithTransactions.has(liveItemId)) {
    return {
      item: connection.activeItem,
      accounts: connection.activeAccounts,
      retainedPriorFeed: false,
    };
  }

  const liveIdentities = new Set(connection.activeAccounts.map(accountIdentity).filter(Boolean));
  const ordered = items
    .filter((item) => item.plaid_environment === environment)
    .sort(
      (a, b) =>
        (Date.parse(String(b.created_at || "")) || 0) -
        (Date.parse(String(a.created_at || "")) || 0),
    );
  const eligible = resolveVerifiedBusinessAccounts(
    accounts.filter((account) => account.plaid_environment === environment),
  );

  for (const item of ordered) {
    const itemId = typeof item.item_id === "string" ? item.item_id : "";
    if (!itemId || itemId === liveItemId || !itemIdsWithTransactions.has(itemId)) continue;
    const itemAccounts = eligible.filter((account) => account.item_id === item.item_id);
    const matchesLiveAccounts =
      liveIdentities.size > 0 &&
      itemAccounts.some((account) => liveIdentities.has(accountIdentity(account)));
    if (!matchesLiveAccounts) continue;
    return { item, accounts: itemAccounts, retainedPriorFeed: true };
  }

  return {
    item: connection.activeItem,
    accounts: connection.activeAccounts,
    retainedPriorFeed: false,
  };
}

export function belongsToActiveBusinessConnection(
  row: { account_id?: unknown; item_id?: unknown; iso_currency_code?: unknown },
  accountIds: Set<string>,
  activeItemId: unknown,
) {
  const accountId = typeof row.account_id === "string" ? row.account_id.trim() : "";
  if (!accountId || !accountIds.has(accountId)) return false;

  const itemId = typeof row.item_id === "string" ? row.item_id.trim() : "";
  const activeId = typeof activeItemId === "string" ? activeItemId.trim() : "";
  if (activeId && itemId && itemId !== activeId) return false;

  const currency =
    typeof row.iso_currency_code === "string" && row.iso_currency_code.trim()
      ? row.iso_currency_code.trim().toUpperCase()
      : "USD";
  return currency === "USD";
}
