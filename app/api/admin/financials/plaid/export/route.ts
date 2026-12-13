import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireFinanceAdminApi } from "@/lib/admin/financials/access";
import { getPlaidEnvironment } from "@/lib/plaid";
import { selectBusinessConnection } from "@/lib/admin/financials/business-connection";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AnyRow = Record<string, unknown>;

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export async function GET(request: NextRequest) {
  const financeCheck = await requireFinanceAdminApi();

  if (!financeCheck.identity) {
    return financeCheck.response;
  }

  const filter = String(request.nextUrl.searchParams.get("filter") || "all")
    .trim()
    .toLowerCase();
  const plaidEnvironment = getPlaidEnvironment();

  const { data: accountRows, error: accountError } = await supabaseAdmin
    .from("admin_plaid_accounts")
    .select("account_id,item_id,name,official_name,subtype,mask,plaid_environment,iso_currency_code,is_business_account")
    .eq("plaid_environment", plaidEnvironment);

  if (accountError) {
    return NextResponse.json(
      { error: `Unable to load accounts: ${accountError.message}` },
      { status: 500 },
    );
  }

  const itemResult=await supabaseAdmin.from("admin_plaid_items").select("item_id,plaid_environment,created_at").eq("plaid_environment",plaidEnvironment);
  if(itemResult.error)return NextResponse.json({error:"Unable to load saved connection."},{status:500});
  const connection=selectBusinessConnection(itemResult.data||[],accountRows||[],plaidEnvironment);
  const accounts=connection.activeAccounts;

  const accountIds = accounts
    .map((account) => String(account.account_id || ""))
    .filter(Boolean);

  if (!accountIds.length) {
    return NextResponse.json(
      { error: "No business checking/savings accounts found." },
      { status: 404 },
    );
  }

  const accountLabelById = new Map(
    accounts.map((account) => [
      String(account.account_id),
      `${account.name || account.official_name || "Account"}${
        account.mask ? ` •••• ${account.mask}` : ""
      }`,
    ]),
  );

  const { data: transactionRows, error: transactionError,count } = await supabaseAdmin
    .from("admin_plaid_transactions")
    .select(
      "date, name, merchant_name, amount, iso_currency_code, pending, payment_channel, sitguru_category, sitguru_category_type, sitguru_report_section, review_status, manually_categorized, is_excluded_from_reports, sitguru_notes, account_id, transaction_id", {count:"exact"}
    )
    .in("account_id", accountIds)
    .eq("item_id",connection.activeItem!.item_id)
    .eq("iso_currency_code","USD")
    .is("removed_at", null)
    .order("date", { ascending: false })
    .order("transaction_id",{ascending:true})
    .limit(1000);

  if (transactionError) {
    return NextResponse.json(
      { error: `Unable to load transactions: ${transactionError.message}` },
      { status: 500 },
    );
  }

  if((count||0)>(transactionRows||[]).length)return NextResponse.json({error:"Export exceeds the 1,000-row safe limit. No partial CSV generated."},{status:422});
  let rows = (transactionRows || []) as AnyRow[];

  if (filter === "needs_review") {
    rows = rows.filter((row) => {
      const review = String(row.review_status || "").toLowerCase();
      const category = String(row.sitguru_category || "").toLowerCase();
      return (
        review === "needs_review" ||
        !category ||
        category === "uncategorized"
      );
    });
  } else if(filter==="auto_categorized"){rows=rows.filter(row=>row.review_status==="auto_categorized");
  } else if(filter==="manual"){rows=rows.filter(row=>row.manually_categorized===true);
  } else if(filter==="pending"){rows=rows.filter(row=>Boolean(row.pending));
  } else if(filter==="posted"){rows=rows.filter(row=>!row.pending);
  } else if (filter === "income") {
    rows = rows.filter(
      (row) =>
        String(row.sitguru_category_type || "").toLowerCase() === "income",
    );
  } else if (filter === "expenses") {
    rows = rows.filter(
      (row) =>
        String(row.sitguru_category_type || "").toLowerCase() === "expense",
    );
  } else if (filter === "transfers") {
    rows = rows.filter(
      (row) =>
        String(row.sitguru_category_type || "").toLowerCase() === "transfer",
    );
  }

  const header = [
    "date",
    "account",
    "description",
    "merchant",
    "amount",
    "currency",
    "pending",
    "payment_channel",
    "sitguru_category",
    "sitguru_category_type",
    "sitguru_report_section",
    "review_status",
    "manually_categorized",
    "excluded_from_reports",
    "notes",
    "transaction_id",
  ];

  const lines = [
    header.join(","),
    ...rows.map((row) =>
      [
        row.date,
        accountLabelById.get(String(row.account_id)) || row.account_id,
        row.name,
        row.merchant_name,
        row.amount,
        row.iso_currency_code || "USD",
        row.pending ? "true" : "false",
        row.payment_channel,
        row.sitguru_category,
        row.sitguru_category_type,
        row.sitguru_report_section,
        row.review_status,
        row.manually_categorized ? "true" : "false",
        row.is_excluded_from_reports ? "true" : "false",
        row.sitguru_notes,
        row.transaction_id,
      ]
        .map(csvEscape)
        .join(","),
    ),
  ];

  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sitguru-plaid-transactions-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
