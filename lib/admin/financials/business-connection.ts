// Selection is shared across the banking page, synchronization and export.
// Reconnects can create another Item for the same underlying bank accounts.
type Item = { item_id?: unknown; plaid_environment?: unknown; created_at?: unknown };
type Account = { account_id?: unknown; item_id?: unknown; plaid_environment?: unknown; name?: unknown; official_name?: unknown; subtype?: unknown; iso_currency_code?: unknown; is_business_account?: unknown };
const norm = (value: unknown) => typeof value === "string" ? value.trim().toLowerCase() : "";
export function isVerifiedBusinessAccount(account: Account) {
  const subtype = norm(account.subtype);
  return (subtype === "checking" || subtype === "savings") &&
    norm(account.iso_currency_code) === "usd" &&
    (account.is_business_account === true || (norm(account.name)+" "+norm(account.official_name)).includes("business"));
}
export function selectBusinessConnection<I extends Item,A extends Account>(items: I[], accounts: A[], environment: string) {
  const ordered = items.filter(item=>item.plaid_environment===environment)
    .sort((a,b)=>(Date.parse(String(b.created_at||""))||0)-(Date.parse(String(a.created_at||""))||0));
  const eligible = accounts.filter(account=>account.plaid_environment===environment && Boolean(norm(account.account_id)) && isVerifiedBusinessAccount(account));
  const activeItem=ordered.find(item=>eligible.some(account=>account.item_id===item.item_id)) ?? null;
  const newestItem=ordered[0]??null;
  const seen=new Set<unknown>();
  const activeAccounts=activeItem?eligible.filter(account=>{
    if(account.item_id!==activeItem.item_id||seen.has(account.account_id))return false;
    seen.add(account.account_id);return true;
  }):[];
  return {activeItem,newestItem,activeAccounts,incompleteReconnect:Boolean(newestItem&&newestItem.item_id!==activeItem?.item_id),linkedItems:ordered.length};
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
