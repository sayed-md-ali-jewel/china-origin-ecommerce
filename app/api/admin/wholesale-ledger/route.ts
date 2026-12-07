import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageAccounting, isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import Order from "@/models/Order";
import WholesaleLedger from "@/models/WholesaleLedger";
import AuditLog from "@/models/AuditLog";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const customerId = searchParams.get("customerId");
    const type = searchParams.get("type");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Fetch all wholesale customers (or users with bulk orders)
    const [customers, bulkOrders, allLedgerEntries] = await Promise.all([
      User.find({
        $or: [{ accountType: "wholesale" }, { wholesaleStatus: "approved" }],
      })
        .select("name email phone businessName taxId wholesaleStatus customDiscount createdAt")
        .lean(),
      Order.find({ orderType: "bulk", orderStatus: { $ne: "cancelled" } })
        .sort({ createdAt: -1 })
        .lean(),
      WholesaleLedger.find({}).sort({ paymentDate: 1, createdAt: 1 }).lean(),
    ]);

    // Build per-customer summary combining ledger entries & historical bulk orders
    const customerSummaries = customers.map((c: any) => {
      const cid = c._id.toString();
      const entries = allLedgerEntries.filter(
        (e: any) => e.customer?.toString() === cid
      );
      const orders = bulkOrders.filter(
        (o: any) => o.user?.toString() === cid
      );

      let totalPurchase = 0;
      let totalPaid = 0;
      let totalReturns = 0;
      let previousBalance = 0;

      if (entries.length > 0) {
        entries.forEach((e: any) => {
          if (e.type === "purchase") totalPurchase += e.debit || 0;
          else if (e.type === "opening_balance") previousBalance += e.debit || 0;
          else if (e.type === "payment") totalPaid += e.credit || 0;
          else if (e.type === "return") totalReturns += e.credit || 0;
          else if (e.type === "adjustment") {
            totalPurchase += e.debit || 0;
            totalPaid += e.credit || 0;
          }
        });
      } else {
        // Fallback to historical bulk orders if ledger hasn't been initialized yet
        orders.forEach((o: any) => {
          totalPurchase += o.totalPrice || 0;
          totalPaid += o.advancePaid || (o.paymentStatus === "paid" ? o.totalPrice : 0);
        });
      }

      const currentDue = Math.max(0, previousBalance + totalPurchase - totalPaid - totalReturns);

      return {
        _id: cid,
        name: c.name,
        email: c.email,
        phone: c.phone || "",
        businessName: c.businessName || c.name,
        taxId: c.taxId || "",
        wholesaleStatus: c.wholesaleStatus,
        customDiscount: c.customDiscount || 0,
        totalPurchase,
        totalPaid,
        totalReturns,
        previousBalance,
        currentDue,
        orderCount: orders.length,
        orders,
      };
    });

    // Filtered ledger entries for table view
    const ledgerQuery: any = {};
    if (customerId) ledgerQuery.customer = customerId;
    if (type && type !== "all") ledgerQuery.type = type;
    if (startDate || endDate) {
      ledgerQuery.paymentDate = {};
      if (startDate) ledgerQuery.paymentDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        ledgerQuery.paymentDate.$lte = end;
      }
    }

    const filteredLedger = await WholesaleLedger.find(ledgerQuery)
      .sort({ paymentDate: -1, createdAt: -1 })
      .limit(200)
      .lean();

    const totals = {
      totalWholesaleSales: customerSummaries.reduce((s, c) => s + c.totalPurchase, 0),
      totalCollected: customerSummaries.reduce((s, c) => s + c.totalPaid, 0),
      totalOutstandingReceivables: customerSummaries.reduce((s, c) => s + c.currentDue, 0),
      totalReturns: customerSummaries.reduce((s, c) => s + c.totalReturns, 0),
    };

    return NextResponse.json({
      customers: customerSummaries,
      ledger: filteredLedger,
      totals,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load wholesale ledger" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canManageAccounting(actor.role)) {
      return NextResponse.json(
        { error: "Manager or Admin permission required to record payments" },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const body = await req.json();
    const {
      customerId,
      type = "payment",
      amount,
      paymentMethod = "bank_transfer",
      reference = "",
      notes = "",
      paymentDate,
      orderId,
    } = body;

    const numAmount = Math.max(0, Number(amount) || 0);
    if (!customerId || numAmount <= 0) {
      return NextResponse.json(
        { error: "Customer and valid positive amount are required" },
        { status: 400 }
      );
    }

    const customer = await User.findById(customerId).lean();
    if (!customer) {
      return NextResponse.json({ error: "Wholesale customer not found" }, { status: 404 });
    }

    const lastEntry = await WholesaleLedger.findOne({ customer: customerId })
      .sort({ createdAt: -1 })
      .lean();

    // If no ledger entries exist yet, compute baseline due from historical bulk orders
    let currentBalance = lastEntry ? lastEntry.balanceAfter : 0;
    if (!lastEntry) {
      const orders = await Order.find({
        user: customerId,
        orderType: "bulk",
        orderStatus: { $ne: "cancelled" },
      }).lean();
      orders.forEach((o: any) => {
        const paid = o.advancePaid || (o.paymentStatus === "paid" ? o.totalPrice : 0);
        currentBalance += Math.max(0, (o.totalPrice || 0) - paid);
      });
    }

    const isDebit = type === "opening_balance" || type === "purchase";
    const debit = isDebit ? numAmount : 0;
    const credit = isDebit ? 0 : numAmount;
    const balanceAfter = Math.max(0, currentBalance + debit - credit);

    const receiptNumber =
      type === "payment"
        ? `RCP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`
        : "";

    let invoiceNumber = "";
    if (orderId) {
      const linkedOrder = await Order.findById(orderId);
      if (linkedOrder) {
        invoiceNumber = linkedOrder.invoiceNumber;
        if (type === "payment") {
          const newPaid = (linkedOrder.advancePaid || 0) + numAmount;
          const newDue = Math.max(0, linkedOrder.totalPrice - newPaid);
          linkedOrder.advancePaid = newPaid;
          linkedOrder.dueBalance = newDue;
          linkedOrder.paymentStatus = newDue === 0 ? "paid" : "partial";
          await linkedOrder.save();
        }
      }
    }

    const entry = await WholesaleLedger.create({
      customer: customerId,
      customerName: customer.name,
      businessName: customer.businessName || customer.name,
      type,
      orderId: orderId || undefined,
      invoiceNumber,
      debit,
      credit,
      balanceAfter,
      paymentMethod,
      reference,
      receiptNumber,
      notes,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      recordedBy: actor.id,
      recordedByName: actor.name || actor.email,
    });

    await AuditLog.create({
      action: `WHOLESALE_${String(type).toUpperCase()}`,
      module: "wholesale",
      entityId: entry._id.toString(),
      summary: `${type} of ${numAmount} for ${customer.businessName || customer.name} (Balance: ${balanceAfter})`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to record ledger entry" },
      { status: 500 }
    );
  }
}
