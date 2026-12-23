import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getPlaidEnvironment, plaidClient } from "@/lib/plaid";
import { requireFinanceAdminApi } from "@/lib/admin/financials/access";
import { resolveVerifiedBusinessAccounts, selectBusinessConnection } from "@/lib/admin/financials/business-connection";

type PlaidItemRow = {
  id: string;
  user_id: string;
  item_id: string;
  access_token: string;
  institution_name?: string | null;
  plaid_environment?: string | null;
  transactions_cursor?: string | null;
  created_at?: string | null;
};

type PlaidAccountRow = {
  account_id: string;
  item_id: string;
  name?: string | null;
  official_name?: string | null;
  mask?: string | null;
  subtype?: string | null;
  plaid_environment?: string | null;
  iso_currency_code?: string | null;
  is_business_account?: boolean | null;
};

type AutoCategory = {
  sitguru_category: string;
  sitguru_category_type: string;
  sitguru_report_section: string;
  is_excluded_from_reports: boolean;
};

type ItemSyncResult = {
  item_id: string;
  institution_name?: string | null;
  status: "synced" | "skipped" | "failed";
  added: number;
  modified: number;
  removed: number;
  auto_categorized: number;
  skipped_non_business_transactions: number;
  error?: string;
  needs_reauthorization?: boolean;
};

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "data" in error.response
  ) {
    return JSON.stringify(error.response.data);
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Unable to sync Plaid transactions.";
}

function getPlaidErrorCode(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "data" in error.response &&
    typeof error.response.data === "object" &&
    error.response.data !== null &&
    "error_code" in error.response.data &&
    typeof error.response.data.error_code === "string"
  ) {
    return error.response.data.error_code;
  }

  return null;
}

function asDateString(value?: string | null) {
  if (!value) return null;
  return value;
}

function autoCategorizeTransaction(transaction: {
  name?: string | null;
  merchant_name?: string | null;
  amount?: number | null;
}): AutoCategory {
  const text = `${transaction.name || ""} ${
    transaction.merchant_name || ""
  }`.toLowerCase();

  const amount = Number(transaction.amount || 0);

  if (
    text.includes("transfer from savings") ||
    text.includes("transfer to checking") ||
    text.includes("transfer from checking") ||
    text.includes("transfer to savings")
  ) {
    return {
      sitguru_category: "Transfer Between Accounts",
      sitguru_category_type: "transfer",
      sitguru_report_section: "Transfers",
      is_excluded_from_reports: false,
    };
  }

  if (text.includes("stripe")) {
    return {
      sitguru_category: "Stripe Deposit",
      sitguru_category_type: "income",
      sitguru_report_section: "Revenue",
      is_excluded_from_reports: false,
    };
  }

  if (text.includes("apple")) {
    return {
      sitguru_category: "Software / SaaS",
      sitguru_category_type: "expense",
      sitguru_report_section: "Operating Expenses",
      is_excluded_from_reports: false,
    };
  }

  if (
    text.includes("grok") ||
    text.includes("xai") ||
    text.includes("ngrok") ||
    text.includes("supabase") ||
    text.includes("vercel") ||
    text.includes("twilio") ||
    text.includes("google") ||
    text.includes("openai") ||
    text.includes("chatgpt")
  ) {
    return {
      sitguru_category: "Software / SaaS",
      sitguru_category_type: "expense",
      sitguru_report_section: "Operating Expenses",
      is_excluded_from_reports: false,
    };
  }

  if (
    text.includes("meta") ||
    text.includes("facebook") ||
    text.includes("instagram") ||
    text.includes("penny") ||
    text.includes("pennypower")
  ) {
    return {
      sitguru_category: "Marketing / Advertising",
      sitguru_category_type: "expense",
      sitguru_report_section: "Operating Expenses",
      is_excluded_from_reports: false,
    };
  }

  if (text.includes("checkr")) {
    return {
      sitguru_category: "Legal / Professional",
      sitguru_category_type: "expense",
      sitguru_report_section: "Operating Expenses",
      is_excluded_from_reports: false,
    };
  }

  if (text.includes("dfas")) {
    return {
      sitguru_category: "Owner Contribution",
      sitguru_category_type: "owner_equity",
      sitguru_report_section: "Owner Equity",
      is_excluded_from_reports: false,
    };
  }

  if (text.includes("refund")) {
    return {
      sitguru_category: "Refunds",
      sitguru_category_type: "expense",
      sitguru_report_section: "Refunds",
      is_excluded_from_reports: false,
    };
  }

  /*
    Plaid uses positive amounts for money leaving the account and negative
    amounts for money entering the account.
  */
  if (amount < 0) {
    return {
      sitguru_category: "Other Income",
      sitguru_category_type: "income",
      sitguru_report_section: "Revenue",
      is_excluded_from_reports: false,
    };
  }

  if (amount > 0) {
    return {
      sitguru_category: "Uncategorized",
      sitguru_category_type: "expense",
      sitguru_report_section: "Needs Review",
      is_excluded_from_reports: false,
    };
  }

  return {
    sitguru_category: "Uncategorized",
    sitguru_category_type: "uncategorized",
    sitguru_report_section: "Needs Review",
    is_excluded_from_reports: false,
  };
}

async function applyAutoCategory({
  userId,
  transactionId,
  category,
}: {
  userId: string;
  transactionId: string;
  category: AutoCategory;
}) {
  const { error } = await supabaseAdmin
    .from("admin_plaid_transactions")
    .update({
      sitguru_category: category.sitguru_category,
      sitguru_category_type: category.sitguru_category_type,
      sitguru_report_section: category.sitguru_report_section,
      is_excluded_from_reports: category.is_excluded_from_reports,
      review_status:
        category.sitguru_category === "Uncategorized"
          ? "needs_review"
          : "auto_categorized",
      categorized_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("transaction_id", transactionId)
    .eq("manually_categorized", false);

  if (error) {
    console.error("Plaid auto-category update error:", error);
  }
}

async function requireAdminUser(): Promise<
  | { user: { id: string }; response: null }
  | { user: null; response: NextResponse }
> {
  const financeCheck = await requireFinanceAdminApi();

  if (!financeCheck.identity) {
    return {
      user: null,
      response: financeCheck.response,
    };
  }

  return {
    user: { id: financeCheck.identity.id },
    response: null,
  };
}

async function upsertPlaidTransaction({
  item,
  transaction,
}: {
  item: PlaidItemRow;
  transaction: {
    account_id: string;
    transaction_id: string;
    name: string;
    merchant_name?: string | null;
    amount: number;
    iso_currency_code?: string | null;
    unofficial_currency_code?: string | null;
    date: string;
    authorized_date?: string | null;
    pending: boolean;
    payment_channel?: string | null;
    category?: string[] | null;
    category_id?: string | null;
    personal_finance_category?: unknown;
  };
}) {
  const { error } = await supabaseAdmin.from("admin_plaid_transactions").upsert(
    {
      user_id: item.user_id,
      item_id: item.item_id,
      account_id: transaction.account_id,
      transaction_id: transaction.transaction_id,
      name: transaction.name,
      merchant_name: transaction.merchant_name || null,
      amount: transaction.amount,
      iso_currency_code: transaction.iso_currency_code || null,
      unofficial_currency_code: transaction.unofficial_currency_code || null,
      date: asDateString(transaction.date),
      authorized_date: asDateString(transaction.authorized_date),
      pending: transaction.pending,
      payment_channel: transaction.payment_channel || null,
      category: transaction.category || null,
      category_id: transaction.category_id || null,
      personal_finance_category: transaction.personal_finance_category || null,
      raw: transaction,
      removed_at: null,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: "transaction_id",
    },
  );

  if (error) {
    throw new Error(`Unable to save Plaid transaction: ${error.message}`);
  }

  const category = autoCategorizeTransaction(transaction);

  await applyAutoCategory({
    userId: item.user_id,
    transactionId: transaction.transaction_id,
    category,
  });
}

async function syncSinglePlaidItem({
  item,
  allowedAccountIds,
}: {
  item: PlaidItemRow;
  allowedAccountIds: Set<string>;
}): Promise<ItemSyncResult> {
  let totalAdded = 0;
  let totalModified = 0;
  let totalRemoved = 0;
  let skippedTransactions = 0;
  let autoCategorized = 0;

  try {
    let cursor = item.transactions_cursor || undefined;
    let hasMore = true;
    let pageCount = 0;

    while (hasMore) {
      pageCount += 1;

      const syncResponse = await plaidClient.transactionsSync({
        access_token: item.access_token,
        cursor,
        count: 500,
      });

      const added = syncResponse.data.added || [];
      const modified = syncResponse.data.modified || [];
      const removed = syncResponse.data.removed || [];

      for (const transaction of added) {
        if (!allowedAccountIds.has(transaction.account_id)) {
          skippedTransactions += 1;
          continue;
        }

        await upsertPlaidTransaction({
          item,
          transaction: {
            account_id: transaction.account_id,
            transaction_id: transaction.transaction_id,
            name: transaction.name,
            merchant_name: transaction.merchant_name || null,
            amount: transaction.amount,
            iso_currency_code: transaction.iso_currency_code || null,
            unofficial_currency_code:
              transaction.unofficial_currency_code || null,
            date: transaction.date,
            authorized_date: transaction.authorized_date || null,
            pending: transaction.pending,
            payment_channel: transaction.payment_channel || null,
            category: transaction.category || null,
            category_id: transaction.category_id || null,
            personal_finance_category:
              transaction.personal_finance_category || null,
          },
        });

        autoCategorized += 1;
        totalAdded += 1;
      }

      for (const transaction of modified) {
        if (!allowedAccountIds.has(transaction.account_id)) {
          skippedTransactions += 1;
          continue;
        }

        await upsertPlaidTransaction({
          item,
          transaction: {
            account_id: transaction.account_id,
            transaction_id: transaction.transaction_id,
            name: transaction.name,
            merchant_name: transaction.merchant_name || null,
            amount: transaction.amount,
            iso_currency_code: transaction.iso_currency_code || null,
            unofficial_currency_code:
              transaction.unofficial_currency_code || null,
            date: transaction.date,
            authorized_date: transaction.authorized_date || null,
            pending: transaction.pending,
            payment_channel: transaction.payment_channel || null,
            category: transaction.category || null,
            category_id: transaction.category_id || null,
            personal_finance_category:
              transaction.personal_finance_category || null,
          },
        });

        autoCategorized += 1;
        totalModified += 1;
      }

      for (const removedTransaction of removed) {
        const { error: removeError } = await supabaseAdmin
          .from("admin_plaid_transactions")
          .update({
            removed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", item.user_id)
          .eq("transaction_id", removedTransaction.transaction_id);

        if (removeError) {
          throw new Error(
            `Unable to mark removed transaction: ${removeError.message}`,
          );
        }

        totalRemoved += 1;
      }

      cursor = syncResponse.data.next_cursor;
      hasMore = Boolean(syncResponse.data.has_more);

      if (pageCount > 20) {
        throw new Error(
          `Plaid transaction sync exceeded 20 pages for item ${item.item_id}.`,
        );
      }
    }

    const { error: cursorError } = await supabaseAdmin
      .from("admin_plaid_items")
      .update({
        transactions_cursor: cursor || null,
        transactions_last_synced_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", item.user_id)
      .eq("item_id", item.item_id);

    if (cursorError) {
      throw new Error(`Unable to update Plaid sync cursor: ${cursorError.message}`);
    }

    return {
      item_id: item.item_id,
      institution_name: item.institution_name,
      status: "synced",
      added: totalAdded,
      modified: totalModified,
      removed: totalRemoved,
      auto_categorized: autoCategorized,
      skipped_non_business_transactions: skippedTransactions,
    };
  } catch (error) {
    const plaidErrorCode = getPlaidErrorCode(error);
    const message = getErrorMessage(error);

    if (
      plaidErrorCode === "ADDITIONAL_CONSENT_REQUIRED" ||
      plaidErrorCode === "ITEM_LOGIN_REQUIRED" ||
      plaidErrorCode === "INVALID_ACCESS_TOKEN"
    ) {
      return {
        item_id: item.item_id,
        institution_name: item.institution_name,
        status: "skipped",
        added: totalAdded,
        modified: totalModified,
        removed: totalRemoved,
        auto_categorized: autoCategorized,
        skipped_non_business_transactions: skippedTransactions,
        needs_reauthorization: true,
        error: message,
      };
    }

    return {
      item_id: item.item_id,
      institution_name: item.institution_name,
      status: "failed",
      added: totalAdded,
      modified: totalModified,
      removed: totalRemoved,
      auto_categorized: autoCategorized,
      skipped_non_business_transactions: skippedTransactions,
      error: message,
    };
  }
}

export async function POST(request: NextRequest) {
  const adminCheck = await requireAdminUser();

  if (!adminCheck.user) {
    return adminCheck.response;
  }

  const body = (await request.json().catch(() => ({}))) as {
    item_id?: string;
    sync_all_items?: boolean;
  };

  const currentPlaidEnvironment = getPlaidEnvironment();

  try {
    let itemQuery = supabaseAdmin
      .from("admin_plaid_items")
      .select(
        "id, user_id, item_id, access_token, institution_name, plaid_environment, transactions_cursor, created_at",
      )
      .eq("plaid_environment", currentPlaidEnvironment)
      .order("created_at", { ascending: false });

    if (body.item_id) {
      itemQuery = itemQuery.eq("item_id", body.item_id);
    }

    const { data: itemRows, error: itemError } = await itemQuery;

    if (itemError) {
      console.error("Plaid item lookup error:", itemError);

      return NextResponse.json(
        { error: "Unable to load Plaid items." },
        { status: 500 },
      );
    }

    let items = (itemRows || []) as PlaidItemRow[];

    if (!items.length) {
      return NextResponse.json(
        {
          error: `No connected Plaid items found for Plaid environment "${currentPlaidEnvironment}". Connect NFCU Business Checking again in the current environment.`,
          plaid_environment: currentPlaidEnvironment,
        },
        { status: 404 },
      );
    }

    // Resolve the eligible accounts before choosing an Item. The newest
    // reconnect may contain only unverified or personal accounts.
    const { data: accountRows, error: accountError } = await supabaseAdmin
      .from("admin_plaid_accounts")
      .select("account_id, item_id, name, official_name, mask, subtype, plaid_environment, iso_currency_code, is_business_account")
      .eq("plaid_environment", currentPlaidEnvironment)
      .in("item_id", items.map(item=>item.item_id));
    if (accountError) return NextResponse.json({error:"Unable to load business checking/savings accounts."},{status:500});
    const connection=selectBusinessConnection(items,(accountRows||[]) as PlaidAccountRow[],currentPlaidEnvironment);
    // Explicit item_id remains scoped to the requested Item. For normal
    // sync, use only the latest eligible connection, never all duplicates.
    if(!body.item_id && !body.sync_all_items) items=connection.activeItem?[connection.activeItem]:[];
    const businessAccounts=resolveVerifiedBusinessAccounts((accountRows||[]) as PlaidAccountRow[]).filter(account=>items.some(item=>item.item_id===account.item_id));
    const allowedAccountIds=new Set(businessAccounts.map(account=>account.account_id));
    if(!allowedAccountIds.size) return NextResponse.json({error:"No verified business checking/savings accounts on the requested connection. Review Banking before reconnecting.",plaid_environment:currentPlaidEnvironment},{status:404});

    const results: ItemSyncResult[] = [];

    for (const item of items) {
      const itemAllowedAccountIds = new Set(
        businessAccounts
          .filter((account) => account.item_id === item.item_id)
          .map((account) => account.account_id),
      );

      if (!itemAllowedAccountIds.size) {
        results.push({
          item_id: item.item_id,
          institution_name: item.institution_name,
          status: "skipped",
          added: 0,
          modified: 0,
          removed: 0,
          auto_categorized: 0,
          skipped_non_business_transactions: 0,
          error:
            "This Plaid Item has no saved Business Checking or Business Savings accounts.",
        });
        continue;
      }

      const result = await syncSinglePlaidItem({
        item,
        allowedAccountIds: itemAllowedAccountIds,
      });

      results.push(result);
    }

    const totalAdded = results.reduce((sum, result) => sum + result.added, 0);
    const totalModified = results.reduce(
      (sum, result) => sum + result.modified,
      0,
    );
    const totalRemoved = results.reduce((sum, result) => sum + result.removed, 0);
    const autoCategorized = results.reduce(
      (sum, result) => sum + result.auto_categorized,
      0,
    );
    const skippedTransactions = results.reduce(
      (sum, result) => sum + result.skipped_non_business_transactions,
      0,
    );

    const syncedResults = results.filter((result) => result.status === "synced");
    const skippedResults = results.filter(
      (result) => result.status === "skipped",
    );
    const failedResults = results.filter((result) => result.status === "failed");
    const needsReauthorization = results.filter(
      (result) => result.needs_reauthorization,
    );

    if (!syncedResults.length) {
      return NextResponse.json(
        {
          ok: false,
          message: "Plaid transaction sync failed.",
          plaid_environment: currentPlaidEnvironment,
          results,
          first_error: needsReauthorization.length ? "The saved business connection needs authorization. Use Authorize Transactions before syncing again." : "No business connection completed a transaction sync.",
        },
        { status: needsReauthorization.length ? 409 : 502 },
      );
    }

    return NextResponse.json({
      ok: true,
      message:
        totalAdded + totalModified > 0
          ? "Business checking/savings transactions synced and auto-categorized successfully."
          : "Plaid transaction sync completed. No new business transactions were returned yet.",
      plaid_environment: currentPlaidEnvironment,
      incomplete_reconnect: connection.incompleteReconnect,
      items_requested: items.length,
      items_synced: syncedResults.length,
      items_skipped: skippedResults.length,
      items_failed: failedResults.length,
      items_needing_reauthorization: needsReauthorization.length,
      business_accounts_synced: allowedAccountIds.size,
      added: totalAdded,
      modified: totalModified,
      removed: totalRemoved,
      auto_categorized: autoCategorized,
      skipped_non_business_transactions: skippedTransactions,
      results,
    });
  } catch (error) {
    const message = getErrorMessage(error);

    console.error("Plaid transactions sync error:", message);

    return NextResponse.json(
      {
        error: message,
        plaid_environment: currentPlaidEnvironment,
      },
      { status: 500 },
    );
  }
}

function getRequestOrigin(request: NextRequest) {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host");
  const origin = request.headers.get("origin");

  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  if (origin) return origin;

  return request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
  const result = await POST(request);
  const payload = (await result.json().catch(() => ({}))) as {
    error?: string;
    first_error?: string;
    message?: string;
    added?: number;
    modified?: number;
    auto_categorized?: number;
    incomplete_reconnect?: boolean;
  };

  const redirectUrl = new URL(
    "/admin/financials/plaid",
    getRequestOrigin(request),
  );

  if (!result.ok) {
    redirectUrl.searchParams.set(
      "error",
      payload.error ||
        payload.first_error ||
        "Unable to sync Plaid transactions.",
    );
  } else {
    const summaryParts = [
      payload.message || "Plaid sync completed.",
      payload.incomplete_reconnect ? "Used the last verified business connection; newer reconnect requires review." : null,
      typeof payload.added === "number" ? `Added ${payload.added}.` : null,
      typeof payload.modified === "number"
        ? `Modified ${payload.modified}.`
        : null,
      typeof payload.auto_categorized === "number"
        ? `Auto-categorized ${payload.auto_categorized}.`
        : null,
    ].filter(Boolean);

    redirectUrl.searchParams.set("status", summaryParts.join(" "));
  }

  return NextResponse.redirect(redirectUrl);
}