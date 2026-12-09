import mongoose, { Schema, Model } from "mongoose";
import type { CourierProviderName } from "@/lib/courier/constants";

export interface ICourierTransaction {
  _id: string;
  courierProvider: CourierProviderName;
  paymentId: string;
  orderId?: mongoose.Types.ObjectId | string;
  shipmentId?: mongoose.Types.ObjectId | string;
  orderNumber?: string;
  transactionAmount: number;
  transactionType: "cod_settlement" | "delivery_charge" | "return_charge" | "payout" | "adjustment";
  paymentStatus: "pending" | "settled" | "failed" | "reconciled";
  transactionDate: Date;
  notes?: string;
  raw?: Record<string, unknown> | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const CourierTransactionSchema = new Schema<ICourierTransaction>(
  {
    courierProvider: {
      type: String,
      enum: ["steadfast", "pathao"],
      required: true,
      index: true,
    },
    paymentId: { type: String, required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: false, index: true },
    shipmentId: { type: Schema.Types.ObjectId, ref: "CourierShipment", required: false, index: true },
    orderNumber: { type: String, default: "" },
    transactionAmount: { type: Number, required: true },
    transactionType: {
      type: String,
      enum: ["cod_settlement", "delivery_charge", "return_charge", "payout", "adjustment"],
      default: "cod_settlement",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "settled", "failed", "reconciled"],
      default: "pending",
      index: true,
    },
    transactionDate: { type: Date, default: Date.now, index: true },
    notes: { type: String, default: "" },
    raw: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

CourierTransactionSchema.index({ courierProvider: 1, paymentId: 1 }, { unique: true });

if (process.env.NODE_ENV !== "production" && mongoose.models.CourierTransaction) {
  delete mongoose.models.CourierTransaction;
}

const CourierTransaction: Model<ICourierTransaction> =
  mongoose.models.CourierTransaction ||
  mongoose.model<ICourierTransaction>("CourierTransaction", CourierTransactionSchema);

export default CourierTransaction;
