import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canProcessSales } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import StockMovement from "@/models/StockMovement";
import WholesaleLedger from "@/models/WholesaleLedger";
import AuditLog from "@/models/AuditLog";

interface Params {
  params: { id: string };
}

export async function POST(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canProcessSales(actor.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();
    const returnReason = String(body.reason || "Customer return").trim();

    const order = await Order.findById(params.id);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if ((order as any).isReturned || order.orderStatus === "cancelled") {
      return NextResponse.json(
        { error: "Order has already been returned or cancelled" },
        { status: 400 }
      );
    }

    // Restore stock for all items
    for (const item of order.items) {
      const product = await Product.findById(item.product);
      if (!product) continue;

      const qty = item.quantity || item.qty || 1;
      let prevStock = 0;
      let newStock = 0;

      if (product.variants && product.variants.length > 0) {
        const idx = product.variants.findIndex(
          (v: any) =>
            (item.sku && v.sku === item.sku) ||
            (v.size === item.size && v.colorId === item.color)
        );
        if (idx !== -1) {
          prevStock = product.variants[idx].stock || 0;
          newStock = prevStock + qty;
          product.variants[idx].stock = newStock;
          await product.save();
        }
      } else if (product.variantsStock && product.variantsStock.length > 0) {
        const idx = product.variantsStock.findIndex(
          (vs: any) => vs.size === item.size && vs.color === item.color
        );
        if (idx !== -1) {
          prevStock = product.variantsStock[idx].stock || 0;
          newStock = prevStock + qty;
          product.variantsStock[idx].stock = newStock;
          await product.save();
        }
      }

      await StockMovement.create({
        product: product._id,
        productTitle: product.title,
        styleId: (item as any).styleId || (product as any).styleId || product.slug,
        sku: item.sku || product.slug,
        color: item.color,
        size: item.size,
        type: "return",
        quantity: qty,
        previousStock: prevStock,
        newStock,
        reference: `Return #${order.orderNumber}`,
        note: returnReason,
        performedBy: actor.id,
        performedByName: actor.name || actor.email,
      });
    }

    const refundAmount = Number(body.refundAmount ?? order.advancePaid ?? order.totalPrice) || 0;
    order.orderStatus = "cancelled";
    order.paymentStatus = "refunded";
    (order as any).isReturned = true;
    (order as any).returnReason = returnReason;
    (order as any).refundAmount = refundAmount;
    order.dueBalance = 0;
    await order.save();

    // Update wholesale ledger if customer is linked
    if (order.user) {
      const lastEntry = await WholesaleLedger.findOne({ customer: order.user })
        .sort({ createdAt: -1 })
        .lean();
      if (lastEntry) {
        const creditAmt = order.totalPrice;
        await WholesaleLedger.create({
          customer: order.user,
          customerName: order.customerName || "Customer",
          businessName: order.customerName || "Customer",
          type: "return",
          orderId: order._id,
          invoiceNumber: order.invoiceNumber,
          debit: 0,
          credit: creditAmt,
          balanceAfter: Math.max(0, lastEntry.balanceAfter - creditAmt),
          paymentMethod: order.paymentMethod,
          reference: order.orderNumber,
          notes: `Sales return: ${returnReason}`,
          paymentDate: new Date(),
          recordedBy: actor.id,
          recordedByName: actor.name || actor.email,
        });
      }
    }

    await AuditLog.create({
      action: "SALES_RETURN",
      module: "sales",
      entityId: order._id.toString(),
      summary: `Processed return & restock for #${order.orderNumber} (${returnReason})`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to process return" },
      { status: 500 }
    );
  }
}
