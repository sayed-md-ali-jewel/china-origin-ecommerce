import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import PaymentTransaction from "@/models/PaymentTransaction";
import { getSSLCommerzConfig, initiateSSLCommerzSession } from "@/lib/sslcommerz";
import { processValidatedOrder } from "@/lib/createOrder";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();
    const { orderId, orderPayload, isAdvance = false } = body;

    if (!orderId && !orderPayload) {
      return NextResponse.json(
        { error: "orderId or orderPayload is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const origin = new URL(req.url).origin;
    const config = await getSSLCommerzConfig(origin);
    const userId = session?.user ? String((session.user as any).id || "") : "";

    let payableAmount = 0;
    let customerName = "Customer";
    let customerEmail = "customer@example.com";
    let customerPhone = "01700000000";
    let street = "Dhaka";
    let city = "Dhaka";
    let postalCode = "1200";
    let country = "Bangladesh";
    let productNames = "China Origin Order";
    let numItems = 1;
    let tranId = "";
    let resolvedOrderId: any = undefined;
    let resolvedOrderNumber = "";
    let isBulkAdvance = false;

    if (orderId) {
      const order = await Order.findById(orderId);
      if (!order) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }
      if (order.paymentStatus === "paid") {
        return NextResponse.json(
          { error: "This order has already been paid." },
          { status: 409 }
        );
      }

      isBulkAdvance = Boolean(order.orderType === "bulk" && isAdvance);
      payableAmount = isBulkAdvance
        ? Math.round(order.totalPrice * 0.4)
        : Math.round(order.totalPrice);
      customerName = order.customerName || customerName;
      customerEmail = order.customerEmail || customerEmail;
      customerPhone = order.customerPhone || customerPhone;
      street = order.shippingAddress?.street || street;
      city = order.shippingAddress?.city || city;
      postalCode = order.shippingAddress?.postalCode || postalCode;
      country = order.shippingAddress?.country || country;
      productNames = (order.items || [])
        .map((i: any) => i.title)
        .filter(Boolean)
        .join(", ");
      numItems = (order.items || []).reduce(
        (sum: number, i: any) => sum + (i.quantity || 1),
        0
      );
      resolvedOrderId = order._id;
      resolvedOrderNumber = order.orderNumber;
      tranId = `SSL-${order.orderNumber}-${Date.now().toString(36).toUpperCase()}`;
    } else {
      // Validate cart & compute payable amount WITHOUT creating Order or deducting stock yet
      let preview: any;
      try {
        preview = await processValidatedOrder(orderPayload, {
          userId: userId || undefined,
          commit: false,
        });
      } catch (valErr: any) {
        return NextResponse.json(
          { error: valErr.message || "Invalid order details" },
          { status: 400 }
        );
      }

      isBulkAdvance = Boolean(preview.orderType === "bulk" && isAdvance);
      payableAmount = isBulkAdvance
        ? Math.round(preview.totalPrice * 0.4)
        : Math.round(preview.totalPrice);
      customerName = preview.customerName || customerName;
      customerEmail = preview.customerEmail || customerEmail;
      customerPhone = preview.customerPhone || customerPhone;
      street = preview.shippingAddress?.street || street;
      city = preview.shippingAddress?.city || city;
      postalCode = preview.shippingAddress?.postalCode || postalCode;
      country = preview.shippingAddress?.country || country;
      productNames = (preview.items || [])
        .map((i: any) => i.title)
        .filter(Boolean)
        .join(", ");
      numItems = (preview.items || []).reduce(
        (sum: number, i: any) => sum + (i.quantity || 1),
        0
      );
      tranId = `SSL-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;
    }

    if (payableAmount <= 0) {
      return NextResponse.json(
        { error: "Invalid payable order amount" },
        { status: 400 }
      );
    }

    const tx = await PaymentTransaction.create({
      orderId: resolvedOrderId,
      orderNumber: resolvedOrderNumber,
      userId,
      pendingOrderPayload: orderId ? null : orderPayload,
      tranId,
      provider: "sslcommerz",
      environment: config.environment,
      paymentMethod: "sslcommerz",
      amount: payableAmount,
      currency: "BDT",
      status: "pending",
      customerName,
      customerEmail,
      customerPhone,
      isAdvance: isBulkAdvance,
    });

    try {
      const gatewaySession = await initiateSSLCommerzSession({
        config,
        tranId,
        amount: payableAmount,
        currency: "BDT",
        customerName,
        customerEmail,
        customerPhone,
        street,
        city,
        postalCode,
        country,
        productNames,
        numItems,
      });

      return NextResponse.json({
        gatewayPageUrl: gatewaySession.gatewayPageUrl,
        tranId,
      });
    } catch (gatewayErr: any) {
      tx.status = "failed";
      tx.errorMessage = gatewayErr.message || "Gateway session creation failed";
      await tx.save();

      console.error("[SSLCommerz Init Error]", {
        orderNumber: resolvedOrderNumber || "PRE_ORDER",
        tranId,
        environment: config.environment,
        reason: gatewayErr.message,
      });

      return NextResponse.json(
        { error: gatewayErr.message || "Unable to initiate SSLCommerz payment" },
        { status: 502 }
      );
    }
  } catch (error: any) {
    console.error("[SSLCommerz Init Exception]", error?.message);
    return NextResponse.json(
      { error: error?.message || "Failed to initialize payment session" },
      { status: 500 }
    );
  }
}
