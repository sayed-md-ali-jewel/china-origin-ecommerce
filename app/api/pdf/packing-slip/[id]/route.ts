import mongoose from "mongoose";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import { BRAND } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

interface Params {
  params: { id: string };
}

export async function GET(_req: Request, { params }: Params) {
  try {
    await connectToDatabase();
    const { id } = params;

    const query: any = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { $or: [{ orderNumber: id }, { invoiceNumber: id }] };

    const order = await Order.findOne(query).lean();
    if (!order) {
      return new Response("Packing slip not found", { status: 404 });
    }

    const totalUnits = (order.items || []).reduce(
      (sum: number, it: any) => sum + Number(it.quantity ?? it.qty ?? 1),
      0
    );

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Packing Slip #${order.orderNumber} - ${BRAND.name}</title>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    @page { size: A4; margin: 14mm; }
    body { font-family: 'Outfit', sans-serif; margin: 0; padding: 28px; color: #0f172a; background: #f8fafc; }
    .sheet { max-width: 800px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 32px; }
    .no-print { max-width: 800px; margin: 0 auto 14px; display: flex; justify-content: flex-end; }
    .btn { background: #4f46e5; color: #fff; border: none; padding: 9px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; font-family: inherit; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; font-size: 13px; }
    .box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; padding: 10px; background: #f1f5f9; border-bottom: 1px solid #cbd5e1; font-size: 11px; text-transform: uppercase; }
    td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
    .check { width: 16px; height: 16px; border: 1.5px solid #64748b; display: inline-block; border-radius: 3px; }
    @media print { body { background: #fff; padding: 0; } .no-print { display: none; } .sheet { border: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print"><button class="btn" onclick="window.print()">Print Packing Slip</button></div>
  <div class="sheet">
    <div class="header">
      <div>
        <div style="font-size:20px;font-weight:700;">${BRAND.name}</div>
        <div style="font-size:12px;color:#64748b;">Warehouse Dispatch &amp; Packing Slip</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:18px;font-weight:700;">PACKING SLIP</div>
        <div style="font-size:12px;color:#475569;">Order #${order.orderNumber} &bull; ${formatDate(order.createdAt)}</div>
      </div>
    </div>
    <div class="grid">
      <div class="box">
        <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:6px;">Ship To</div>
        <div style="font-weight:600;">${order.customerName}</div>
        <div>${order.shippingAddress?.street || ""}</div>
        <div>${[order.shippingAddress?.city, order.shippingAddress?.state, order.shippingAddress?.postalCode].filter(Boolean).join(", ")}</div>
        <div>${order.shippingAddress?.country || "Bangladesh"}</div>
        <div style="margin-top:4px;">Tel: ${order.customerPhone || "N/A"}</div>
      </div>
      <div class="box">
        <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:6px;">Dispatch Summary</div>
        <div><strong>Order Type:</strong> ${(order.orderType || "retail").toUpperCase()}</div>
        <div><strong>Total Units:</strong> ${totalUnits} pcs</div>
        <div><strong>Courier:</strong> ${order.courierProvider ? order.courierProvider.toUpperCase() : "Pending Assignment"}</div>
        ${order.courierTrackingCode ? `<div><strong>Tracking:</strong> ${order.courierTrackingCode}</div>` : ""}
        ${(order as any).packingInstructions ? `<div style="margin-top:6px;"><strong>Packing Note:</strong> ${(order as any).packingInstructions}</div>` : ""}
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:40px;">Pack</th>
          <th>Product</th>
          <th>SKU / Style</th>
          <th>Color</th>
          <th>Size</th>
          <th style="text-align:right;">Qty</th>
        </tr>
      </thead>
      <tbody>
        ${(order.items || [])
          .map(
            (it: any) => `<tr>
          <td><span class="check"></span></td>
          <td style="font-weight:600;">${it.title}</td>
          <td style="font-family:monospace;font-size:12px;">${it.sku || it.styleId || "—"}</td>
          <td>${it.colorName || it.color}</td>
          <td>${it.size}</td>
          <td style="text-align:right;font-weight:700;">${it.quantity ?? it.qty ?? 1}</td>
        </tr>`
          )
          .join("")}
      </tbody>
    </table>
  </div>
</body>
</html>`;

    return new Response(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (err: any) {
    return new Response(err?.message || "Failed to generate packing slip", { status: 500 });
  }
}
