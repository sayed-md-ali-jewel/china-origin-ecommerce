import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import CourierShipment from "@/models/CourierShipment";
import CourierTransaction from "@/models/CourierTransaction";
import CourierConfig from "@/models/CourierConfig";
import {
  CourierProviderName,
  TERMINAL_SHIPMENT_STATUSES,
  mapCourierStatus,
  mapShipmentStatusToOrderStatus,
} from "./constants";
import { getProviderConfig } from "./config.service";
import { steadfastService } from "./providers/steadfast.service";
import { pathaoService } from "./providers/pathao.service";

export function calculateOrderCodAmount(order: {
  paymentStatus?: string;
  dueBalance?: number;
  totalPrice?: number;
}): number {
  if (order.paymentStatus === "paid") return 0;
  if (order.dueBalance && order.dueBalance > 0) {
    return Math.max(0, Math.round(order.dueBalance));
  }
  return Math.max(0, Math.round(order.totalPrice || 0));
}

export interface BookShipmentInput {
  orderId: string;
  provider: CourierProviderName;
  storeId?: string;
  recipientName?: string;
  recipientPhone?: string;
  recipientAddress?: string;
  recipientCity?: number;
  recipientZone?: number;
  recipientArea?: number;
  cityName?: string;
  zoneName?: string;
  areaName?: string;
  codAmount?: number;
  weight?: number;
  note?: string;
  itemDescription?: string;
  allowReplacement?: boolean;
}

export async function bookSingleShipment(input: BookShipmentInput) {
  await connectToDatabase();

  const order = await Order.findById(input.orderId);
  if (!order) {
    throw new Error("Order not found");
  }

  // Prevent duplicate active bookings for the same order & provider
  const existingActive = await CourierShipment.findOne({
    orderId: order._id,
    courierProvider: input.provider,
    currentStatus: { $nin: ["cancelled", "failed"] },
  });

  if (existingActive && !input.allowReplacement) {
    throw new Error(
      `Order #${order.orderNumber} already has an active ${input.provider.toUpperCase()} shipment (${existingActive.consignmentId || existingActive.trackingCode})`
    );
  }

  const defaultAddress = [
    order.shippingAddress?.street,
    order.shippingAddress?.city,
    order.shippingAddress?.state,
    order.shippingAddress?.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  const recipientName = (input.recipientName || order.customerName || "Customer").trim();
  const recipientPhone = (input.recipientPhone || order.customerPhone || "01700000000").trim();
  const recipientAddress = (
    input.recipientAddress ||
    defaultAddress ||
    "Dhaka, Bangladesh"
  ).trim();
  const codAmount =
    typeof input.codAmount === "number"
      ? Math.max(0, Math.round(input.codAmount))
      : calculateOrderCodAmount(order);
  const weight = input.weight && input.weight > 0 ? input.weight : 0.5;
  const totalQty = (order.items || []).reduce(
    (s: number, it: any) => s + (it.quantity || it.qty || 1),
    0
  );
  const itemDescription =
    input.itemDescription ||
    (order.items || [])
      .map((i: any) => i.title)
      .filter(Boolean)
      .join(", ")
      .slice(0, 120) ||
    "Apparel Order";

  const invoice = order.invoiceNumber || order.orderNumber;
  let booking: {
    consignmentId: string;
    trackingCode: string;
    status: string;
    deliveryCharge: number;
    raw: any;
  };
  let resolvedStoreId = input.storeId || "";

  if (input.provider === "steadfast") {
    const sfCfg = await getProviderConfig("steadfast");
    if (!sfCfg.isActive) {
      throw new Error("Steadfast Courier is currently disabled in settings");
    }
    booking = await steadfastService.createOrder(
      {
        invoice,
        recipient_name: recipientName,
        recipient_phone: recipientPhone,
        recipient_address: recipientAddress,
        cod_amount: codAmount,
        note: input.note ?? order.notes ?? "",
        recipient_email: order.customerEmail || undefined,
        item_description: itemDescription,
        total_lot: totalQty || 1,
      },
      { orderId: String(order._id) }
    );
  } else {
    const ptCfg = await getProviderConfig("pathao");
    if (!ptCfg.isActive) {
      throw new Error("Pathao Courier is currently disabled in settings");
    }
    resolvedStoreId = resolvedStoreId || ptCfg.storeId;
    if (!resolvedStoreId) {
      throw new Error("Pathao Store ID is required");
    }
    booking = await pathaoService.createOrder(
      {
        store_id: Number(resolvedStoreId),
        merchant_order_id: order.orderNumber,
        recipient_name: recipientName,
        recipient_phone: recipientPhone,
        recipient_address: recipientAddress,
        recipient_city: input.recipientCity || 1,
        recipient_zone: input.recipientZone || 1,
        recipient_area: input.recipientArea || undefined,
        delivery_type: 48,
        item_type: 2,
        special_instruction: input.note ?? order.notes ?? "",
        item_quantity: totalQty || 1,
        item_weight: weight,
        amount_to_collect: codAmount,
        item_description: itemDescription,
      },
      { orderId: String(order._id) }
    );
  }

  const normalized = mapCourierStatus(input.provider, booking.status);

  const shipment = await CourierShipment.create({
    orderId: order._id,
    orderNumber: order.orderNumber,
    courierProvider: input.provider,
    storeId: resolvedStoreId,
    invoice,
    consignmentId: booking.consignmentId,
    trackingCode: booking.trackingCode || booking.consignmentId,
    recipientName,
    recipientPhone,
    recipientAddress,
    city: input.cityName || order.shippingAddress?.state || "",
    zone: input.zoneName || "",
    area: input.areaName || order.shippingAddress?.city || "",
    cityId: input.recipientCity || 0,
    zoneId: input.recipientZone || 0,
    areaId: input.recipientArea || 0,
    codAmount,
    deliveryCharge: booking.deliveryCharge || 0,
    weight,
    itemDescription,
    note: input.note ?? order.notes ?? "",
    currentStatus: normalized,
    courierStatus: booking.status,
    bookingResponse: booking.raw,
    trackingHistory: [
      {
        status: booking.status,
        normalizedStatus: normalized,
        message: `Parcel booked with ${input.provider.toUpperCase()} (CID: ${booking.consignmentId})`,
        timestamp: new Date(),
      },
    ],
    bookedAt: new Date(),
    lastSyncedAt: new Date(),
  });

  // Update Order courier summary fields
  order.courierProvider = input.provider;
  order.courierConsignmentId = shipment.consignmentId;
  order.courierTrackingCode = shipment.trackingCode;
  order.courierStatus = shipment.courierStatus;
  if (order.orderStatus === "pending" || order.orderStatus === "processing") {
    order.orderStatus = "shipped";
    order.shippedAt = order.shippedAt || new Date();
  }
  await order.save();

  // Record delivery charge transaction if known
  if (shipment.deliveryCharge > 0) {
    await CourierTransaction.findOneAndUpdate(
      {
        courierProvider: input.provider,
        paymentId: `DC-${shipment.consignmentId || shipment._id}`,
      },
      {
        $setOnInsert: {
          courierProvider: input.provider,
          paymentId: `DC-${shipment.consignmentId || shipment._id}`,
          orderId: order._id,
          shipmentId: shipment._id,
          orderNumber: order.orderNumber,
          transactionAmount: shipment.deliveryCharge,
          transactionType: "delivery_charge",
          paymentStatus: "pending",
          transactionDate: new Date(),
          notes: `Estimated delivery charge for #${order.orderNumber}`,
        },
      },
      { upsert: true }
    );
  }

  return { shipment, order };
}

export async function refreshShipmentStatus(shipmentId: string) {
  await connectToDatabase();
  const shipment = await CourierShipment.findById(shipmentId);
  if (!shipment) {
    throw new Error("Shipment not found");
  }

  let rawStatus = shipment.courierStatus;
  let rawPayload: any = null;

  if (shipment.courierProvider === "steadfast") {
    if (shipment.consignmentId) {
      const res = await steadfastService.getStatusByConsignmentId(shipment.consignmentId, {
        orderId: String(shipment.orderId),
        shipmentId: String(shipment._id),
      });
      rawStatus = res.deliveryStatus;
      rawPayload = res.raw;
    } else if (shipment.invoice) {
      const res = await steadfastService.getStatusByInvoice(shipment.invoice, {
        orderId: String(shipment.orderId),
        shipmentId: String(shipment._id),
      });
      rawStatus = res.deliveryStatus;
      rawPayload = res.raw;
    }
  } else {
    const res = await pathaoService.getOrderInfo(shipment.consignmentId, {
      orderId: String(shipment.orderId),
      shipmentId: String(shipment._id),
    });
    rawStatus = res.orderStatus;
    rawPayload = res.raw;
  }

  const normalized = mapCourierStatus(shipment.courierProvider, rawStatus);
  const statusChanged =
    shipment.courierStatus !== rawStatus || shipment.currentStatus !== normalized;

  shipment.courierStatus = rawStatus;
  shipment.currentStatus = normalized;
  shipment.trackingResponse = rawPayload;
  shipment.lastSyncedAt = new Date();

  if (statusChanged) {
    shipment.trackingHistory.push({
      status: rawStatus,
      normalizedStatus: normalized,
      message: `Status updated to ${rawStatus}`,
      timestamp: new Date(),
    });
  }
  await shipment.save();

  // Sync order status based on business rules
  const mappedOrderStatus = mapShipmentStatusToOrderStatus(normalized);
  if (mappedOrderStatus) {
    const order = await Order.findById(shipment.orderId);
    if (order) {
      order.courierStatus = rawStatus;
      if (order.orderStatus !== "cancelled" && order.orderStatus !== "delivered") {
        order.orderStatus = mappedOrderStatus;
        if (mappedOrderStatus === "delivered") {
          order.deliveredAt = order.deliveredAt || new Date();
          if (order.paymentMethod === "cod" && shipment.codAmount > 0) {
            await CourierTransaction.findOneAndUpdate(
              {
                courierProvider: shipment.courierProvider,
                paymentId: `COD-${shipment.consignmentId || shipment._id}`,
              },
              {
                $setOnInsert: {
                  courierProvider: shipment.courierProvider,
                  paymentId: `COD-${shipment.consignmentId || shipment._id}`,
                  orderId: order._id,
                  shipmentId: shipment._id,
                  orderNumber: order.orderNumber,
                  transactionAmount: shipment.codAmount,
                  transactionType: "cod_settlement",
                  paymentStatus: "pending",
                  transactionDate: new Date(),
                  notes: `COD collected on delivery for #${order.orderNumber}`,
                },
              },
              { upsert: true }
            );
          }
        }
      }
      await order.save();
    }
  }

  return shipment;
}

// Guard against overlapping sync jobs
let syncInProgress = false;

export async function syncPendingShipments(limit = 50) {
  if (syncInProgress) {
    return { skipped: true, reason: "Sync job already running", synced: 0, failed: 0 };
  }
  syncInProgress = true;
  try {
    await connectToDatabase();
    const candidates = await CourierShipment.find({
      currentStatus: { $nin: TERMINAL_SHIPMENT_STATUSES },
    })
      .sort({ lastSyncedAt: 1 })
      .limit(limit)
      .select("_id courierProvider");

    let synced = 0;
    let failed = 0;
    const errors: Array<{ shipmentId: string; error: string }> = [];

    for (const item of candidates) {
      try {
        await refreshShipmentStatus(String(item._id));
        synced++;
      } catch (err: any) {
        failed++;
        errors.push({ shipmentId: String(item._id), error: err?.message || "Sync failed" });
      }
    }

    await CourierConfig.updateMany(
      { provider: { $in: ["steadfast", "pathao"] } },
      { $set: { lastSyncAt: new Date() } }
    );

    return { skipped: false, total: candidates.length, synced, failed, errors };
  } finally {
    syncInProgress = false;
  }
}

export async function bookBulkShipments(params: {
  orderIds: string[];
  provider: CourierProviderName;
  storeId?: string;
  recipientCity?: number;
  recipientZone?: number;
  weight?: number;
}) {
  const succeeded: Array<{ orderId: string; orderNumber: string; consignmentId: string; trackingCode: string }> = [];
  const failed: Array<{ orderId: string; error: string }> = [];

  // Process with controlled concurrency of 3 to avoid rate limits & preserve duplicate protection
  const queue = [...params.orderIds];
  const workerCount = Math.min(3, queue.length);

  await Promise.all(
    Array.from({ length: workerCount }).map(async () => {
      while (queue.length > 0) {
        const orderId = queue.shift();
        if (!orderId) break;
        try {
          const { shipment, order } = await bookSingleShipment({
            orderId,
            provider: params.provider,
            storeId: params.storeId,
            recipientCity: params.recipientCity,
            recipientZone: params.recipientZone,
            weight: params.weight,
          });
          succeeded.push({
            orderId: String(order._id),
            orderNumber: order.orderNumber,
            consignmentId: shipment.consignmentId,
            trackingCode: shipment.trackingCode,
          });
        } catch (err: any) {
          failed.push({
            orderId,
            error: err?.message || "Booking failed",
          });
        }
      }
    })
  );

  return { succeeded, failed };
}
