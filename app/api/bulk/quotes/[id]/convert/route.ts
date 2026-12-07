import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import BulkQuote from "@/models/BulkQuote";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { generateOrderNumber, generateInvoiceNumber } from "@/lib/utils";
import { calculateAdvanceAndBalance } from "@/lib/pricing";

interface Params {
  params: { id: string };
}

export async function POST(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: "You must be logged in to convert an approved quote into a bulk order." },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const quote = await BulkQuote.findById(params.id).populate("items.product");

    if (!quote) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    }

    if (quote.status !== "accepted") {
      return NextResponse.json(
        { error: `Quote cannot be converted. Status must be "accepted", currently "${quote.status}".` },
        { status: 400 }
      );
    }

    if (quote.convertedToOrder) {
      return NextResponse.json(
        { error: "This quote has already been converted into an order.", orderId: quote.orderId },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { paymentMethod = "bank_transfer", payAdvanceOnly = true } = body;

    const orderNumber = generateOrderNumber();
    const invoiceNumber = generateInvoiceNumber();

    // Build verified order items
    const orderItems = quote.items.map((item: any) => {
      const prod = item.product;
      const unitPrice = item.unitPrice || (prod ? prod.price : 0);
      return {
        product: prod?._id || item.product,
        title: prod?.title || item.title || "Bulk Fashion Item",
        slug: prod?.slug || "",
        image: prod?.images?.[0] || "/placeholder.jpg",
        price: unitPrice,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        isBulkTierApplied: true,
      };
    });

    const subtotal = quote.quotedPrice || orderItems.reduce((acc: number, it: any) => acc + it.price * it.quantity, 0);
    const totalPrice = subtotal;

    let advancePaid = 0;
    let dueBalance = 0;
    let paymentStatus: "pending" | "partial" | "paid" = "pending";

    if (payAdvanceOnly) {
      const adv = calculateAdvanceAndBalance(totalPrice, 40);
      advancePaid = adv.advanceAmount;
      dueBalance = adv.balanceDue;
      paymentStatus = paymentMethod === "stripe" ? "partial" : "pending";
    }

    const order = await Order.create({
      orderNumber,
      user: (session.user as any).id,
      customerName: quote.guestName || session.user.name || quote.companyName,
      customerEmail: quote.guestEmail || session.user.email,
      customerPhone: quote.guestPhone || "",
      items: orderItems,
      shippingAddress: {
        street: quote.deliveryAddress,
        city: "Business Facility",
        state: "State",
        postalCode: "00000",
        country: "United States",
      },
      paymentMethod,
      paymentStatus,
      orderStatus: "processing",
      orderType: "bulk",
      quoteId: quote._id,
      advancePaid,
      dueBalance,
      invoiceNumber,
      subtotal,
      shippingFee: 0,
      discountAmount: 0,
      totalPrice,
      notes: `Converted from Bulk Quote #${quote.quoteNumber}. Client: ${quote.companyName}`,
    });

    quote.convertedToOrder = true;
    quote.orderId = order._id;
    await quote.save();

    return NextResponse.json({
      message: "Quotation successfully converted to order",
      orderId: order._id,
      orderNumber: order.orderNumber,
      invoiceNumber: order.invoiceNumber,
      totalPrice: order.totalPrice,
      advancePaid: order.advancePaid,
      dueBalance: order.dueBalance,
    });
  } catch (error: any) {
    console.error("Convert quote error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to convert quote to order" },
      { status: 500 }
    );
  }
}

