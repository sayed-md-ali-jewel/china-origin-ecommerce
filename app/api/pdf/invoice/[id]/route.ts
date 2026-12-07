import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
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
      query.$or = [{ orderNumber: id }, { invoiceNumber: id }];
    }

    const order = await Order.findOne(query).lean();
    if (!order) {
      return new Response("Invoice not found", { status: 404 });
    }

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice #${order.invoiceNumber} - ${BRAND.name}</title>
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
    .invoice-box {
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
    .invoice-inner { padding: 32px 36px; }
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
    .invoice-title {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.1em;
      color: #4f46e5;
      margin: 0 0 8px 0;
      text-transform: uppercase;
    }
    .meta-lines { font-size: 12px; color: #475569; line-height: 1.7; }
    .meta-lines strong { color: #0f172a; }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .badge-paid { background: #dcfce7; color: #166534; }
    .badge-partial { background: #fef3c7; color: #92400e; }
    .badge-pending { background: #fee2e2; color: #991b1b; }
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
    .tier-pill {
      display: inline-block;
      margin-top: 3px;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      background: #eef2ff;
      color: #4f46e5;
    }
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
    .terms-box {
      flex: 1;
      font-size: 12px;
      color: #64748b;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px 16px;
    }
    .total-section {
      width: 320px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px 18px;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      padding: 5px 0;
      font-size: 13px;
      color: #475569;
      font-variant-numeric: tabular-nums;
    }
    .total-row.grand {
      border-top: 2px solid #cbd5e1;
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
      padding-top: 10px;
      margin-top: 8px;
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
      .invoice-box { border: none; border-radius: 0; box-shadow: none; max-width: 100%; }
      .invoice-inner { padding: 14px 0; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="btn" onclick="window.close()">Close</button>
    <button class="btn btn-primary" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="invoice-box">
    <div class="accent-bar"></div>
    <div class="invoice-inner">
      <div class="header">
        <div>
          <h1 class="brand-title">${BRAND.name}</h1>
          <div class="brand-subtitle">Commercial &amp; Retail Fashion</div>
          <p class="brand-contact">
            ${BRAND.address}<br />
            Email: ${BRAND.email} &bull; Tel: ${BRAND.phone}
          </p>
        </div>
        <div class="doc-meta-card">
          <h2 class="invoice-title">Official Invoice</h2>
          <div class="meta-lines">
            <div><strong>Invoice #:</strong> ${order.invoiceNumber}</div>
            <div><strong>Order #:</strong> ${order.orderNumber}</div>
            <div><strong>Date:</strong> ${formatDate(order.createdAt)}</div>
            <div><strong>Type:</strong> <span style="text-transform: uppercase; font-weight: 600;">${order.orderType}</span></div>
            <div style="margin-top: 4px;"><strong>Payment:</strong> <span class="badge badge-${order.paymentStatus}">${order.paymentStatus}</span></div>
          </div>
        </div>
      </div>

      <div class="address-grid">
        <div class="info-card">
          <div class="info-label">Billed To</div>
          <div class="info-name">${order.customerName}</div>
          <div>${order.customerEmail}</div>
          ${order.customerPhone ? `<div>Phone: ${order.customerPhone}</div>` : ""}
        </div>
        <div class="info-card">
          <div class="info-label">Shipping Destination</div>
          <div>${order.shippingAddress.street}</div>
          <div>${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}</div>
          <div>${order.shippingAddress.country}</div>
        </div>
      </div>

      <div class="table-wrap">
        <table class="items-table">
          <thead>
            <tr>
              <th style="width: 36px;">#</th>
              <th>Description</th>
              <th>Variant</th>
              <th style="text-align: center;">Qty</th>
              <th style="text-align: right;">Unit Price</th>
              <th style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${order.items
              .map(
                (item: any, idx: number) => `
              <tr>
                <td class="num" style="color: #94a3b8;">${idx + 1}</td>
                <td>
                  <strong>${item.title}</strong>
                  ${item.isBulkTierApplied ? '<br><span class="tier-pill">Volume Tier Applied</span>' : ""}
                </td>
                <td><span class="variant-pill">${item.size} &middot; ${item.color}</span></td>
                <td class="num" style="text-align: center; font-weight: 600;">${item.quantity}</td>
                <td class="num" style="text-align: right;">${formatCurrency(item.price)}</td>
                <td class="num" style="text-align: right; font-weight: 700;">${formatCurrency(item.price * item.quantity)}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="bottom-grid">
        <div class="terms-box">
          <div class="info-label" style="margin-bottom: 4px;">Notes &amp; Wholesale Support</div>
          <p style="margin: 0;">Thank you for partnering with ${BRAND.name}. For wire transfer instructions or wholesale inquiries, contact <strong>${BRAND.wholesaleEmail}</strong>.</p>
        </div>

        <div class="total-section">
          <div class="total-row">
            <span>Subtotal</span>
            <span>${formatCurrency(order.subtotal)}</span>
          </div>
          ${
            order.discountAmount > 0
              ? `<div class="total-row" style="color: #166534;">
                  <span>Discount (${order.couponCode || "Promo"})</span>
                  <span>-${formatCurrency(order.discountAmount)}</span>
                </div>`
              : ""
          }
          <div class="total-row">
            <span>Shipping</span>
            <span>${order.shippingFee === 0 ? "FREE" : formatCurrency(order.shippingFee)}</span>
          </div>
          <div class="total-row grand">
            <span>Total</span>
            <span style="color: #4f46e5;">${formatCurrency(order.totalPrice)}</span>
          </div>

          ${
            order.orderType === "bulk" && (order.advancePaid || 0) > 0
              ? `
            <div class="total-row" style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed #cbd5e1; color: #166534; font-weight: 600;">
              <span>Advance Deposit Paid</span>
              <span>${formatCurrency(order.advancePaid)}</span>
            </div>
            <div class="total-row" style="color: #be123c; font-weight: 700;">
              <span>Remaining Balance Due</span>
              <span>${formatCurrency(order.dueBalance)}</span>
            </div>
          `
              : ""
          }
        </div>
      </div>

      <div class="footer">
        <span>${BRAND.name} &bull; Official Invoice #${order.invoiceNumber}</span>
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
    return new Response(`Error rendering invoice: ${error.message}`, { status: 500 });
  }
}
