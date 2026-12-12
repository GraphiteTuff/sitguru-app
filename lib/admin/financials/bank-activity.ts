import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { bankAmount, bankTransactionType, selectActiveBusinessAccounts, isUnresolvedFunding } from "./reporting-integrity";

export async function loadFinanceBankActivity() {
  const environment = process.env.PLAID_ENV?.trim() || "production";
  const [accounts, items] = await Promise.all([
    supabaseAdmin.from("admin_plaid_accounts").select("account_id,item_id,name,official_name,subtype,plaid_environment,iso_currency_code,is_business_account,current_balance,available_balance,updated_at").eq("plaid_environment",environment),
    supabaseAdmin.from("admin_plaid_items").select("item_id,plaid_environment,created_at,transactions_last_synced_at").eq("plaid_environment",environment),
  ]);
  const active = selectActiveBusinessAccounts(accounts.data || [],items.data || [],environment);
  const ids = active.map((account)=>account.account_id);
  const itemId = active[0]?.item_id;
  const result = ids.length && itemId ? await supabaseAdmin.from("admin_plaid_transactions").select("transaction_id,account_id,item_id,name,merchant_name,amount,date,pending,sitguru_category,sitguru_category_type,review_status,is_excluded_from_reports,iso_currency_code",{count:"exact"}).eq("item_id",itemId).in("account_id",ids).is("removed_at",null).order("date",{ascending:false}).order("transaction_id",{ascending:true}).limit(1000) : null;
  const rows = result?.data || [];
  const eligible = rows.filter((row)=>row.iso_currency_code === "USD" && !row.is_excluded_from_reports);
  const posted = eligible.filter((row)=>row.pending === false);
  const reviewed = posted.filter((row)=>["reviewed","auto_categorized"].includes(row.review_status || "") && !isUnresolvedFunding(row));
  const expenses = reviewed.filter((row)=>bankTransactionType(row)==="expense" && row.sitguru_category !== "Uncategorized");
  return { active, rows:eligible, posted, reviewed, expenses,
    needsReview: eligible.filter((row)=>!["reviewed","auto_categorized"].includes(row.review_status || "") || isUnresolvedFunding(row) || row.sitguru_category === "Uncategorized"),
    failed: Boolean(accounts.error || items.error || result?.error || !active.length),
    truncated: (result?.count || 0)>rows.length,
    expenseTotal: expenses.reduce((sum,row)=>sum+bankAmount(row.amount),0),
  };
}
