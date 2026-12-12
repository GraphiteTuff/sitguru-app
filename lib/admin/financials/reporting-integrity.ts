/** Shared bank-reporting rules. Plaid amounts are positive for debits, negative for credits. */
type BankRow = { name?: unknown; official_name?: unknown; subtype?: unknown; plaid_environment?: unknown; item_id?: unknown; account_id?: unknown; is_business_account?: unknown; iso_currency_code?: unknown; created_at?: unknown; sitguru_category_type?: unknown; sitguru_category?: unknown; review_status?: unknown; amount?: unknown };

function norm(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}
export function bankAmount(value: unknown): number {
  const amount = typeof value === "number" || typeof value === "string" ? Number(value) : 0;
  return Number.isFinite(amount) ? amount : 0;
}
export function selectActiveBusinessAccounts<T extends BankRow>(accounts: T[], items: BankRow[], environment: string): T[] {
  const newest = items.filter((item) => norm(item.plaid_environment) === environment)
    .sort((a,b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))[0];
  // The current integration connects one bank item at a time; never sum stale reconnects.
  if (!newest?.item_id) return [];
  const seen = new Set<unknown>();
  return accounts.filter((account) => {
    const subtype = norm(account.subtype);
    const name = norm(account.name) + " " + norm(account.official_name);
    const eligible = account.item_id === newest.item_id &&
      norm(account.plaid_environment) === environment &&
      (subtype === "checking" || subtype === "savings") &&
      norm(account.iso_currency_code) === "usd" &&
      (account.is_business_account === true || name.includes("business"));
    if (!eligible || !account.account_id || seen.has(account.account_id)) return false;
    seen.add(account.account_id);
    return true;
  });
}
export function isUnresolvedFunding(row: BankRow): boolean {
  // Explicitly reviewed classifications remain authoritative. An automatically
  // categorized transfer credit must never become operating income without review.
  const label = norm(row.name);
  return norm(row.review_status) !== "reviewed" &&
    norm(row.sitguru_category_type) === "income" &&
    (label.startsWith("transfer ") || norm(row.sitguru_category) === "stripe deposit" ||
     label.includes("pos adjustment"));
}
export function bankTransactionType(row: BankRow): string {
  if (isUnresolvedFunding(row)) return "uncategorized";
  if (norm(row.sitguru_category) === "owner draw") return "owner_draw";
  return norm(row.sitguru_category_type) || "uncategorized";
}
