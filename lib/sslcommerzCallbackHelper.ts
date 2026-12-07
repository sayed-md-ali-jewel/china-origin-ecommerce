import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import PaymentTransaction from "@/models/PaymentTransaction";
import {
  getSSLCommerzConfig,
  validateSSLCommerzTransaction,
} from "@/lib/sslcommerz";
import { processValidatedOrder } from "@/lib/createOrder";

export async function extractSSLCommerzParams(req: Request): Promise<Record<string, string>> {
  const url = new URL(req.url);
  const out: Record<string, string> = {};
  url.searchParams.forEach((v, k) => {
    out[k] = v;
  });

  if (req.method === "POST") {
    const contentType = req.headers.get("content-type") || "";
    try {
      if (contentType.includes("application/x-www-form-urlencoded")) {
        const text = await req.text();
        const parsed = new URLSearchParams(text);
        parsed.forEach((v, k) => {
          out[k] = v;
        });
      } else if (contentType.includes("application/json")) {
        const json = await req.json();
        Object.entries(json || {}).forEach(([k, v]) => {
          out[k] = String(v ?? "");
        });
      } else {
        const form = await req.formData();
        form.forEach((v, k) => {
          out[k] = String(v ?? "");
        });
      }
    } catch {
      // Fall back to query params already extracted
    }
  }
  return out;
}

export async function processSSLCommerzSuccess(
  params: Record<string, string>,
  originUrl: string
) {
  const tranId = params.tran_id || "";
  const valId = params.val_id || "";

  if (!tranId || !valId) {
    return { ok: false, error: "Missing tran_id or val_id" };
  }

  await connectToDatabase();
  const tx = await PaymentTransaction.findOne({ tranId });
  if (!tx) {
    return { ok: false, error: "Transaction record not found" };
  }

  // Idempotent guard: already validated and paid
  if (tx.status === "paid") {
    return { ok: true, alreadyProcessed: true, orderId: String(tx.orderId) };
  }

  const config = await getSSLCommerzConfig(originUrl);
  const validation = await validateSSLCommerzTransaction(config, valId, {
    tranId: tx.tranId,
    amount: tx.amount,
    currency: tx.currency,
  });

  if (!validation.valid) {
    tx.status = "failed";
    tx.valId = valId;
    tx.validationStatus = validation.status;
    tx.validationData = validation.raw;
    tx.errorMessage = `Validation failed (${validation.status})`;
    await tx.save();

    if (tx.orderId) {
      await Order.findByIdAndUpdate(tx.orderId, {
        paymentStatus: "failed",
      });
    }

    return {
      ok: false,
      orderId: tx.orderId ? String(tx.orderId) : "",
      error: tx.errorMessage,
    };
  }

  let finalOrderId = tx.orderId ? String(tx.orderId) : "";

  if (!tx.orderId && tx.pendingOrderPayload) {
    const created = await processValidatedOrder(tx.pendingOrderPayload as any, {
      userId: tx.userId || undefined,
      commit: true,
      overridePaymentStatus: tx.isAdvance ? "partial" : "paid",
      overrideOrderStatus: "processing",
      overrideAdvancePaid: tx.amount,
    });
    const order = created.order!;
    finalOrderId = String(order._id);
    tx.orderId = order._id;
    tx.orderNumber = order.orderNumber;
    tx.pendingOrderPayload = null;
  } else if (tx.orderId) {
    const order = await Order.findById(tx.orderId);
    if (order) {
      if (tx.isAdvance && order.orderType === "bulk") {
        order.paymentStatus = "partial";
        order.advancePaid = tx.amount;
        order.dueBalance = Math.max(0, order.totalPrice - tx.amount);
      } else {
        order.paymentStatus = "paid";
        order.advancePaid = tx.amount;
        order.dueBalance = 0;
      }
      if (order.orderStatus === "pending" || (order.orderStatus as string) === "failed") {
        order.orderStatus = "processing";
      }
      await order.save();
    }
  }

  tx.status = "paid";
  tx.valId = validation.valId;
  tx.bankTranId = validation.bankTranId;
  tx.cardType = validation.cardType;
  tx.cardIssuer = validation.cardIssuer;
  tx.validationStatus = validation.status;
  tx.validationData = validation.raw;
  tx.errorMessage = "";
  await tx.save();

  return { ok: true, alreadyProcessed: false, orderId: finalOrderId };
}

export async function processSSLCommerzFailureOrCancel(
  params: Record<string, string>,
  outcome: "failed" | "cancelled"
) {
  const tranId = params.tran_id || "";
  if (!tranId) return { orderId: "" };

  await connectToDatabase();
  const tx = await PaymentTransaction.findOne({ tranId });
  if (!tx) return { orderId: "" };

  // Never downgrade an already-paid transaction
  if (tx.status === "paid") {
    return { orderId: String(tx.orderId) };
  }

  tx.status = outcome;
  tx.errorMessage =
    params.error ||
    (outcome === "cancelled"
      ? "Customer cancelled payment"
      : "Payment failed at gateway");
  await tx.save();

  if (tx.orderId) {
    await Order.findByIdAndUpdate(tx.orderId, {
      paymentStatus: outcome,
      orderStatus: outcome,
    });
  }

  return { orderId: tx.orderId ? String(tx.orderId) : "" };
}
