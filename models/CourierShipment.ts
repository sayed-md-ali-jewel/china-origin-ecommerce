import mongoose, { Schema, Model } from "mongoose";
import type { CourierProviderName, NormalizedShipmentStatus } from "@/lib/courier/constants";

export interface ICourierTrackingEvent {
  status: string;
  normalizedStatus: NormalizedShipmentStatus;
  message: string;
  timestamp: Date;
}

export interface ICourierShipment {
  _id: string;
  orderId: mongoose.Types.ObjectId | string;
  orderNumber: string;
  courierProvider: CourierProviderName;
  storeId?: string;
  invoice: string;
  consignmentId: string;
  trackingCode: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  city?: string;
  zone?: string;
  area?: string;
  cityId?: number;
  zoneId?: number;
  areaId?: number;
  codAmount: number;
  deliveryCharge: number;
  weight: number;
  itemDescription?: string;
  note?: string;
  currentStatus: NormalizedShipmentStatus;
  courierStatus: string;
  bookingResponse?: Record<string, unknown> | null;
  trackingResponse?: Record<string, unknown> | null;
  trackingHistory: ICourierTrackingEvent[];
  returnRequestId?: string;
  returnStatus?: string;
  returnReason?: string;
  bookedAt: Date;
  lastSyncedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const TrackingEventSchema = new Schema<ICourierTrackingEvent>(
  {
    status: { type: String, required: true },
    normalizedStatus: { type: String, required: true },
    message: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const CourierShipmentSchema = new Schema<ICourierShipment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    orderNumber: { type: String, required: true, index: true },
    courierProvider: {
      type: String,
      enum: ["steadfast", "pathao"],
      required: true,
      index: true,
    },
    storeId: { type: String, default: "" },
    invoice: { type: String, required: true, index: true },
    consignmentId: { type: String, default: "", index: true },
    trackingCode: { type: String, default: "", index: true },
    recipientName: { type: String, required: true },
    recipientPhone: { type: String, required: true, index: true },
    recipientAddress: { type: String, required: true },
    city: { type: String, default: "" },
    zone: { type: String, default: "" },
    area: { type: String, default: "" },
    cityId: { type: Number, default: 0 },
    zoneId: { type: Number, default: 0 },
    areaId: { type: Number, default: 0 },
    codAmount: { type: Number, default: 0 },
    deliveryCharge: { type: Number, default: 0 },
    weight: { type: Number, default: 0.5 },
    itemDescription: { type: String, default: "" },
    note: { type: String, default: "" },
    currentStatus: {
      type: String,
      enum: [
        "pending",
        "booked",
        "picked_up",
        "in_transit",
        "out_for_delivery",
        "delivered",
        "partial_delivered",
        "cancelled",
        "returned",
        "on_hold",
        "failed",
      ],
      default: "booked",
      index: true,
    },
    courierStatus: { type: String, default: "booked" },
    bookingResponse: { type: Schema.Types.Mixed, default: null },
    trackingResponse: { type: Schema.Types.Mixed, default: null },
    trackingHistory: { type: [TrackingEventSchema], default: [] },
    returnRequestId: { type: String, default: "" },
    returnStatus: { type: String, default: "" },
    returnReason: { type: String, default: "" },
    bookedAt: { type: Date, default: Date.now, index: true },
    lastSyncedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Prevent duplicate active bookings for the same order and provider
CourierShipmentSchema.index(
  { orderId: 1, courierProvider: 1 },
  {
    unique: true,
    partialFilterExpression: {
      currentStatus: { $nin: ["cancelled", "failed"] },
    },
  }
);

if (process.env.NODE_ENV !== "production" && mongoose.models.CourierShipment) {
  delete mongoose.models.CourierShipment;
}

const CourierShipment: Model<ICourierShipment> =
  mongoose.models.CourierShipment ||
  mongoose.model<ICourierShipment>("CourierShipment", CourierShipmentSchema);

export default CourierShipment;
