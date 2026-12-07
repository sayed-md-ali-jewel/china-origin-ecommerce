"use client";

import * as XLSX from "xlsx";
import Papa from "papaparse";

export function exportToExcel(
  rows: Record<string, any>[],
  filename: string,
  sheetName = "Report"
) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportToCSV(rows: Record<string, any>[], filename: string) {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToPDF(options: {
  title: string;
  subtitle?: string;
  summary?: Array<{ label: string; value: string | number }>;
  headers: string[];
  rows: Array<Array<string | number>>;
}) {
  const { title, subtitle, summary = [], headers, rows } = options;
  const win = window.open("", "_blank", "width=1100,height=800");
  if (!win) return;

  const isNumericCell = (val: string) =>
    /^(৳|\$|\+|-)?[\d,]+(\.\d+)?%?(\s*(units|pcs|orders|items))?$/i.test(val.trim());

  const summaryHtml = summary.length
    ? `<div class="summary">${summary
        .map(
          (s) =>
            `<div class="kpi">
              <div class="kpi-label">${escapeHtml(s.label)}</div>
              <div class="kpi-val">${escapeHtml(String(s.value))}</div>
            </div>`
        )
        .join("")}</div>`
    : "";

  const colAligns = headers.map((h, idx) => {
    const sample = rows.slice(0, 5).map((r) => String(r[idx] ?? ""));
    const numericMatches = sample.filter(isNumericCell).length;
    const headerHint = /(amount|total|price|revenue|profit|cost|due|paid|balance|stock|qty|units|rate|subtotal|margin|discount)/i.test(
      h
    );
    return headerHint || (sample.length > 0 && numericMatches >= Math.ceil(sample.length / 2))
      ? "right"
      : "left";
  });

  const headerHtml = headers
    .map(
      (h, idx) =>
        `<th style="text-align:${colAligns[idx]}">${escapeHtml(h)}</th>`
    )
    .join("");

  const rowsHtml = rows.length
    ? rows
        .map(
          (r) =>
            `<tr>${r
              .map((cell, idx) => {
                const str = String(cell ?? "");
                const align = colAligns[idx] || "left";
                return `<td style="text-align:${align}" class="${
                  align === "right" ? "num" : ""
                }">${escapeHtml(str)}</td>`;
              })
              .join("")}</tr>`
        )
        .join("")
    : `<tr><td colspan="${Math.max(headers.length, 1)}" style="text-align:center;padding:28px;color:#64748b;">No records available for this report.</td></tr>`;

  const generatedAt = new Date().toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)} — Aura Apparel</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    @page { size: A4; margin: 14mm; }
    body {
      font-family: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #f1f5f9;
      margin: 0;
      padding: 28px 20px;
      line-height: 1.45;
    }
    .toolbar {
      max-width: 980px;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn {
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
    }
    .btn-primary {
      background: #4f46e5;
      border-color: #4f46e5;
      color: #ffffff;
    }
    .sheet {
      max-width: 980px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
    }
    .accent-bar {
      height: 5px;
      background: linear-gradient(90deg, #4f46e5 0%, #6366f1 55%, #0ea5e9 100%);
    }
    .content { padding: 28px 32px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      padding-bottom: 18px;
      border-bottom: 1px solid #e2e8f0;
      margin-bottom: 20px;
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #4f46e5;
      background: #eef2ff;
      padding: 4px 9px;
      border-radius: 4px;
      margin-bottom: 8px;
    }
    h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #0f172a;
    }
    .sub {
      font-size: 12.5px;
      color: #64748b;
      margin-top: 4px;
    }
    .meta {
      text-align: right;
      font-size: 11px;
      color: #64748b;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 12px;
      white-space: nowrap;
    }
    .meta strong { color: #0f172a; font-weight: 600; }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin-bottom: 22px;
    }
    .kpi {
      border: 1px solid #e2e8f0;
      border-top: 3px solid #4f46e5;
      border-radius: 7px;
      padding: 11px 14px;
      background: #ffffff;
    }
    .kpi-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
      font-weight: 600;
    }
    .kpi-val {
      font-size: 17px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 4px;
      font-variant-numeric: tabular-nums;
    }
    .table-wrap {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    thead th {
      background: #f8fafc;
      padding: 10px 12px;
      border-bottom: 1px solid #cbd5e1;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-size: 10px;
      font-weight: 700;
      color: #475569;
    }
    tbody td {
      padding: 9px 12px;
      border-bottom: 1px solid #f1f5f9;
      color: #1e293b;
    }
    tbody tr:last-child td { border-bottom: none; }
    tbody tr:nth-child(even) td { background: #fafbfd; }
    .num { font-variant-numeric: tabular-nums; font-weight: 500; }
    .footer {
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      font-size: 10.5px;
      color: #94a3b8;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none; }
      .sheet { border: none; border-radius: 0; box-shadow: none; max-width: 100%; }
      .content { padding: 12px 0; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.close()">Close</button>
    <button class="btn btn-primary" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="sheet">
    <div class="accent-bar"></div>
    <div class="content">
      <div class="header">
        <div>
          <div class="brand-pill">Aura Apparel &bull; Official Report</div>
          <h1>${escapeHtml(title)}</h1>
          ${subtitle ? `<div class="sub">${escapeHtml(subtitle)}</div>` : ""}
        </div>
        <div class="meta">
          <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
          <div style="margin-top:2px;"><strong>Total Rows:</strong> ${rows.length}</div>
        </div>
      </div>
      ${summaryHtml}
      <div class="table-wrap">
        <table>
          <thead><tr>${headerHtml}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div class="footer">
        <span>Aura Apparel &bull; Admin Management System</span>
        <span>Confidential Business Report</span>
      </div>
    </div>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
</body>
</html>`);
  win.document.close();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
