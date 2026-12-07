import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/db";
import BulkQuote from "@/models/BulkQuote";
import { BRAND } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Params {
  params: { id: string };
}

export async function GET(req: Request, { params }: Params) {
  try {
    await connectToDatabase();
    const { id } = params;

    let query: any = {};
    if (mongoose.Types.ObjectId.isValid(id)) {
      query._id = id;
    } else {
      query.quoteNumber = id;
    }

    const quote = await BulkQuote.findOne(query).populate("items.product").lean();
    if (!quote) {
      return new Response("Quote not found", { status: 404 });
    }

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Bulk Quotation #${quote.quoteNumber} - ${BRAND.name}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    @page { size: A4; margin: 14mm; }
    body {
      font-family: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 32px 20px;
      color: #0f172a;
      background: #f1f5f9;
      line-height: 1.5;
    }
    .no-print {
      max-width: 840px;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn {
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      padding: 9px 18px;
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
    .quote-box {
      max-width: 840px;
      margin: auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(15, 23, 42, 0.06);
    }
    .accent-bar {
      height: 5px;
      background: linear-gradient(90deg, #4f46e5 0%, #6366f1 55%, #0ea5e9 100%);
    }
    .quote-inner { padding: 32px 36px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 22px;
    }
    .brand-title {
      font-size: 26px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #0f172a;
      margin: 0;
    }
    .brand-subtitle {
      font-size: 11px;
      font-weight: 600;
      color: #4f46e5;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-top: 3px;
    }
    .brand-contact {
      font-size: 12px;
      color: #64748b;
      margin: 10px 0 0 0;
    }
    .doc-meta-card {
      text-align: right;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 16px;
      min-width: 240px;
    }
    .quote-title {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.1em;
      color: #4f46e5;
      margin: 0 0 8px 0;
      text-transform: uppercase;
    }
    .meta-lines { font-size: 12px; color: #475569; line-height: 1.7; }
    .meta-lines strong { color: #0f172a; }
    .status-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      background: #eef2ff;
      color: #4f46e5;
    }
    .address-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 22px;
    }
    .info-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px 16px;
      font-size: 13px;
      color: #334155;
    }
    .info-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 6px;
    }
    .info-name { font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 2px; }
    .table-wrap {
      margin-top: 24px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
    }
    .items-table { width: 100%; border-collapse: collapse; }
    .items-table th {
      background: #f8fafc;
      border-bottom: 1px solid #cbd5e1;
      padding: 11px 12px;
      text-align: left;
      font-size: 10.5px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .items-table td {
      padding: 12px;
      border-bottom: 1px solid #f1f5f9;
      font-size: 13px;
      color: #1e293b;
    }
    .items-table tbody tr:last-child td { border-bottom: none; }
    .variant-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      background: #f1f5f9;
      color: #334155;
    }
    .num { font-variant-numeric: tabular-nums; }
    .bottom-grid {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      margin-top: 24px;
    }
    .note-box {
      flex: 1;
      padding: 14px 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #4f46e5;
      border-radius: 8px;
      font-size: 12.5px;
      color: #334155;
    }
    .total-section {
      width: 330px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 16px 18px;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
    }
    .total-row.grand {
      font-size: 17px;
      font-weight: 800;
      color: #0f172a;
    }
    .terms-line {
      font-size: 11.5px;
      color: #64748b;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
    }
    .footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #94a3b8;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .no-print { display: none; }
      .quote-box { border: none; border-radius: 0; box-shadow: none; max-width: 100%; }
      .quote-inner { padding: 14px 0; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="btn" onclick="window.close()">Close</button>
    <button class="btn btn-primary" onclick="window.print()">Print / Download Quote PDF</button>
  </div>
  <div class="quote-box">
    <div class="accent-bar"></div>
    <div class="quote-inner">
      <div class="header">
        <div>
          <h1 class="brand-title">${BRAND.name}</h1>
          <div class="brand-subtitle">Commercial B2B Manufacturing &amp; Wholesale</div>
          <p class="brand-contact">
            ${BRAND.address}<br />
            Wholesale Desk: ${BRAND.wholesaleEmail} &bull; ${BRAND.phone}
          </p>
        </div>
        <div class="doc-meta-card">
          <h2 class="quote-title">Commercial Quotation</h2>
          <div class="meta-lines">
            <div><strong>Quote #:</strong> ${quote.quoteNumber}</div>
            <div><strong>Issue Date:</strong> ${formatDate(quote.createdAt)}</div>
            <div><strong>Valid Until:</strong> ${formatDate(quote.validUntil || new Date(Date.now() + 14 * 86400000))}</div>
            <div style="margin-top: 4px;"><strong>Status:</strong> <span class="status-pill">${quote.status}</span></div>
          </div>
        </div>
      </div>

      <div class="address-grid">
        <div class="info-card">
          <div class="info-label">Prepared For</div>
          <div class="info-name">${quote.companyName}</div>
          ${quote.guestName ? `<div>Attn: ${quote.guestName}</div>` : ""}
          <div>Email: ${quote.guestEmail}</div>
          ${quote.guestPhone ? `<div>Phone: ${quote.guestPhone}</div>` : ""}
        </div>
        <div class="info-card">
          <div class="info-label">Delivery Destination</div>
          <div>${quote.deliveryAddress}</div>
          ${quote.expectedDeliveryDate ? `<div style="margin-top: 6px;"><strong>Target Delivery:</strong> ${formatDate(quote.expectedDeliveryDate)}</div>` : ""}
        </div>
      </div>

      <div class="table-wrap">
        <table class="items-table">
          <thead>
            <tr>
              <th style="width: 36px;">#</th>
              <th>Item Specification</th>
              <th>Variant</th>
              <th style="text-align: center;">Total Units</th>
              <th style="text-align: right;">Unit Rate</th>
              <th style="text-align: right;">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${quote.items
              .map((item: any, idx: number) => {
                const prod = item.product;
                const rate = item.unitPrice || (prod ? prod.price : 0);
                return `
                <tr>
                  <td class="num" style="color: #94a3b8;">${idx + 1}</td>
                  <td><strong>${item.title || prod?.title || "Fashion Apparel"}</strong></td>
                  <td><span class="variant-pill">${item.size} &middot; ${item.color}</span></td>
                  <td class="num" style="text-align: center; font-weight: 600;">${item.quantity} pcs</td>
                  <td class="num" style="text-align: right;">${formatCurrency(rate)}</td>
                  <td class="num" style="text-align: right; font-weight: 700;">${formatCurrency(rate * item.quantity)}</td>
                </tr>
              `;
              })
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="bottom-grid">
        ${
          quote.adminNote
            ? `
          <div class="note-box">
            <div class="info-label" style="margin-bottom: 4px;">Manufacturer&apos;s Notes</div>
            <div>${quote.adminNote}</div>
          </div>
        `
            : `<div class="note-box" style="border-left-color: #cbd5e1;">
                <div class="info-label" style="margin-bottom: 4px;">Quotation Terms</div>
                <div>Governed by ${BRAND.name} Commercial Terms of Sale. Log in to your account portal to accept or negotiate.</div>
              </div>`
        }

        <div class="total-section">
          <div class="total-row grand">
            <span>Total Quoted</span>
            <span style="color: #4f46e5;">${formatCurrency(quote.quotedPrice)}</span>
          </div>
          <div class="terms-line">
            <strong>Payment Terms:</strong> 40% advance on order confirmation, balance prior to dispatch.
          </div>
        </div>
      </div>

      <div class="footer">
        <span>${BRAND.name} &bull; Quotation #${quote.quoteNumber}</span>
        <span>&copy; ${new Date().getFullYear()} ${BRAND.name}. All rights reserved.</span>
      </div>
    </div>
  </div>
</body>
</html>
    `;

    return new Response(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
      },
    });
  } catch (error: any) {
    return new Response(`Error rendering quotation: ${error.message}`, { status: 500 });
  }
}

