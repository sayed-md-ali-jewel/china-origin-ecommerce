import mongoose, { Schema, Model } from "mongoose";
import { IBulkRequest } from "@/types";

const BulkRequestSchema = new Schema<IBulkRequest>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    company: { type: String, trim: true, default: "" },
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    estimatedQty: { type: Number, required: true, min: 1 },
    message: { type: String, default: "" },
    logoFile: { type: String, default: "" },
    status: {
      type: String,
      enum: ["new", "contacted", "quoted", "confirmed", "rejected"],
      default: "new",
      index: true,
    },
    adminNotes: { type: String, default: "" },
  },
  {
    timestamps: true,
  }
);

// Compound index for queries by product and status
BulkRequestSchema.index({ status: 1, createdAt: -1 });

const BulkRequest: Model<IBulkRequest> =
  mongoose.models.BulkRequest ||
  mongoose.model<IBulkRequest>("BulkRequest", BulkRequestSchema);

export default BulkRequest;

