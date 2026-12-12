import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireFinanceAdminApi } from "@/lib/admin/financials/access";
import { getBalanceSheetData } from "@/lib/admin/financials/balance-sheet-data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Row = Record<string, unknown>;
type BalanceSection = "assets" | "liabilities" | "equity";
type ExportFormat = "csv" | "excel" | "word" | "html" | "print" | "pdf";

type AdminIdentity = {
  id: string;
  email: string;
  role: string;
  canAccessFinancials: boolean;
};

type BalanceSheetLine = {
  section: BalanceSection;
  lineItem: string;
  accountingAccount: string;
  quickBooksAccount: string;
  source: string;
  sourceId?: string | null;
  sourceCount: number;
  amount: number;
  statementImpact: "Balance Sheet";
  taxTreatment: string;
  reconciliationStatus: string;
  notes: string;
};

type BalanceSheetExportPayload = {
  generatedAt: string;
  periodLabel: string;
  startDate: string | null;
  endDate: string | null;
  totals: {
    assets: number;
    liabilities: number;
    equity: number;
    liabilitiesAndEquity: number;
    difference: number;
    isBalanced: boolean;
  };
  lines: BalanceSheetLine[];
  readiness: {
    label: string;
    status: "ready" | "needs_review" | "missing";
    detail: string;
  }[];
};

const BALANCE_SHEET_EXPORT_COLUMNS = [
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

function asTrimmedString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function formatCurrency(value: number) {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Math.abs(value || 0));

  return value < 0 ? `(${formatted})` : formatted;
}

function escapeCsv(value: unknown) {
  const stringValue = String(value ?? "");
  if (/[",\n\r]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function normalizeDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function getPeriodLabel(startDate: string | null, endDate: string | null) {
  if (startDate && endDate) return `${startDate} to ${endDate}`;
  if (startDate) return `From ${startDate}`;
  if (endDate) return `Through ${endDate}`;
  return "All available records";
}

function getClientIp(request: NextRequest) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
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
    area: "financials.balance_sheet.export",
    target_type: "balance_sheet_export",
    target_id: null,
    metadata: metadata || {},
    created_at: new Date().toISOString(),
  };

  try {
    const { error } = await supabaseAdmin.from("financial_audit_logs").insert(payload);
    if (!error) return;
  } catch {
    // Audit tables may not exist during setup. Exports should still work.
  }

  try {
    await supabaseAdmin.from("admin_audit_logs").insert(payload);
  } catch (error) {
    console.warn("Balance sheet export audit log skipped:", error);
  }
}

async function getBalanceSheetPayload(): Promise<BalanceSheetExportPayload> {
  const balance = await getBalanceSheetData();
  const lines: BalanceSheetLine[] = [
    ...balance.currentAssets, ...balance.nonCurrentAssets,
    ...balance.currentLiabilities, ...balance.longTermLiabilities, ...balance.equityLines,
  ].map((line) => ({
    section: line.section.endsWith("assets") ? "assets" : line.section.endsWith("liabilities") ? "liabilities" : "equity",
    lineItem: line.label,
    accountingAccount: line.label,
    quickBooksAccount: line.label,
    source: line.source,
    sourceId: line.dbId || null,
    sourceCount: line.isSaved ? 1 : 0,
    amount: line.amount,
    statementImpact: "Balance Sheet",
    taxTreatment: "Provisional classification; verify with accountant.",
    reconciliationStatus: "Not certified as reconciled",
    notes: line.notes,
  }));
  return {
    generatedAt: new Date().toISOString(),
    periodLabel: "Current provisional snapshot (not historical)",
    startDate: null,
    endDate: null,
    totals: {
      assets: balance.totals.totalAssets,
      liabilities: balance.totals.totalLiabilities,
      equity: balance.totals.totalEquity,
      liabilitiesAndEquity: balance.totals.liabilitiesPlusEquity,
      difference: balance.totals.balanceDifference,
      isBalanced: balance.totals.isBalanced,
    },
    lines,
    readiness: balance.readinessItems,
  };
}

function formatSection(section: BalanceSection) {
  if (section === "assets") return "Assets";
  if (section === "liabilities") return "Liabilities";
  return "Equity";
}

function lineToExportRow(line: BalanceSheetLine) {
  const signedDebit = line.section === "assets" ? line.amount : -line.amount;
  const debit = Math.max(0, signedDebit);
  const credit = Math.max(0, -signedDebit);

  return [
    formatSection(line.section),
    line.lineItem,
    line.accountingAccount,
    line.quickBooksAccount,
    line.source,
    line.sourceId || "",
    line.sourceCount,
    line.amount.toFixed(2),
    debit.toFixed(2),
    credit.toFixed(2),
    formatCurrency(line.amount),
    line.statementImpact,
    line.taxTreatment,
    line.reconciliationStatus,
    line.notes,
  ];
}

function buildCsv(payload: BalanceSheetExportPayload) {
  const summaryRows = [
    ["SitGuru Balance Sheet - PROVISIONAL"],
    ["Period", payload.periodLabel],
    ["Generated At", payload.generatedAt],
    ["Total Assets", payload.totals.assets.toFixed(2)],
    ["Total Liabilities", payload.totals.liabilities.toFixed(2)],
    ["Total Equity", payload.totals.equity.toFixed(2)],
    ["Liabilities + Equity", payload.totals.liabilitiesAndEquity.toFixed(2)],
    ["Difference", payload.totals.difference.toFixed(2)],
    [],
  ];

  const csvRows = [
    ...summaryRows,
    BALANCE_SHEET_EXPORT_COLUMNS,
    ...payload.lines.map(lineToExportRow),
    [],
    ["Readiness Check", "Status", "Detail"],
    ...payload.readiness.map((item) => [item.label, item.status, item.detail]),
  ];

  return csvRows.map((row) => row.map(escapeCsv).join(",")).join("\n");
}

function buildHtml(payload: BalanceSheetExportPayload, mode: "excel" | "word" | "html") {
  const title = "SitGuru Balance Sheet - Provisional";
  const extensionLabel = mode === "excel" ? "CPA Workbook" : mode === "word" ? "Report Document" : "Printable View";

  const groupedSections: BalanceSection[] = ["assets", "liabilities", "equity"];

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', Arial, Helvetica, sans-serif; margin: 32px; color: #0f172a; background: #f7fbf8; }
    .page { max-width: 1180px; margin: 0 auto; background: #fff; border: 1px solid #bbf7d0; border-radius: 24px; padding: 28px; }
    .eyebrow { color: #047857; font-size: 11px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
    h1 { margin: 10px 0 8px; font-size: 38px; line-height: 1; color: #16392b; }
    p { color: #475569; }
    .summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin: 24px 0; }
    .card { border: 1px solid #d1fae5; background: #ecfdf5; border-radius: 16px; padding: 14px; }
    .card.blue { border-color: #bae6fd; background: #f0f9ff; }
    .card.purple { border-color: #ddd6fe; background: #f5f3ff; }
    .card.red { border-color: #fecdd3; background: #fff1f2; }
    .label { font-size: 11px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #475569; }
    .value { margin-top: 8px; font-size: 24px; font-weight: 900; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 18px; background: #fff; }
    th { text-align: left; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px; }
    td { border: 1px solid #e2e8f0; padding: 10px; font-size: 13px; vertical-align: top; }
    .section { background: #ecfdf5; color: #047857; font-weight: 900; text-transform: uppercase; letter-spacing: .12em; }
    .amount { text-align: right; font-weight: 800; white-space: nowrap; }
    .ready { color: #047857; font-weight: 800; }
    .review { color: #b45309; font-weight: 800; }
    .missing { color: #be123c; font-weight: 800; }
    @media print { body { background: #fff; margin: 0; } .page { border: none; border-radius: 0; } }
  </style>
</head>
<body>
  <main class="page">
    <div class="eyebrow">Admin / Financials / Balance Sheet / ${escapeHtml(extensionLabel)}</div>
    <h1>${escapeHtml(title)}</h1>
    <p>Period: ${escapeHtml(payload.periodLabel)} · Generated: ${escapeHtml(payload.generatedAt)}</p>

    <section class="summary">
      <div class="card"><div class="label">Total Assets</div><div class="value">${escapeHtml(formatCurrency(payload.totals.assets))}</div></div>
      <div class="card blue"><div class="label">Total Liabilities</div><div class="value">${escapeHtml(formatCurrency(payload.totals.liabilities))}</div></div>
      <div class="card purple"><div class="label">Total Equity</div><div class="value">${escapeHtml(formatCurrency(payload.totals.equity))}</div></div>
      <div class="card ${payload.totals.isBalanced ? "" : "red"}"><div class="label">Difference</div><div class="value">${escapeHtml(formatCurrency(payload.totals.difference))}</div></div>
    </section>

    <table>
      <thead>
        <tr>
          <th>Line Item</th>
          <th>Account</th>
          <th>Source</th>
          <th>Reconciliation</th>
          <th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${groupedSections
          .map((section) => {
            const sectionLines = payload.lines.filter((line) => line.section === section);
            const total = sectionLines.reduce((sum, line) => sum + line.amount, 0);
            return `
              <tr><td class="section" colspan="5">${escapeHtml(formatSection(section))}</td></tr>
              ${sectionLines
                .map(
                  (line) => `<tr>
                    <td><strong>${escapeHtml(line.lineItem)}</strong><br /><small>${escapeHtml(line.notes)}</small></td>
                    <td>${escapeHtml(line.quickBooksAccount)}<br /><small>${escapeHtml(line.taxTreatment)}</small></td>
                    <td>${escapeHtml(line.source)} (${line.sourceCount})</td>
                    <td>${escapeHtml(line.reconciliationStatus)}</td>
                    <td class="amount">${escapeHtml(formatCurrency(line.amount))}</td>
                  </tr>`,
                )
                .join("")}
              <tr><td colspan="4"><strong>Total ${escapeHtml(formatSection(section))}</strong></td><td class="amount"><strong>${escapeHtml(formatCurrency(total))}</strong></td></tr>
            `;
          })
          .join("")}
      </tbody>
    </table>

    <h2>CPA / QuickBooks Readiness</h2>
    <table>
      <thead><tr><th>Check</th><th>Status</th><th>Detail</th></tr></thead>
      <tbody>
        ${payload.readiness
          .map((item) => `<tr>
            <td>${escapeHtml(item.label)}</td>
            <td class="${item.status === "ready" ? "ready" : item.status === "missing" ? "missing" : "review"}">${escapeHtml(item.status.replace("_", " "))}</td>
            <td>${escapeHtml(item.detail)}</td>
          </tr>`)
          .join("")}
      </tbody>
    </table>
  </main>
</body>
</html>`;
}

function getContentType(format: ExportFormat) {
  if (format === "csv") return "text/csv; charset=utf-8";
  if (format === "excel") return "application/vnd.ms-excel; charset=utf-8";
  if (format === "word") return "application/msword; charset=utf-8";
  return "text/html; charset=utf-8";
}

function getExtension(format: ExportFormat) {
  if (format === "csv") return "csv";
  if (format === "excel") return "xls";
  if (format === "word") return "doc";
  return "html";
}

function normalizeFormat(value: string | null): ExportFormat {
  const format = (value || "csv").toLowerCase();
  if (["csv", "excel", "word", "html", "print", "pdf"].includes(format)) {
    return format as ExportFormat;
  }
  return "csv";
}

function buildExportBody(payload: BalanceSheetExportPayload, format: ExportFormat) {
  if (format === "csv") return buildCsv(payload);
  if (format === "excel") return buildHtml(payload, "excel");
  if (format === "word") return buildHtml(payload, "word");
  return buildHtml(payload, "html");
}

async function sendWithResend({
  to,
  subject,
  html,
  filename,
  content,
}: {
  to: string;
  subject: string;
  html: string;
  filename: string;
  content: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.FINANCIAL_EXPORT_FROM_EMAIL ||
    process.env.RESEND_FROM_EMAIL ||
    "SitGuru Financials <financials@sitguru.com>";

  if (!apiKey) {
    return {
      ok: false,
      message: "RESEND_API_KEY is not configured. Use the returned downloadUrl instead.",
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
      html,
      attachments: [
        {
          filename,
          content: Buffer.from(content).toString("base64"),
        },
      ],
    }),
  });

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      ok: false,
      message:
        asTrimmedString((json as Row).message) ||
        "Unable to send the Balance Sheet email attachment.",
    };
  }

  return { ok: true, message: "Balance Sheet email attachment sent." };
}

export async function GET(request: NextRequest) {
  const actor = await requireFinancialAdmin();

  if (!actor) {
    return NextResponse.json(
      { ok: false, message: "Financial admin access is required." },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(request.url);
  const format = normalizeFormat(searchParams.get("format"));
  const startDate = normalizeDate(searchParams.get("startDate"));
  const endDate = normalizeDate(searchParams.get("endDate"));

  if (startDate || endDate) return NextResponse.json({ ok: false, message: "Historical balance sheet exports require a reconciled as-of ledger; download the current snapshot without a date filter." }, { status: 400 });
  const payload = await getBalanceSheetPayload();
  const body = buildExportBody(payload, format);
  const extension = getExtension(format);
  const filename = `sitguru-balance-sheet-${payload.periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}.${extension}`;

  await writeFinancialAuditLog({
    actor,
    action: "export_balance_sheet",
    metadata: {
      format,
      filename,
      startDate,
      endDate,
      rowCount: payload.lines.length,
      ip: getClientIp(request),
      userAgent: request.headers.get("user-agent") || "unknown",
    },
  });

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": getContentType(format),
      "Content-Disposition": `${format === "html" || format === "print" || format === "pdf" ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: NextRequest) {
  const actor = await requireFinancialAdmin();

  if (!actor) {
    return NextResponse.json(
      { ok: false, message: "Financial admin access is required." },
      { status: 403 },
    );
  }

  let body: Row = {};

  try {
    body = (await request.json()) as Row;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const to = asTrimmedString(body.to).toLowerCase();
  const format = normalizeFormat(asTrimmedString(body.format) || "excel");
  const startDate = normalizeDate(asTrimmedString(body.startDate));
  const endDate = normalizeDate(asTrimmedString(body.endDate));
  const subject =
    asTrimmedString(body.subject) ||
    `SitGuru Balance Sheet - ${getPeriodLabel(startDate, endDate)}`;
  const message =
    asTrimmedString(body.message) ||
    "Attached is the SitGuru Balance Sheet export for CPA/bookkeeping review.";

  if (!to || !to.includes("@")) {
    return NextResponse.json(
      { ok: false, message: "A valid recipient email is required." },
      { status: 400 },
    );
  }

  if (startDate || endDate) return NextResponse.json({ ok: false, message: "Historical balance sheet exports require a reconciled as-of ledger; download the current snapshot without a date filter." }, { status: 400 });
  const payload = await getBalanceSheetPayload();
  const content = buildExportBody(payload, format);
  const filename = `sitguru-balance-sheet-${payload.periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}.${getExtension(format)}`;
  const downloadUrl = `/api/admin/financials/balance-sheet/export?format=${encodeURIComponent(
    format,
  )}${startDate ? `&startDate=${encodeURIComponent(startDate)}` : ""}${
    endDate ? `&endDate=${encodeURIComponent(endDate)}` : ""
  }`;

  const emailResult = await sendWithResend({
    to,
    subject,
    html: `<p>${escapeHtml(message)}</p><p>Period: ${escapeHtml(payload.periodLabel)}</p><p>Generated by SitGuru Admin Financials.</p>`,
    filename,
    content,
  });

  await writeFinancialAuditLog({
    actor,
    action: emailResult.ok ? "email_balance_sheet_export" : "email_balance_sheet_export_failed",
    metadata: {
      to,
      format,
      filename,
      startDate,
      endDate,
      rowCount: payload.lines.length,
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
      result: emailResult.message,
      ip: getClientIp(request),
      userAgent: request.headers.get("user-agent") || "unknown",
    },
  });

  return NextResponse.json({
    ok: emailResult.ok,
    message: emailResult.message,
    downloadUrl,
    filename,
    rowCount: payload.lines.length,
  });
}
