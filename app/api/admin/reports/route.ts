import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") || "today"; // today | daily | monthly | yearly | custom
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");
    const channelFilter = searchParams.get("channel") || "all";

    const now = new Date();
    let startDate = new Date(now.getFullYear(), 0, 1);
    let endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);

    if (period === "today") {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === "daily") {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 29);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === "monthly") {
      startDate = new Date(now.getFullYear(), 0, 1);
    } else if (period === "yearly") {
      startDate = new Date(now.getFullYear() - 4, 0, 1);
    } else if (period === "custom" && startDateParam) {
      startDate = new Date(startDateParam);
      if (endDateParam) {
        endDate = new Date(endDateParam);
        endDate.setHours(23, 59, 59, 999);
      }
    }

    const query: any = {
      createdAt: { $gte: startDate, $lte: endDate },
    };
    if (channelFilter === "online") {
      query.$or = [{ salesChannel: "online" }, { salesChannel: { $exists: false } }];
    } else if (channelFilter === "offline") {
      query.salesChannel = "offline";
    }

    const [orders, products] = await Promise.all([
      Order.find(query).sort({ createdAt: 1 }).lean(),
      Product.find({}).select("title category subCategory purchasePrice styleId").lean(),
    ]);

    const productMeta = new Map<string, any>();
    products.forEach((p: any) => productMeta.set(p._id.toString(), p));

    let totalSales = 0;
    let totalOrders = 0;
    let totalQuantitySold = 0;
    let totalCost = 0;
    let onlineSales = 0;
    let offlineSales = 0;
    let wholesaleSales = 0;
    let paidSales = 0;
    let partialSales = 0;
    let unpaidSales = 0;
    let refundTotal = 0;
    let returnedOrdersCount = 0;

    const timeMap = new Map<
      string,
      { label: string; total: number; online: number; offline: number; profit: number; orders: number }
    >();
    const productSalesMap = new Map<
      string,
      { productId: string; title: string; category: string; qty: number; revenue: number; profit: number }
    >();
    const categorySalesMap = new Map<string, { category: string; qty: number; revenue: number }>();
    const paymentMethodMap = new Map<string, { method: string; count: number; total: number }>();

    orders.forEach((o: any) => {
      const isCancelledOrReturned = o.orderStatus === "cancelled" || o.isReturned;
      if (isCancelledOrReturned) {
        returnedOrdersCount += 1;
        refundTotal += o.refundAmount || o.totalPrice || 0;
        return;
      }

      const orderTotal = o.totalPrice || 0;
      const channel = o.salesChannel === "offline" ? "offline" : "online";
      totalSales += orderTotal;
      totalOrders += 1;

      if (channel === "offline") offlineSales += orderTotal;
      else onlineSales += orderTotal;

      if (o.orderType === "bulk") wholesaleSales += orderTotal;

      if (o.paymentStatus === "paid") paidSales += orderTotal;
      else if (o.paymentStatus === "partial") partialSales += orderTotal;
      else unpaidSales += orderTotal;

      // Payment method breakdown
      const pm = o.paymentMethod || "other";
      const pmEntry = paymentMethodMap.get(pm) || { method: pm, count: 0, total: 0 };
      pmEntry.count += 1;
      pmEntry.total += orderTotal;
      paymentMethodMap.set(pm, pmEntry);

      // Item-level revenue, qty & profit
      let orderCost = 0;
      (o.items || []).forEach((it: any) => {
        const qty = it.quantity || it.qty || 1;
        const unitPrice = it.unitPrice || it.price || 0;
        const pid = it.product?.toString() || it.productId || it.title;
        const meta = productMeta.get(pid);
        const unitCost = it.purchasePrice || meta?.purchasePrice || 0;
        const itemRevenue = unitPrice * qty;
        const itemCost = unitCost * qty;
        const itemProfit = itemRevenue - itemCost;

        totalQuantitySold += qty;
        orderCost += itemCost;

        const pEntry = productSalesMap.get(pid) || {
          productId: pid,
          title: it.title,
          category: meta?.category || "apparel",
          qty: 0,
          revenue: 0,
          profit: 0,
        };
        pEntry.qty += qty;
        pEntry.revenue += itemRevenue;
        pEntry.profit += itemProfit;
        productSalesMap.set(pid, pEntry);

        const catName = meta?.category || "other";
        const cEntry = categorySalesMap.get(catName) || { category: catName, qty: 0, revenue: 0 };
        cEntry.qty += qty;
        cEntry.revenue += itemRevenue;
        categorySalesMap.set(catName, cEntry);
      });

      totalCost += orderCost;
      const orderProfit = orderTotal - orderCost;

      const d = new Date(o.createdAt);
      const bucketKey =
        period === "today"
          ? `${String(d.getHours()).padStart(2, "0")}:00`
          : period === "daily" || period === "custom"
          ? d.toISOString().slice(0, 10)
          : period === "yearly"
          ? String(d.getFullYear())
          : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

      const bucket = timeMap.get(bucketKey) || {
        label: bucketKey,
        total: 0,
        online: 0,
        offline: 0,
        profit: 0,
        orders: 0,
      };
      bucket.total += orderTotal;
      if (channel === "offline") bucket.offline += orderTotal;
      else bucket.online += orderTotal;
      bucket.profit += orderProfit;
      bucket.orders += 1;
      timeMap.set(bucketKey, bucket);
    });

    return NextResponse.json({
      summary: {
        totalSales,
        totalOrders,
        totalQuantitySold,
        totalProfit: totalSales - totalCost,
        onlineSales,
        offlineSales,
        wholesaleSales,
        paidSales,
        partialSales,
        unpaidSales,
        refundTotal,
        returnedOrdersCount,
      },
      timeSeries: Array.from(timeMap.values()),
      byProduct: Array.from(productSalesMap.values()).sort((a, b) => b.revenue - a.revenue),
      byCategory: Array.from(categorySalesMap.values()).sort((a, b) => b.revenue - a.revenue),
      byPaymentMethod: Array.from(paymentMethodMap.values()).sort((a, b) => b.total - a.total),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to generate sales report" },
      { status: 500 }
    );
  }
}
