import { getCashFlowData, getExplicitReportWindow } from "@/lib/admin/financials/cash-flow-data";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireFinanceAdminApi } from "@/lib/admin/financials/access";

export const dynamic = "force-dynamic";

type AnyRow = Record<string, unknown>;

type SafeQueryResponse = {
  data: unknown;
  error: unknown;
};

type AdminIdentity = {
  id: string;
  email: string;
  role: string;
  canAccessFinancials: boolean;
};

type CashFlowExportRow = {
  section: string;
  lineItem: string;
  accountingAccount: string;
  quickBooksAccount: string;
  source: string;
  sourceId: string;
  sourceCount: number;
  amount: number;
  debit: number;
  credit: number;
  formattedAmount: string;
  statementImpact: string;
  taxTreatment: string;
  reconciliationStatus: string;
  notes: string;
};

type CashFlowPackage = {
  rows: CashFlowExportRow[];
  totals: {
    operatingInflows: number;
    operatingOutflows: number;
    netOperatingCashFlow: number;
    investingCashFlow: number;
    financingCashFlow: number;
    netCashChange: number;
    beginningCash: number;
    endingCash: number;
  };
  metadata: {
    reportName: string;
    generatedAt: string;
    startDate: string | null;
    endDate: string | null;
    rowCount: number;
  };
};

function asTrimmedString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function toNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/[$,()]/g, "").trim();
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      return value.includes("(") && value.includes(")") ? -parsed : parsed;
    }
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toCentsAwareAmount(value: unknown) {
  const raw = toNumber(value);

  if (Math.abs(raw) >= 10000 && Number.isInteger(raw)) {
    return raw / 100;
  }

  return raw;
}

function money(value: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Math.abs(value || 0));

  return value < 0 ? `(${formatted})` : formatted;
}

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function htmlEscape(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function safeRows<T>(
  query: PromiseLike<SafeQueryResponse>,
  label: string,
): Promise<T[]> {
  try {
    const result = await query;

    if (result.error) {
      console.warn(`Cash flow export query skipped for ${label}:`, result.error);
      return [];
    }

    return Array.isArray(result.data) ? (result.data as T[]) : [];
  } catch (error) {
    console.warn(`Cash flow export query skipped for ${label}:`, error);
    return [];
  }
}

async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const financeCheck = await requireFinanceAdminApi();

  if (!financeCheck.identity) return null;

  return {
    id: financeCheck.identity.id,
    email: financeCheck.identity.email,
    role: financeCheck.identity.role,
    canAccessFinancials: true,
  };
}

async function requireFinancialAdmin() {
  const identity = await getAdminIdentity();

  if (!identity?.canAccessFinancials) {
    return null;
  }

  return identity;
}

async function writeFinancialAuditLog({
  actor,
  action,
  metadata,
}: {
  actor: AdminIdentity;
  action: string;
  metadata?: Record<string, unknown>;
}) {
  const payload = {
    actor_id: actor.id,
    actor_email: actor.email,
    actor_role: actor.role,
    action,
    area: "financials.cash_flow.export",
    target_type: "cash_flow_statement",
    target_id: null,
    metadata: metadata || {},
    created_at: new Date().toISOString(),
  };

  try {
    const { error } = await supabaseAdmin
      .from("financial_audit_logs")
      .insert(payload);

    if (!error) return;
  } catch {
    // Keep export from failing if audit table has not been created yet.
  }

  try {
    await supabaseAdmin.from("admin_audit_logs").insert(payload);
  } catch (error) {
    console.warn("Cash flow export audit log skipped:", error);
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

function addRow(
  rows: CashFlowExportRow[],
  input: Omit<CashFlowExportRow, "formattedAmount" | "debit" | "credit">,
) {
  const debit = input.amount > 0 ? input.amount : 0;
  const credit = input.amount < 0 ? Math.abs(input.amount) : 0;

  rows.push({
    ...input,
    debit,
    credit,
    formattedAmount: money(input.amount),
  });
}

async function getCashFlowPackage({startDate,endDate}: {startDate: string|null;endDate: string|null}): Promise<CashFlowPackage> {
  const data = await getCashFlowData("all",getExplicitReportWindow(startDate,endDate));
  const {totals}=data;
  const rows: CashFlowExportRow[]=[];
  for (const line of [...data.operatingLines,...data.investingLines,...data.financingLines,...data.transferLines,...data.cashPositionLines]) {
    const memo = line.isSaved || line.section === "cash_position" || line.section === "transfers" || line.id === "core-stripe-payout-deposits";
    addRow(rows,{section:line.section.replaceAll("_"," "),lineItem:line.label,accountingAccount:line.label,quickBooksAccount:line.label,source:line.source,sourceId:line.dbId||"",sourceCount:line.isSaved?1:0,amount:line.amount,statementImpact:memo?"Memo / detail":"Cash flow",taxTreatment:"Provisional; verify classification",reconciliationStatus:"Needs review",notes:line.notes+(memo?" — informational detail; do not add to cash movement totals.":"")});
  }
  return {rows,totals:{operatingInflows:totals.operatingCashIn,operatingOutflows:totals.operatingCashOut+totals.manualExpenses+totals.growthReferralCashOut,netOperatingCashFlow:totals.netOperatingCash,investingCashFlow:totals.netInvestingCash,financingCashFlow:totals.netFinancingCash,netCashChange:totals.netChangeInCash,beginningCash:totals.beginningCash,endingCash:totals.endingCash},metadata:{reportName:"SitGuru Cash Flow — Provisional operational report",generatedAt:new Date().toISOString(),startDate,endDate,rowCount:rows.length}};
}

function getExportHeaders() {
  return [
    "Section",
    "Line Item",
    "Accounting Account",
    "QuickBooks Account",
    "Source",
    "Source ID",
    "Source Count",
    "Amount",
    "Debit",
    "Credit",
    "Formatted Amount",
    "Statement Impact",
    "Tax Treatment",
    "Reconciliation Status",
    "Notes",
  ];
}

function rowToArray(row: CashFlowExportRow) {
  return [
    row.section,
    row.lineItem,
    row.accountingAccount,
    row.quickBooksAccount,
    row.source,
    row.sourceId,
    row.sourceCount,
    row.amount.toFixed(2),
    row.debit.toFixed(2),
    row.credit.toFixed(2),
    row.formattedAmount,
    row.statementImpact,
    row.taxTreatment,
    row.reconciliationStatus,
    row.notes,
  ];
}

function buildCsv(pkg: CashFlowPackage) {
  const rows = [
    ["Report", pkg.metadata.reportName],
    ["Generated At", pkg.metadata.generatedAt],
    ["Start Date", pkg.metadata.startDate || "All"],
    ["End Date", pkg.metadata.endDate || "All"],
    [],
    getExportHeaders(),
    ...pkg.rows.map(rowToArray),
    [],
    ["Summary"],
    ["Operating Inflows", pkg.totals.operatingInflows.toFixed(2)],
    ["Operating Outflows", pkg.totals.operatingOutflows.toFixed(2)],
    ["Net Operating Cash Flow", pkg.totals.netOperatingCashFlow.toFixed(2)],
    ["Investing Cash Flow", pkg.totals.investingCashFlow.toFixed(2)],
    ["Financing Cash Flow", pkg.totals.financingCashFlow.toFixed(2)],
    ["Net Change in Cash", pkg.totals.netCashChange.toFixed(2)],
  ];

  return rows.map((row) => row.map(csvEscape).join(",")).join("\n");
}

function buildHtml(pkg: CashFlowPackage, mode: "html" | "excel" | "word" = "html") {
  const title = htmlEscape(pkg.metadata.reportName);
  const generatedAt = htmlEscape(pkg.metadata.generatedAt);
  const period = htmlEscape(
    `${pkg.metadata.startDate || "All"} through ${pkg.metadata.endDate || "All"}`,
  );

  const tableRows = pkg.rows
    .map(
      (row) => `
        <tr>
          <td>${htmlEscape(row.section)}</td>
          <td><strong>${htmlEscape(row.lineItem)}</strong></td>
          <td>${htmlEscape(row.accountingAccount)}</td>
          <td>${htmlEscape(row.quickBooksAccount)}</td>
          <td>${htmlEscape(row.source)}</td>
          <td>${htmlEscape(row.sourceCount)}</td>
          <td class="amount">${htmlEscape(row.formattedAmount)}</td>
          <td>${htmlEscape(row.reconciliationStatus)}</td>
          <td>${htmlEscape(row.notes)}</td>
        </tr>
      `,
    )
    .join("");

  const printScript = mode === "html" ? "<script>window.print?.();</script>" : "";

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      background: #f7fbf8;
      color: #0f172a;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .page {
      max-width: 1240px;
      margin: 0 auto;
      padding: 32px;
    }
    .hero {
      border: 1px solid #d1fae5;
      background: #ffffff;
      border-radius: 28px;
      padding: 28px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    .eyebrow {
      color: #047857;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.22em;
      text-transform: uppercase;
    }
    h1 {
      margin: 10px 0 6px;
      font-size: 36px;
      line-height: 1;
    }
    .meta {
      color: #64748b;
      font-size: 14px;
      font-weight: 600;
      line-height: 1.6;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin-top: 18px;
    }
    .card {
      border: 1px solid #d1fae5;
      background: #ecfdf5;
      border-radius: 18px;
      padding: 16px;
    }
    .card p {
      margin: 0;
    }
    .card .label {
      color: #047857;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.16em;
      text-transform: uppercase;
    }
    .card .value {
      margin-top: 8px;
      font-size: 22px;
      font-weight: 900;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 24px;
      overflow: hidden;
      border-radius: 18px;
      background: #ffffff;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      font-size: 11px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      text-align: left;
      padding: 12px;
    }
    td {
      border-top: 1px solid #e2e8f0;
      color: #334155;
      font-size: 12px;
      line-height: 1.45;
      padding: 12px;
      vertical-align: top;
    }
    .amount {
      text-align: right;
      font-weight: 900;
      color: #0f172a;
      white-space: nowrap;
    }
    @media print {
      body {
        background: white;
      }
      .page {
        max-width: none;
        padding: 0;
      }
      .hero {
        box-shadow: none;
      }
    }
  </style>
</head>
<body>
  <div class="page">
    <section class="hero">
      <p class="eyebrow">SitGuru Financial Export</p>
      <h1>${title}</h1>
      <p class="meta">Period: ${period}<br />Generated: ${generatedAt}</p>
      <div class="summary">
        <div class="card">
          <p class="label">Operating Inflows</p>
          <p class="value">${htmlEscape(money(pkg.totals.operatingInflows))}</p>
        </div>
        <div class="card">
          <p class="label">Operating Outflows</p>
          <p class="value">${htmlEscape(money(-pkg.totals.operatingOutflows))}</p>
        </div>
        <div class="card">
          <p class="label">Net Operating Cash</p>
          <p class="value">${htmlEscape(money(pkg.totals.netOperatingCashFlow))}</p>
        </div>
        <div class="card">
          <p class="label">Net Change in Cash</p>
          <p class="value">${htmlEscape(money(pkg.totals.netCashChange))}</p>
        </div>
      </div>
    </section>

    <table>
      <thead>
        <tr>
          <th>Section</th>
          <th>Line Item</th>
          <th>Accounting Account</th>
          <th>QuickBooks Account</th>
          <th>Source</th>
          <th>Count</th>
          <th>Amount</th>
          <th>Reconciliation</th>
          <th>Notes</th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>
  ${printScript}
</body>
</html>`;
}

function getContentType(format: string) {
  if (format === "csv") return "text/csv; charset=utf-8";
  if (format === "excel") return "application/vnd.ms-excel; charset=utf-8";
  if (format === "word") return "application/msword; charset=utf-8";
  return "text/html; charset=utf-8";
}

function getFileExtension(format: string) {
  if (format === "csv") return "csv";
  if (format === "excel") return "xls";
  if (format === "word") return "doc";
  return "html";
}

function normalizeFormat(format: string | null) {
  const normalized = (format || "csv").trim().toLowerCase();

  if (["csv", "excel", "xls", "xlsx"].includes(normalized)) {
    return normalized === "csv" ? "csv" : "excel";
  }

  if (["word", "doc", "docx"].includes(normalized)) return "word";
  if (["pdf", "print", "html"].includes(normalized)) return "html";

  return "csv";
}

function buildExportBody(pkg: CashFlowPackage, format: string) {
  if (format === "csv") return buildCsv(pkg);
  if (format === "excel") return buildHtml(pkg, "excel");
  if (format === "word") return buildHtml(pkg, "word");
  return buildHtml(pkg, "html");
}

function getFilename(format: string, startDate: string | null, endDate: string | null) {
  const period = [startDate, endDate].filter(Boolean).join("_to_") || "all";
  return `sitguru-cash-flow-${period}.${getFileExtension(format)}`;
}

async function sendWithResend({
  to,
  subject,
  message,
  attachmentBody,
  filename,
  contentType,
}: {
  to: string;
  subject: string;
  message: string;
  attachmentBody: string;
  filename: string;
  contentType: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.FINANCIAL_EXPORT_FROM_EMAIL ||
    process.env.RESEND_FROM_EMAIL ||
    "SitGuru Finance <finance@sitguru.com>";

  if (!apiKey) {
    return {
      ok: false,
      configured: false,
      message:
        "RESEND_API_KEY is not configured. Download URL is available instead.",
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
      to,
      subject,
      html: `<p>${htmlEscape(message).replace(/\n/g, "<br />")}</p>`,
      attachments: [
        {
          filename,
          content: Buffer.from(attachmentBody).toString("base64"),
          content_type: contentType.split(";")[0],
        },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    return {
      ok: false,
      configured: true,
      message: text || "Unable to send email.",
    };
  }

  return {
    ok: true,
    configured: true,
    message: "Cash Flow export email sent.",
  };
}

export async function GET(request: Request) {
  const actor = await requireFinancialAdmin();

  if (!actor) {
    return NextResponse.json(
      { ok: false, message: "Not authorized to export cash flow statements." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const format = normalizeFormat(url.searchParams.get("format"));
  const startDate = url.searchParams.get("startDate");
  const endDate = url.searchParams.get("endDate");

  if (!validReportRange(startDate,endDate)) return NextResponse.json({ok:false,message:"Use valid YYYY-MM-DD dates and an ordered range."},{status:400});
  const pkg = await getCashFlowPackage({ startDate, endDate });
  const body = buildExportBody(pkg, format);
  const filename = getFilename(format, startDate, endDate);
  const contentType = getContentType(format);

  await writeFinancialAuditLog({
    actor,
    action: "export_cash_flow_statement",
    metadata: {
      format,
      startDate,
      endDate,
      filename,
      rowCount: pkg.rows.length,
      delivery: "download",
    },
  });

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  const actor = await requireFinancialAdmin();

  if (!actor) {
    return NextResponse.json(
      { ok: false, message: "Not authorized to email cash flow statements." },
      { status: 403 },
    );
  }

  let body: AnyRow = {};

  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const to = asTrimmedString(body.to);
  const format = normalizeFormat(asTrimmedString(body.format) || "excel");
  const startDate = asTrimmedString(body.startDate) || null;
  const endDate = asTrimmedString(body.endDate) || null;
  const subject =
    asTrimmedString(body.subject) || "SitGuru Cash Flow Statement";
  const message =
    asTrimmedString(body.message) ||
    "Attached is the SitGuru Cash Flow Statement for review.";

  if (!to || !to.includes("@")) {
    return NextResponse.json(
      { ok: false, message: "A valid recipient email is required." },
      { status: 400 },
    );
  }

  if (!validReportRange(startDate,endDate)) return NextResponse.json({ok:false,message:"Use valid YYYY-MM-DD dates and an ordered range."},{status:400});
  const pkg = await getCashFlowPackage({ startDate, endDate });
  const attachmentBody = buildExportBody(pkg, format);
  const filename = getFilename(format, startDate, endDate);
  const contentType = getContentType(format);

  const emailResult = await sendWithResend({
    to,
    subject,
    message,
    attachmentBody,
    filename,
    contentType,
  });

  await writeFinancialAuditLog({
    actor,
    action: "email_cash_flow_statement",
    metadata: {
      format,
      startDate,
      endDate,
      filename,
      rowCount: pkg.rows.length,
      delivery: "email",
      recipient: to,
      emailConfigured: emailResult.configured,
      emailOk: emailResult.ok,
    },
  });

  if (!emailResult.ok) {
    const searchParams = new URLSearchParams({
      format,
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    });

    return NextResponse.json(
      {
        ok: false,
        message: emailResult.message,
        downloadUrl: `/api/admin/financials/cash-flow/export?${searchParams.toString()}`,
      },
      { status: emailResult.configured ? 502 : 200 },
    );
  }

  return NextResponse.json({
    ok: true,
    message: emailResult.message,
    filename,
    rowCount: pkg.rows.length,
  });
}
