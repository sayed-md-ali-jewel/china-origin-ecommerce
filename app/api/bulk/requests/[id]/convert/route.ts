import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import BulkRequest from "@/models/BulkRequest";
import Product from "@/models/Product";
import Order from "@/models/Order";
import { resolvePrice, calculateBulkTierDiscount } from "@/lib/pricing";
import { generateOrderNumber, generateInvoiceNumber } from "@/lib/utils";

interface Params {
  params: { id: string };
}

export async function POST(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const bulkReq = await BulkRequest.findById(params.id).populate("product");
    if (!bulkReq) {
      return NextResponse.json({ error: "Bulk request not found" }, { status: 404 });
    }

    const product = bulkReq.product as any;
    if (!product) {
      return NextResponse.json({ error: "Associated product not found" }, { status: 404 });
    }

    const quantity = bulkReq.estimatedQty || 20;
    const basePrice = resolvePrice(product);

    // Apply bulk tier discount if available
    let unitPrice = basePrice;
    let isBulkTierApplied = false;
    if (product.bulkTiers && product.bulkTiers.length > 0) {
      const discountCalc = calculateBulkTierDiscount(basePrice, quantity, product.bulkTiers);
      if (discountCalc.discountPercent > 0) {
        unitPrice = discountCalc.discountedUnitPrice;
        isBulkTierApplied = true;
      }
    }

    const subtotal = Math.round(unitPrice * quantity * 100) / 100;
    const orderNumber = generateOrderNumber();
    const invoiceNumber = generateInvoiceNumber();

    const order = await Order.create({
      orderNumber,
      customerName: bulkReq.name,
      customerEmail: `${bulkReq.name.toLowerCase().replace(/[^a-z0-9]/g, "")}@bulkclient.com`,
      customerPhone: bulkReq.phone,
      items: [
        {
          product: product._id,
          productId: product._id.toString(),
          title: product.title,
          slug: product.slug,
          image: product.images?.[0] || "/placeholder.jpg",
          price: unitPrice,
          unitPrice,
          quantity,
          qty: quantity,
          size: "Bulk Assorted",
          color: "Standard",
          colorName: "Standard",
          sku: `${(product.slug || "PRD").toUpperCase().slice(0, 6)}-BLK-MIX`,
          isBulkTierApplied,
        },
      ],
      shippingAddress: {
        street: "Bulk Delivery Address Required",
        city: "Dhaka",
        state: "Dhaka Division",
        postalCode: "1200",
        country: "Bangladesh",
      },
      paymentMethod: "bank_transfer",
      paymentStatus: "pending",
      orderStatus: "processing",
      orderType: "bulk",
      subtotal,
      shippingFee: 0,
      discountAmount: 0,
      totalPrice: subtotal,
      advancePaid: Math.round(subtotal * 0.4 * 100) / 100,
      dueBalance: Math.round(subtotal * 0.6 * 100) / 100,
      notes: `Converted from Bulk Request #${bulkReq._id}. Company: ${bulkReq.company || "N/A"}. Note: ${bulkReq.message || ""}`,
    });

    // Update bulk request status
    bulkReq.status = "confirmed";
    bulkReq.adminNotes = `${bulkReq.adminNotes || ""}\nConverted to Order #${order.orderNumber}`.trim();
    await bulkReq.save();

    return NextResponse.json({
      message: "Bulk request successfully converted to order",
      orderId: order._id,
      orderNumber: order.orderNumber,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to convert bulk request to order" },
      { status: 500 }
    );
  }
}

