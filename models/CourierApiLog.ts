import mongoose, { Schema, Model } from "mongoose";
import type { CourierProviderName } from "@/lib/courier/constants";

export interface ICourierApiLog {
  _id: string;
  courierProvider: CourierProviderName;
  endpoint: string;
  method: string;
  orderId?: mongoose.Types.ObjectId | string;
  shipmentId?: mongoose.Types.ObjectId | string;
  requestPayload?: unknown;
  responseSummary?: unknown;
  httpStatus: number;
  success: boolean;
  errorMessage?: string;
  duration: number;
  createdAt: Date;
}

const CourierApiLogSchema = new Schema<ICourierApiLog>(
  {
    courierProvider: {
      type: String,
      enum: ["steadfast", "pathao"],
      required: true,
      index: true,
    },
    endpoint: { type: String, required: true },
    method: { type: String, required: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: false, index: true },
    shipmentId: { type: Schema.Types.ObjectId, ref: "CourierShipment", required: false, index: true },
    requestPayload: { type: Schema.Types.Mixed, default: null },
    responseSummary: { type: Schema.Types.Mixed, default: null },
    httpStatus: { type: Number, default: 0 },
    success: { type: Boolean, default: false, index: true },
    errorMessage: { type: String, default: "" },
    duration: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 }, // 30-day TTL retention
  },
  { timestamps: false }
);

CourierApiLogSchema.index({ courierProvider: 1, createdAt: -1 });

if (process.env.NODE_ENV !== "production" && mongoose.models.CourierApiLog) {
  delete mongoose.models.CourierApiLog;
}

const CourierApiLog: Model<ICourierApiLog> =
  mongoose.models.CourierApiLog ||
  mongoose.model<ICourierApiLog>("CourierApiLog", CourierApiLogSchema);

export default CourierApiLog;
