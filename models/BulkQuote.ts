import mongoose, { Schema, Model } from "mongoose";
import { IBulkQuote } from "@/types";

const BulkQuoteItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    title: { type: String, default: "" },
    size: { type: String, required: true },
    color: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, default: 0 },
  },
  { _id: false }
);

const BulkQuoteSchema = new Schema<IBulkQuote>(
  {
    quoteNumber: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: false },
    guestName: { type: String, default: "" },
    guestEmail: { type: String, default: "" },
    guestPhone: { type: String, default: "" },
    companyName: { type: String, required: true, index: true },
    deliveryAddress: { type: String, required: true },
    items: [BulkQuoteItemSchema],
    message: { type: String, default: "" },
    expectedDeliveryDate: { type: Date, required: false },
    status: {
      type: String,
      enum: [
        "pending",
        "quoted",
        "negotiating",
        "accepted",
        "rejected",
        "expired",
      ],
      default: "pending",
      index: true,
    },
    quotedPrice: { type: Number, default: 0 },
    unitPriceOffered: { type: Number, default: 0 },
    adminNote: { type: String, default: "" },
    clientFeedback: { type: String, default: "" },
    validUntil: { type: Date, required: false },
    attachedFile: { type: String, default: "" },
    convertedToOrder: { type: Boolean, default: false },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: false },
  },
  {
    timestamps: true,
  }
);

const BulkQuote: Model<IBulkQuote> =
  mongoose.models.BulkQuote ||
  mongoose.model<IBulkQuote>("BulkQuote", BulkQuoteSchema);

export default BulkQuote;

