import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import PaymentTransaction from "@/models/PaymentTransaction";
import AuditLog from "@/models/AuditLog";
import { sendEmail, buildOrderStatusEmail } from "@/lib/email";

interface Params {
  params: { id: string };
}

export async function GET(req: Request, { params }: Params) {
  try {
    await connectToDatabase();
    const session = await getServerSession(authOptions);
    const { id } = params;

    const query: any = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { $or: [{ orderNumber: id }, { invoiceNumber: id }] };

    const order = await Order.findOne(query)
      .populate("user", "name email phone businessName role createdAt")
      .populate("quoteId")
      .lean();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (session?.user) {
      const isOwner =
        order.user && (order.user as any)._id?.toString() === (session.user as any).id;
      const isAdmin = ["admin", "manager", "sales_staff"].includes(
        (session.user as any).role
      );
      if (!isOwner && !isAdmin) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }
    }

    const isStaff =
      session?.user &&
      ["admin", "manager", "sales_staff"].includes((session.user as any).role);

    if (isStaff) {
      const [paymentTransactions, previousOrdersCount, auditLogs] = await Promise.all([
        PaymentTransaction.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
        order.user
          ? Order.countDocuments({
              user: (order.user as any)._id || order.user,
              _id: { $ne: order._id },
            })
          : Order.countDocuments({
              customerEmail: order.customerEmail,
              _id: { $ne: order._id },
            }),
        AuditLog.find({ entityId: String(order._id) }).sort({ createdAt: -1 }).limit(50).lean(),
      ]);

      return NextResponse.json({
        ...order,
        paymentTransactions,
        previousOrdersCount,
        auditLogs,
      });
    }

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch order" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !["admin", "manager", "sales_staff"].includes(actor.role)) {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();
    const {
      orderStatus,
      paymentStatus,
      advancePaid,
      dueBalance,
      shippingAddress,
      billingAddress,
      notes,
      packingInstructions,
      deliveryInstructions,
      poNumber,
      shippingMethod,
      estimatedDeliveryDate,
      addAdminNote,
      updateItems,
      recordPayment,
      processRefund,
      cancelOrder,
      sendConfirmation,
    } = body;

    const order = await Order.findById(params.id);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const actorName = actor.name || "Admin";
    const actorRole = actor.role || "admin";
    const previousStatus = order.orderStatus;

    const pushActivity = (type: string, description: string, metadata?: Record<string, any>) => {
      if (!order.activityTimeline) order.activityTimeline = [];
      order.activityTimeline.push({
        type,
        description,
        actorName,
        actorRole,
        createdAt: new Date(),
        metadata: metadata || {},
      });
    };

    if (orderStatus && orderStatus !== order.orderStatus) {
      order.orderStatus = orderStatus;
      if (orderStatus === "shipped" && !order.shippedAt) {
        order.shippedAt = new Date();
      }
      if ((orderStatus === "delivered" || orderStatus === "completed") && !order.deliveredAt) {
        order.deliveredAt = new Date();
      }
      pushActivity(
        "STATUS_CHANGED",
        `Order status updated from ${previousStatus.toUpperCase()} to ${orderStatus.toUpperCase()}`,
        { from: previousStatus, to: orderStatus }
      );
    }

    if (paymentStatus && paymentStatus !== order.paymentStatus) {
      const prevPay = order.paymentStatus;
      order.paymentStatus = paymentStatus;
      if (paymentStatus === "paid") {
        order.advancePaid = order.totalPrice;
        order.dueBalance = 0;
      }
      pushActivity(
        "PAYMENT_STATUS_CHANGED",
        `Payment status updated from ${prevPay.toUpperCase()} to ${paymentStatus.toUpperCase()}`
      );
    }

    if (advancePaid !== undefined) order.advancePaid = Number(advancePaid);
    if (dueBalance !== undefined) order.dueBalance = Number(dueBalance);

    if (shippingAddress) {
      order.shippingAddress = { ...order.shippingAddress, ...shippingAddress };
      pushActivity("SHIPPING_ADDRESS_UPDATED", "Updated shipping address");
    }
    if (billingAddress) {
      order.billingAddress = { ...(order.billingAddress || {}), ...billingAddress };
      pushActivity("BILLING_ADDRESS_UPDATED", "Updated billing address");
    }

    if (notes !== undefined) order.notes = String(notes);
    if (packingInstructions !== undefined)
      order.packingInstructions = String(packingInstructions);
    if (deliveryInstructions !== undefined)
      order.deliveryInstructions = String(deliveryInstructions);
    if (poNumber !== undefined) order.poNumber = String(poNumber);
    if (shippingMethod !== undefined) order.shippingMethod = String(shippingMethod);
    if (estimatedDeliveryDate !== undefined) {
      order.estimatedDeliveryDate = estimatedDeliveryDate
        ? new Date(estimatedDeliveryDate)
        : undefined;
    }

    if (typeof addAdminNote === "string" && addAdminNote.trim()) {
      if (!order.adminNotes) order.adminNotes = [];
      order.adminNotes.push({
        text: addAdminNote.trim(),
        authorName: actorName,
        authorRole: actorRole,
        createdAt: new Date(),
      });
      pushActivity("ADMIN_NOTE_ADDED", `Internal note added: "${addAdminNote.trim().slice(0, 80)}"`);
    }

    if (Array.isArray(updateItems) && updateItems.length > 0) {
      order.items = updateItems.map((it: any) => ({
        ...it,
        quantity: Math.max(1, Number(it.quantity ?? it.qty ?? 1)),
        price: Number(it.price ?? it.unitPrice ?? 0),
        unitPrice: Number(it.unitPrice ?? it.price ?? 0),
      }));
      const newSubtotal = order.items.reduce(
        (sum: number, it: any) => sum + Number(it.unitPrice ?? it.price) * Number(it.quantity),
        0
      );
      order.subtotal = newSubtotal;
      order.totalPrice = Math.max(
        0,
        newSubtotal +
          Number(order.shippingFee || 0) +
          Number(order.taxAmount || 0) -
          Number(order.discountAmount || 0)
      );
      const paid = Number(order.advancePaid || 0);
      order.dueBalance = Math.max(0, order.totalPrice - paid);
      pushActivity(
        "ITEMS_UPDATED",
        `Order items modified (${order.items.length} line items, new total ${order.totalPrice})`
      );
    }

    if (recordPayment && Number(recordPayment.amount) > 0) {
      const amount = Number(recordPayment.amount);
      const method = String(recordPayment.method || order.paymentMethod || "cash");
      const ref = String(recordPayment.reference || `MAN-${Date.now()}`);
      const tranId = `TXN-${order.orderNumber}-${Date.now().toString(36).toUpperCase()}`;

      await PaymentTransaction.create({
        orderId: order._id,
        orderNumber: order.orderNumber,
        transactionId: tranId,
        gateway: method === "sslcommerz" ? "sslcommerz" : "manual",
        environment: "live",
        amount,
        currency: "BDT",
        status: "paid",
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone || "",
        bankTranId: ref,
        cardType: method.toUpperCase(),
        validatedAt: new Date(),
      });

      const currentPaid =
        order.paymentStatus === "paid"
          ? order.totalPrice
          : Number(order.advancePaid || 0);
      const nextPaid = currentPaid + amount;
      order.advancePaid = nextPaid;
      order.dueBalance = Math.max(0, order.totalPrice - nextPaid);
      order.paymentStatus = order.dueBalance <= 0 ? "paid" : "partial";

      pushActivity(
        "PAYMENT_RECORDED",
        `Recorded payment of ${amount} via ${method.toUpperCase()} (Ref: ${ref})`,
        { amount, method, tranId }
      );
    }

    if (processRefund && Number(processRefund.amount) > 0) {
      const amount = Number(processRefund.amount);
      const maxRefundable = Math.max(
        0,
        (order.paymentStatus === "paid" ? order.totalPrice : Number(order.advancePaid || 0)) -
          Number(order.refundAmount || 0)
      );
      if (amount > maxRefundable && maxRefundable > 0) {
        return NextResponse.json(
          { error: `Refund amount exceeds refundable balance (${maxRefundable})` },
          { status: 400 }
        );
      }

      order.refundAmount = Number(order.refundAmount || 0) + amount;
      order.refundReason = String(processRefund.reason || "Admin processed refund");
      order.refundMethod = String(processRefund.method || order.paymentMethod);
      order.refundTransactionId = String(
        processRefund.transactionId || `RFD-${Date.now().toString(36).toUpperCase()}`
      );
      order.refundDate = new Date();
      order.isReturned = true;
      order.returnReason = order.refundReason;
      if (order.refundAmount >= (order.advancePaid || order.totalPrice)) {
        order.paymentStatus = "refunded";
      }

      pushActivity(
        "REFUND_PROCESSED",
        `Processed refund of ${amount} (${order.refundReason})`,
        { amount, refundTransactionId: order.refundTransactionId }
      );
    }

    if (cancelOrder) {
      if (order.orderStatus === "cancelled") {
        return NextResponse.json({ error: "Order is already cancelled" }, { status: 400 });
      }
      order.orderStatus = "cancelled";
      order.cancellationReason = String(cancelOrder.reason || "Cancelled by admin");
      order.cancelledBy = actorName;
      order.cancelledAt = new Date();
      pushActivity("ORDER_CANCELLED", `Order cancelled: ${order.cancellationReason}`);
    }

    if (sendConfirmation && order.customerEmail) {
      await sendEmail({
        to: order.customerEmail,
        subject: `Order Confirmation #${order.orderNumber}`,
        html: buildOrderStatusEmail(
          order.orderNumber,
          order.orderStatus,
          order.customerName || "Customer"
        ),
      }).catch(console.error);
      pushActivity("CONFIRMATION_SENT", `Sent order confirmation email to ${order.customerEmail}`);
    }

    await order.save();

    await AuditLog.create({
      action: cancelOrder
        ? "ORDER_CANCELLED"
        : processRefund
        ? "ORDER_REFUNDED"
        : recordPayment
        ? "ORDER_PAYMENT_RECORDED"
        : "ORDER_UPDATED",
      module: "sales",
      entityId: String(order._id),
      summary: `Updated Order #${order.orderNumber}`,
      actorId: actor.id || undefined,
      actorName,
      actorRole,
    });

    if (orderStatus && orderStatus !== previousStatus && order.customerEmail) {
      sendEmail({
        to: order.customerEmail,
        subject: `Order Update #${order.orderNumber} - Status: ${orderStatus.toUpperCase()}`,
        html: buildOrderStatusEmail(
          order.orderNumber,
          orderStatus,
          order.customerName || "Customer"
        ),
      }).catch(console.error);
    }

    const [paymentTransactions, auditLogs] = await Promise.all([
      PaymentTransaction.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
      AuditLog.find({ entityId: String(order._id) }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    return NextResponse.json({
      message: "Order updated successfully",
      order: {
        ...order.toObject(),
        paymentTransactions,
        auditLogs,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update order" },
      { status: 500 }
    );
  }
}
