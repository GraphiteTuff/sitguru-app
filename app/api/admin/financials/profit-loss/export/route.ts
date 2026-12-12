import { getProfitLossData, getExplicitReportWindow } from "@/lib/admin/financials/profit-loss-data";
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireFinanceAdminApi } from "@/lib/admin/financials/access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type BookingRow = Record<string, unknown>;
type ExpenseRow = Record<string, unknown>;
type PayoutRow = Record<string, unknown>;
type DisputeRow = Record<string, unknown>;
type StripeBalanceRow = Record<string, unknown>;
type BankTransactionRow = Record<string, unknown>;
type BookingPaymentRow = Record<string, unknown>;
type PlaidTransactionRow = Record<string, unknown>;

type SafeQueryResponse = {
  data: unknown;
  error: unknown;
};

type ExportFormat = "csv" | "excel" | "word" | "html" | "json";

type ExportRow = {
  section: string;
  line_item: string;
  accounting_account: string;
  quickbooks_account: string;
  source: string;
  source_count: number;
  amount: number;
  debit: number;
  credit: number;
  formatted_amount: string;
  statement_impact: "profit_loss" | "balance_sheet" | "cash_flow" | "memo";
  tax_treatment: string;
  reconciliation_status: "ready" | "needs_review" | "missing_source" | "memo";
  notes: string;
};

type UserAccess = {
  ok: boolean;
  userId?: string;
  email?: string;
  role?: string;
  reason?: string;
};

type ExportPayload = {
  rows: ExportRow[];
  generatedAt: string;
  startDate: string | null;
  endDate: string | null;
  summary: {
    totalRevenue: number;
    totalCostOfRevenue: number;
    grossProfit: number;
    totalOperatingExpenses: number;
    netIncome: number;
    stripeRows: number;
    bankRows: number;
    reconciliationReady: boolean;
  };
};

const EXPORT_COLUMNS: Array<keyof ExportRow> = [
  "section",
  "line_item",
  "accounting_account",
  "quickbooks_account",
  "source",
  "source_count",
  "amount",
  "debit",
  "credit",
  "formatted_amount",
  "statement_impact",
  "tax_treatment",
  "reconciliation_status",
  "notes",
];

function asTrimmedString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function toNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function money(value: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Math.abs(value || 0));

  return value < 0 ? `(${formatted})` : formatted;
}

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function htmlEscape(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function parseDate(value: unknown) {
  const text = asTrimmedString(value);
  if (!text) return null;

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getRowDate(row: Record<string, unknown>) {
  return (
    parseDate(row.created_at) ||
    parseDate(row.date) ||
    parseDate(row.transaction_date) ||
    parseDate(row.paid_at) ||
    parseDate(row.available_on) ||
    parseDate(row.posted_at)
  );
}

function rowInDateRange(row: Record<string, unknown>, startDate: string | null, endDate: string | null) {
  const rowDate = getRowDate(row);

  if (!rowDate) return true;

  if (startDate) {
    const start = new Date(`${startDate}T00:00:00.000Z`);
    if (rowDate < start) return false;
  }

  if (endDate) {
    const end = new Date(`${endDate}T23:59:59.999Z`);
    if (rowDate > end) return false;
  }

  return true;
}

function isActiveFinancialRow(row: Record<string, unknown>) {
  if (row.deleted_at || row.voided_at || row.archived_at) return false;
  if (row.is_deleted === true || row.is_void === true) return false;
  if (row.is_active === false) return false;
  return true;
}

async function requireFinanceAccess(): Promise<UserAccess> {
  const financeCheck = await requireFinanceAdminApi();

  if (!financeCheck.identity) {
    return { ok: false, reason: "Finance access required" };
  }

  return {
    ok: true,
    userId: financeCheck.identity.id,
    email: financeCheck.identity.email,
    role: financeCheck.identity.role,
  };
}

async function safeRows<T>(
  query: PromiseLike<SafeQueryResponse>,
  label: string,
): Promise<T[]> {
  try {
    const result = await query;

    if (result.error) {
      console.warn(`Profit and loss export query skipped for ${label}:`, result.error);
      return [];
    }

    return Array.isArray(result.data) ? (result.data as T[]) : [];
  } catch (error) {
    console.warn(`Profit and loss export query skipped for ${label}:`, error);
    return [];
  }
}

async function auditFinancialExport({
  access,
  format,
  rowCount,
  startDate,
  endDate,
  delivery,
}: {
  access: UserAccess;
  format: string;
  rowCount: number;
  startDate: string | null;
  endDate: string | null;
  delivery: "download" | "email";
}) {
  const headerStore = await headers();
  const metadata = {
    format,
    row_count: rowCount,
    start_date: startDate,
    end_date: endDate,
    delivery,
    ip:
      headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headerStore.get("x-real-ip") ||
      null,
    user_agent: headerStore.get("user-agent"),
  };

  const payload = {
    admin_user_id: access.userId || null,
    admin_email: access.email || null,
    action: delivery === "email" ? "email_profit_loss_export" : "download_profit_loss_export",
    resource_type: "profit_loss_statement",
    resource_id: "profit_loss_export",
    metadata,
  };

  try {
    const result = await supabaseAdmin.from("financial_audit_logs").insert(payload);
    if (!result.error) return;
  } catch {
    // Fall through to the more generic audit table.
  }

  try {
    await supabaseAdmin.from("admin_audit_logs").insert(payload);
  } catch {
    // Audit tables may not exist during local development; exports should not crash.
  }
}

function validReportDate(value: string | null) {
  if (value === null) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}
function validReportRange(startDate: string | null, endDate: string | null) {
  return validReportDate(startDate) && validReportDate(endDate) && (!startDate || !endDate || startDate <= endDate);
}

function buildExportRow(input: Omit<ExportRow, "debit" | "credit" | "formatted_amount">): ExportRow {
  const amount = Number.isFinite(input.amount) ? input.amount : 0;

  return {
    ...input,
    amount,
    debit: amount < 0 ? Math.abs(amount) : 0,
    credit: amount > 0 ? amount : 0,
    formatted_amount: money(amount),
  };
}

async function getProfitLossExportPayload({startDate,endDate}: {startDate: string|null;endDate: string|null}): Promise<ExportPayload> {
  const pnl = await getProfitLossData("all", getExplicitReportWindow(startDate,endDate));
  const {totals} = pnl;
  // Use the same categories and amounts as the visible statement. These are not posted journal entries.
  const rows: ExportRow[] = [
    ...pnl.revenueByCategory.map((row)=>buildExportRow({section:"Revenue",line_item:row.category,accounting_account:row.category,quickbooks_account:row.category,source:row.section,source_count:row.count,amount:row.amount,statement_impact:"profit_loss",tax_treatment:"Verify revenue classification",reconciliation_status:"needs_review",notes:"Provisional report category; reconcile processor records."})),
    ...pnl.expenseByCategory.map((row)=>buildExportRow({section:row.section,line_item:row.category,accounting_account:row.category,quickbooks_account:row.category,source:row.section,source_count:row.count,amount:-row.amount,statement_impact:"profit_loss",tax_treatment:"Verify deductibility and source overlap",reconciliation_status:"needs_review",notes:"Provisional report category; reconcile bank, manual and processor expenses."})),
    buildExportRow({section:"Summary",line_item:"Total Revenue",accounting_account:"",quickbooks_account:"",source:"Shared Profit & Loss",source_count:0,amount:totals.totalRevenue,statement_impact:"memo",tax_treatment:"Summary only",reconciliation_status:"memo",notes:"Do not post or add summary to detail."}),
    buildExportRow({section:"Summary",line_item:"Total Expenses",accounting_account:"",quickbooks_account:"",source:"Shared Profit & Loss",source_count:0,amount:-totals.totalExpenses,statement_impact:"memo",tax_treatment:"Summary only",reconciliation_status:"memo",notes:"Do not post or add summary to detail."}),
    buildExportRow({section:"Summary",line_item:"Net Income / Loss",accounting_account:"",quickbooks_account:"",source:"Shared Profit & Loss",source_count:0,amount:totals.netIncome,statement_impact:"memo",tax_treatment:"Summary only",reconciliation_status:"needs_review",notes:`Provisional; ${totals.needsReviewCount} bank transactions need review. Historical completeness and source overlaps not certified.`}),
  ];
  const costOfRevenue=pnl.expenseBySection.filter((row)=>row.section==="Cost of Services").reduce((sum,row)=>sum+row.amount,0);
  return { rows, generatedAt:new Date().toISOString(), startDate,endDate, summary:{
    totalRevenue:totals.totalRevenue,totalCostOfRevenue:costOfRevenue,grossProfit:totals.totalRevenue-costOfRevenue,totalOperatingExpenses:totals.totalExpenses-costOfRevenue,netIncome:totals.netIncome,stripeRows:totals.stripeRevenueCount+totals.stripeExpenseCount,bankRows:totals.totalBankTransactions,reconciliationReady:false,
  }};
}

function buildCsv(payload: ExportPayload) {
  const headers = EXPORT_COLUMNS.map((column) => column.replace(/_/g, " ").toUpperCase());

  const body = payload.rows.map((row) =>
    EXPORT_COLUMNS.map((column) => csvEscape(row[column])).join(","),
  );

  return [headers.map(csvEscape).join(","), ...body].join("\n");
}

function buildHtmlReport(payload: ExportPayload, mode: "word" | "excel" | "html") {
  const generatedAt = new Date(payload.generatedAt).toLocaleString("en-US");
  const period = payload.startDate || payload.endDate ? `${payload.startDate || "Start"} to ${payload.endDate || "Today"}` : "All available records";

  const rowsHtml = payload.rows
    .map((row) => {
      const tone = row.reconciliation_status === "ready" ? "ready" : row.reconciliation_status === "missing_source" ? "missing" : "review";

      return `
        <tr>
          <td>${htmlEscape(row.section)}</td>
          <td>${htmlEscape(row.line_item)}</td>
          <td>${htmlEscape(row.accounting_account)}</td>
          <td>${htmlEscape(row.quickbooks_account)}</td>
          <td>${htmlEscape(row.source)}</td>
          <td style="text-align:right;">${htmlEscape(row.source_count)}</td>
          <td style="text-align:right;">${htmlEscape(row.amount.toFixed(2))}</td>
          <td style="text-align:right;">${htmlEscape(row.debit.toFixed(2))}</td>
          <td style="text-align:right;">${htmlEscape(row.credit.toFixed(2))}</td>
          <td style="text-align:right;">${htmlEscape(row.formatted_amount)}</td>
          <td><span class="pill ${tone}">${htmlEscape(row.reconciliation_status.replace(/_/g, " "))}</span></td>
          <td>${htmlEscape(row.tax_treatment)}</td>
          <td>${htmlEscape(row.notes)}</td>
        </tr>
      `;
    })
    .join("");

  const isExcel = mode === "excel";

  return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>SitGuru Profit & Loss Statement</title>
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 32px;
            font-family: 'Plus Jakarta Sans', Arial, Helvetica, sans-serif;
            color: #0f172a;
            background: #f7fbf8;
          }
          .shell {
            max-width: 1280px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #d1fae5;
            border-radius: ${isExcel ? "0" : "28px"};
            overflow: hidden;
          }
          .hero {
            padding: 28px;
            background: linear-gradient(135deg, #ecfdf5, #ffffff 55%, #eff6ff);
            border-bottom: 1px solid #d1fae5;
          }
          .eyebrow {
            margin: 0 0 8px;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.22em;
            text-transform: uppercase;
            color: #047857;
          }
          h1 {
            margin: 0;
            font-size: 34px;
            line-height: 1.05;
            color: #0f172a;
          }
          .meta {
            margin: 10px 0 0;
            color: #475569;
            font-size: 13px;
            font-weight: 700;
          }
          .cards {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 12px;
            padding: 18px 28px;
            border-bottom: 1px solid #e2e8f0;
          }
          .card {
            border: 1px solid #d1fae5;
            border-radius: ${isExcel ? "0" : "18px"};
            background: #f8fafc;
            padding: 14px;
          }
          .card-label {
            margin: 0;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 0.16em;
            text-transform: uppercase;
            color: #047857;
          }
          .card-value {
            margin: 8px 0 0;
            font-size: 22px;
            font-weight: 900;
            color: #0f172a;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
          }
          th {
            position: sticky;
            top: 0;
            background: #064e3b;
            color: #ffffff;
            border: 1px solid #065f46;
            padding: 9px;
            text-align: left;
            font-size: 10px;
            letter-spacing: 0.08em;
            text-transform: uppercase;
          }
          td {
            border: 1px solid #e2e8f0;
            padding: 8px;
            vertical-align: top;
          }
          tr:nth-child(even) { background: #f8fafc; }
          .pill {
            display: inline-block;
            border-radius: 999px;
            padding: 3px 8px;
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
            white-space: nowrap;
          }
          .ready { background: #dcfce7; color: #166534; }
          .review { background: #fef3c7; color: #92400e; }
          .missing { background: #fee2e2; color: #991b1b; }
          .footer {
            padding: 18px 28px;
            color: #475569;
            font-size: 12px;
            line-height: 1.6;
            border-top: 1px solid #e2e8f0;
          }
          @media print {
            body { background: #ffffff; padding: 0; }
            .shell { border: none; border-radius: 0; }
            .hero { break-inside: avoid; }
            th { position: static; }
          }
        </style>
      </head>
      <body>
        <div class="shell">
          <section class="hero">
            <p class="eyebrow">SitGuru Admin / Financials / Profit & Loss</p>
            <h1>SitGuru Statement of Operations</h1>
            <p class="meta">Generated ${htmlEscape(generatedAt)} · Period: ${htmlEscape(period)} · CPA / QuickBooks readiness export</p>
          </section>

          <section class="cards">
            <div class="card"><p class="card-label">Revenue</p><p class="card-value">${htmlEscape(money(payload.summary.totalRevenue))}</p></div>
            <div class="card"><p class="card-label">Gross Profit</p><p class="card-value">${htmlEscape(money(payload.summary.grossProfit))}</p></div>
            <div class="card"><p class="card-label">Operating Expenses</p><p class="card-value">${htmlEscape(money(-payload.summary.totalOperatingExpenses))}</p></div>
            <div class="card"><p class="card-label">Net Income / Loss</p><p class="card-value">${htmlEscape(money(payload.summary.netIncome))}</p></div>
          </section>

          <table>
            <thead>
              <tr>
                <th>Section</th>
                <th>Line Item</th>
                <th>Accounting Account</th>
                <th>QuickBooks Account</th>
                <th>Source</th>
                <th>Rows</th>
                <th>Amount</th>
                <th>Debit</th>
                <th>Credit</th>
                <th>Formatted</th>
                <th>Status</th>
                <th>Tax Treatment</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>

          <section class="footer">
            <strong>Reconciliation note:</strong> Stripe payouts deposited into Navy Federal checking or savings are cash movements, not new revenue. Match Stripe payout records to bank deposits before final CPA handoff to avoid double-counting.
          </section>
        </div>
      </body>
    </html>
  `;
}

function responseWithFile({
  body,
  contentType,
  filename,
}: {
  body: string;
  contentType: string;
  filename: string;
}) {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function normalizeFormat(value: string | null): ExportFormat {
  const format = value?.trim().toLowerCase();

  if (format === "json") return "json";
  if (format === "word" || format === "doc") return "word";
  if (format === "excel" || format === "xls") return "excel";
  if (format === "html" || format === "print" || format === "pdf") return "html";

  return "csv";
}

function getDownloadBody(payload: ExportPayload, format: ExportFormat) {
  if (format === "json") {
    return {
      body: JSON.stringify(payload, null, 2),
      contentType: "application/json; charset=utf-8",
      extension: "json",
    };
  }

  if (format === "word") {
    return {
      body: buildHtmlReport(payload, "word"),
      contentType: "application/msword; charset=utf-8",
      extension: "doc",
    };
  }

  if (format === "excel") {
    return {
      body: buildHtmlReport(payload, "excel"),
      contentType: "application/vnd.ms-excel; charset=utf-8",
      extension: "xls",
    };
  }

  if (format === "html") {
    return {
      body: buildHtmlReport(payload, "html"),
      contentType: "text/html; charset=utf-8",
      extension: "html",
    };
  }

  return {
    body: buildCsv(payload),
    contentType: "text/csv; charset=utf-8",
    extension: "csv",
  };
}

async function sendEmailWithResend({
  to,
  subject,
  message,
  filename,
  body,
  contentType,
}: {
  to: string;
  subject: string;
  message: string;
  filename: string;
  body: string;
  contentType: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.FINANCIAL_EXPORT_FROM_EMAIL || process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    return {
      ok: false,
      status: 501,
      message:
        "Email delivery is not configured yet. Add RESEND_API_KEY and FINANCIAL_EXPORT_FROM_EMAIL to enable email attachments.",
    };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html: `<p>${htmlEscape(message).replace(/\n/g, "<br />")}</p>`,
      attachments: [
        {
          filename,
          content: Buffer.from(body, "utf8").toString("base64"),
          content_type: contentType.split(";")[0],
        },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    return {
      ok: false,
      status: response.status,
      message: text || "Email provider rejected the request.",
    };
  }

  return { ok: true, status: 200, message: "Profit & Loss export emailed successfully." };
}

export async function GET(req: NextRequest) {
  const access = await requireFinanceAccess();

  if (!access.ok) {
    return NextResponse.json(
      { ok: false, message: access.reason || "Finance access required." },
      { status: access.reason === "Not authenticated" ? 401 : 403 },
    );
  }

  const format = normalizeFormat(req.nextUrl.searchParams.get("format"));
  const startDate = req.nextUrl.searchParams.get("startDate") || null;
  const endDate = req.nextUrl.searchParams.get("endDate") || null;
  if (!validReportRange(startDate,endDate)) return NextResponse.json({ok:false,message:"Use valid YYYY-MM-DD dates and an ordered range."},{status:400});
  const payload = await getProfitLossExportPayload({ startDate, endDate });
  const date = new Date().toISOString().slice(0, 10);

  await auditFinancialExport({
    access,
    format,
    rowCount: payload.rows.length,
    startDate,
    endDate,
    delivery: "download",
  });

  if (format === "json") {
    return NextResponse.json({ ok: true, ...payload });
  }

  const file = getDownloadBody(payload, format);
  const filename = `sitguru-profit-loss-${date}.${file.extension}`;

  if (format === "html") {
    return new Response(file.body, {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return responseWithFile({
    body: file.body,
    contentType: file.contentType,
    filename,
  });
}

export async function POST(req: NextRequest) {
  const access = await requireFinanceAccess();

  if (!access.ok) {
    return NextResponse.json(
      { ok: false, message: access.reason || "Finance access required." },
      { status: access.reason === "Not authenticated" ? 401 : 403 },
    );
  }

  let json: Record<string, unknown> = {};

  try {
    json = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON body." }, { status: 400 });
  }

  const to = asTrimmedString(json.to);
  const format = normalizeFormat(asTrimmedString(json.format) || "pdf");
  const startDate = asTrimmedString(json.startDate) || null;
  const endDate = asTrimmedString(json.endDate) || null;

  if (!to || !to.includes("@")) {
    return NextResponse.json(
      { ok: false, message: "A valid recipient email address is required." },
      { status: 400 },
    );
  }

  if (!validReportRange(startDate,endDate)) return NextResponse.json({ok:false,message:"Use valid YYYY-MM-DD dates and an ordered range."},{status:400});
  const payload = await getProfitLossExportPayload({ startDate, endDate });
  const date = new Date().toISOString().slice(0, 10);
  const file = getDownloadBody(payload, format === "html" ? "word" : format);
  const filename = `sitguru-profit-loss-${date}.${file.extension}`;

  const emailResult = await sendEmailWithResend({
    to,
    subject: asTrimmedString(json.subject) || `SitGuru Profit & Loss Statement - ${date}`,
    message:
      asTrimmedString(json.message) ||
      "Attached is the SitGuru Profit & Loss statement export. Please review reconciliation notes before final CPA/tax use.",
    filename,
    body: file.body,
    contentType: file.contentType,
  });

  if (!emailResult.ok) {
    return NextResponse.json(
      {
        ok: false,
        message: emailResult.message,
        download_url: `/api/admin/financials/profit-loss/export?format=${format}&startDate=${startDate || ""}&endDate=${endDate || ""}`,
      },
      { status: emailResult.status },
    );
  }

  await auditFinancialExport({
    access,
    format,
    rowCount: payload.rows.length,
    startDate,
    endDate,
    delivery: "email",
  });

  return NextResponse.json({
    ok: true,
    message: emailResult.message,
    filename,
    rows: payload.rows.length,
  });
}
