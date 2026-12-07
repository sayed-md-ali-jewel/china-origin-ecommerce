import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canProcessSales } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import StockMovement from "@/models/StockMovement";
import WholesaleLedger from "@/models/WholesaleLedger";
import AuditLog from "@/models/AuditLog";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canProcessSales((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const channel = searchParams.get("channel") || "all";
    const orderType = searchParams.get("orderType") || "all";
    const paymentStatus = searchParams.get("paymentStatus") || "all";
    const orderStatus = searchParams.get("orderStatus") || "all";
    const search = searchParams.get("search")?.trim() || "";
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "25", 10)));

    const query: any = {};
    if (channel !== "all") {
      query.salesChannel = channel === "online" ? { $in: ["online", null, undefined] } : "offline";
      if (channel === "online") {
        query.$or = [{ salesChannel: "online" }, { salesChannel: { $exists: false } }];
        delete query.salesChannel;
      }
    }
    if (orderType !== "all") query.orderType = orderType;
    if (paymentStatus !== "all") query.paymentStatus = paymentStatus;
    if (orderStatus !== "all") query.orderStatus = orderStatus;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    if (search) {
      const searchConditions = [
        { orderNumber: { $regex: search, $options: "i" } },
        { invoiceNumber: { $regex: search, $options: "i" } },
        { customerName: { $regex: search, $options: "i" } },
        { customerEmail: { $regex: search, $options: "i" } },
        { customerPhone: { $regex: search, $options: "i" } },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchConditions }];
        delete query.$or;
      } else {
        query.$or = searchConditions;
      }
    }

    const [total, orders] = await Promise.all([
      Order.countDocuments(query),
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load sales" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canProcessSales(actor.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();

    const {
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      salesChannel = "offline",
      orderType = "retail",
      paymentMethod = "cash",
      discountAmount = 0,
      taxAmount = 0,
      shippingFee = 0,
      paidAmount,
      notes = "",
      items = [],
    } = body;

    if (!customerName?.trim()) {
      return NextResponse.json({ error: "Customer name is required" }, { status: 400 });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "At least one product item is required" }, { status: 400 });
    }

    // 1. Validate stock for every item first before any mutation
    const preparedItems: any[] = [];
    let subtotal = 0;

    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const product = await Product.findById(item.productId);
      if (!product) {
        return NextResponse.json(
          { error: `Product not found: ${item.title || item.productId}` },
          { status: 404 }
        );
      }

      // Find matching variant stock
      let availableStock = 0;
      let matchedVariantIdx = -1;
      let matchedLegacyIdx = -1;

      if (product.variants && product.variants.length > 0) {
        matchedVariantIdx = product.variants.findIndex(
          (v: any) =>
            (item.sku && v.sku === item.sku) ||
            (v.size === item.size &&
              (v.colorId === item.color ||
                product.colors?.some(
                  (c: any) => (c._id?.toString() === v.colorId || c.name === v.colorId) && c.name === item.color
                )))
        );
        if (matchedVariantIdx === -1 && item.sku) {
          matchedVariantIdx = product.variants.findIndex((v: any) => v.sku === item.sku);
        }
        if (matchedVariantIdx !== -1) {
          availableStock = product.variants[matchedVariantIdx].stock || 0;
        }
      } else if (product.variantsStock && product.variantsStock.length > 0) {
        matchedLegacyIdx = product.variantsStock.findIndex(
          (vs: any) => vs.size === item.size && vs.color === item.color
        );
        if (matchedLegacyIdx !== -1) {
          availableStock = product.variantsStock[matchedLegacyIdx].stock || 0;
        }
      }

      if (matchedVariantIdx === -1 && matchedLegacyIdx === -1) {
        return NextResponse.json(
          { error: `Variant not found for ${product.title} (${item.color} / ${item.size})` },
          { status: 400 }
        );
      }

      if (availableStock < qty) {
        return NextResponse.json(
          {
            error: `Insufficient stock for ${product.title} (${item.color} / ${item.size}). Available: ${availableStock}, Requested: ${qty}`,
          },
          { status: 400 }
        );
      }

      const unitPrice = Number(item.unitPrice ?? product.salePrice ?? product.basePrice ?? product.price) || 0;
      subtotal += unitPrice * qty;

      preparedItems.push({
        productDoc: product,
        matchedVariantIdx,
        matchedLegacyIdx,
        previousStock: availableStock,
        newStock: availableStock - qty,
        orderItem: {
          product: product._id,
          productId: product._id.toString(),
          title: product.title,
          slug: product.slug,
          image: product.images?.[0] || "/placeholder.jpg",
          price: unitPrice,
          unitPrice,
          quantity: qty,
          qty,
          size: item.size,
          color: item.color,
          colorName: item.color,
          sku: item.sku || (matchedVariantIdx !== -1 ? product.variants![matchedVariantIdx].sku : product.slug),
          styleId: (product as any).styleId || product.slug,
          purchasePrice: (product as any).purchasePrice || 0,
        },
      });
    }

    const totalDiscount = Math.max(0, Number(discountAmount) || 0);
    const totalTax = Math.max(0, Number(taxAmount) || 0);
    const totalShipping = Math.max(0, Number(shippingFee) || 0);
    const totalPrice = Math.max(0, subtotal - totalDiscount + totalTax + totalShipping);

    const actualPaid =
      paidAmount !== undefined && paidAmount !== ""
        ? Math.min(totalPrice, Math.max(0, Number(paidAmount)))
        : totalPrice;
    const dueBalance = Math.max(0, totalPrice - actualPaid);

    const paymentStatus =
      dueBalance === 0 ? "paid" : actualPaid > 0 ? "partial" : "pending";

    const timestampPart = Date.now().toString().slice(-6);
    const randomPart = Math.floor(100 + Math.random() * 900);
    const orderNumber = `${salesChannel === "offline" ? "POS" : "ORD"}-${timestampPart}-${randomPart}`;
    const invoiceNumber = `INV-${timestampPart}-${randomPart}`;

    // 2. Deduct stock & create StockMovement logs
    for (const p of preparedItems) {
      if (p.matchedVariantIdx !== -1) {
        p.productDoc.variants[p.matchedVariantIdx].stock = p.newStock;
      } else if (p.matchedLegacyIdx !== -1) {
        p.productDoc.variantsStock[p.matchedLegacyIdx].stock = p.newStock;
      }
      await p.productDoc.save();

      await StockMovement.create({
        product: p.productDoc._id,
        productTitle: p.productDoc.title,
        styleId: p.orderItem.styleId,
        sku: p.orderItem.sku,
        color: p.orderItem.color,
        size: p.orderItem.size,
        type: "sale",
        quantity: -p.orderItem.quantity,
        previousStock: p.previousStock,
        newStock: p.newStock,
        reference: `Order #${orderNumber}`,
        note: `${salesChannel.toUpperCase()} sale (${orderType})`,
        performedBy: actor.id,
        performedByName: actor.name || actor.email,
      });
    }

    // 3. Create Order
    const order = await Order.create({
      orderNumber,
      invoiceNumber,
      user: customerId || undefined,
      customerName: customerName.trim(),
      customerEmail: (customerEmail || "pos-walkin@aura-apparel.local").trim(),
      customerPhone: (customerPhone || "").trim(),
      items: preparedItems.map((p) => p.orderItem),
      shippingAddress: {
        street: salesChannel === "offline" ? "In-Store POS Counter" : "Standard Delivery",
        city: "Dhaka",
        state: "DH",
        postalCode: "1000",
        country: "Bangladesh",
      },
      paymentMethod,
      paymentStatus,
      orderStatus: salesChannel === "offline" ? "delivered" : "processing",
      orderType,
      salesChannel,
      advancePaid: actualPaid,
      dueBalance,
      subtotal,
      shippingFee: totalShipping,
      taxAmount: totalTax,
      discountAmount: totalDiscount,
      totalPrice,
      notes,
      createdBy: actor.id,
    });

    // 4. Record Wholesale Ledger if linked to a wholesale customer or bulk order
    if (customerId) {
      const customer = await User.findById(customerId).lean();
      if (customer) {
        const lastEntry = await WholesaleLedger.findOne({ customer: customerId })
          .sort({ createdAt: -1 })
          .lean();
        const prevBalance = lastEntry ? lastEntry.balanceAfter : 0;
        const afterPurchaseBalance = prevBalance + totalPrice;

        await WholesaleLedger.create({
          customer: customerId,
          customerName: customer.name,
          businessName: customer.businessName || customer.name,
          type: "purchase",
          orderId: order._id,
          invoiceNumber,
          debit: totalPrice,
          credit: 0,
          balanceAfter: afterPurchaseBalance,
          paymentMethod,
          reference: orderNumber,
          notes: `${salesChannel.toUpperCase()} wholesale order`,
          paymentDate: new Date(),
          recordedBy: actor.id,
          recordedByName: actor.name || actor.email,
        });

        if (actualPaid > 0) {
          await WholesaleLedger.create({
            customer: customerId,
            customerName: customer.name,
            businessName: customer.businessName || customer.name,
            type: "payment",
            orderId: order._id,
            invoiceNumber,
            debit: 0,
            credit: actualPaid,
            balanceAfter: Math.max(0, afterPurchaseBalance - actualPaid),
            paymentMethod,
            reference: orderNumber,
            receiptNumber: `RCP-${timestampPart}-${randomPart}`,
            notes: `Initial payment for ${invoiceNumber}`,
            paymentDate: new Date(),
            recordedBy: actor.id,
            recordedByName: actor.name || actor.email,
          });
        }
      }
    }

    await AuditLog.create({
      action: "CREATE_SALE",
      module: "sales",
      entityId: order._id.toString(),
      summary: `Created ${salesChannel.toUpperCase()} ${orderType} order #${orderNumber} (${totalPrice})`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to process sale" },
      { status: 500 }
    );
  }
}
