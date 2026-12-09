export type CourierProviderName = "steadfast" | "pathao";

export type NormalizedShipmentStatus =
  | "pending"
  | "booked"
  | "picked_up"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "partial_delivered"
  | "cancelled"
  | "returned"
  | "on_hold"
  | "failed";

export const TERMINAL_SHIPMENT_STATUSES: NormalizedShipmentStatus[] = [
  "delivered",
  "partial_delivered",
  "cancelled",
  "returned",
];

export const COURIER_DEFAULT_URLS = {
  steadfast: "https://portal.packzy.com/api/v1",
  pathaoSandbox: "https://courier-api-sandbox.pathao.com",
  pathaoLive: "https://api-hermes.pathao.com",
};

export function mapSteadfastStatus(rawStatus?: string | null): NormalizedShipmentStatus {
  const s = String(rawStatus || "").trim().toLowerCase();
  if (!s) return "pending";
  if (s === "in_review" || s === "pending") return "booked";
  if (s === "delivered" || s === "delivered_approval_pending") return "delivered";
  if (s === "partial_delivered" || s === "partial_delivered_approval_pending") {
    return "partial_delivered";
  }
  if (s === "cancelled" || s === "cancelled_approval_pending") return "cancelled";
  if (s === "hold") return "on_hold";
  if (s.includes("return")) return "returned";
  if (s.includes("picked")) return "picked_up";
  if (s.includes("transit") || s.includes("hub") || s.includes("sorting")) return "in_transit";
  if (s.includes("out_for_delivery")) return "out_for_delivery";
  if (s === "unknown") return "pending";
  return "in_transit";
}

export function mapPathaoStatus(rawStatus?: string | null): NormalizedShipmentStatus {
  const s = String(rawStatus || "").trim().toLowerCase();
  if (!s) return "pending";
  if (s === "pending" || s === "pickup_requested" || s === "assigned_for_pickup") return "booked";
  if (s === "picked" || s === "pickup_failed" === false && s.includes("picked")) return "picked_up";
  if (s === "at_the_sorting_hub" || s === "in_transit" || s === "received_at_last_mile_hub") {
    return "in_transit";
  }
  if (s === "assigned_for_delivery" || s === "out_for_delivery") return "out_for_delivery";
  if (s === "delivered") return "delivered";
  if (s === "partial_delivery" || s === "partial_delivered") return "partial_delivered";
  if (s === "return" || s === "returned" || s === "return_ongoing" || s === "delivered_return") {
    return "returned";
  }
  if (s === "pickup_cancelled" || s === "cancelled" || s === "payment_invoice") return "cancelled";
  if (s === "hold" || s === "on_hold") return "on_hold";
  if (s.includes("fail")) return "failed";
  return "in_transit";
}

export function mapCourierStatus(
  provider: CourierProviderName,
  rawStatus?: string | null
): NormalizedShipmentStatus {
  return provider === "steadfast"
    ? mapSteadfastStatus(rawStatus)
    : mapPathaoStatus(rawStatus);
}

export function mapShipmentStatusToOrderStatus(
  status: NormalizedShipmentStatus
): "processing" | "shipped" | "delivered" | "cancelled" | null {
  switch (status) {
    case "booked":
    case "picked_up":
    case "in_transit":
    case "out_for_delivery":
      return "shipped";
    case "delivered":
    case "partial_delivered":
      return "delivered";
    case "cancelled":
    case "returned":
      return "cancelled";
    default:
      return null;
  }
}
