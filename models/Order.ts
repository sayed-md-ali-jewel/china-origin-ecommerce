import mongoose, { Schema, Model } from "mongoose";
import { IOrder } from "@/types";

const OrderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productId: { type: String },
    title: { type: String, required: true },
    slug: { type: String, required: true },
    image: { type: String, required: true },
    price: { type: Number, required: true },
    unitPrice: { type: Number },
    quantity: { type: Number, required: true, min: 1 },
    qty: { type: Number },
    size: { type: String, required: true },
    color: { type: String, required: true },
    colorName: { type: String },
    sku: { type: String, default: "" },
    styleId: { type: String, default: "" },
    purchasePrice: { type: Number, default: 0 },
    isBulkTierApplied: { type: Boolean, default: false },
  },
  { _id: false }
);

const AddressSchema = new Schema(
  {
    fullName: { type: String, default: "" },
    companyName: { type: String, default: "" },
    phone: { type: String, default: "" },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: "Bangladesh" },
  },
  { _id: false }
);

const AdminNoteSchema = new Schema(
  {
    text: { type: String, required: true },
    authorName: { type: String, default: "Admin" },
    authorRole: { type: String, default: "admin" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ActivityEntrySchema = new Schema(
  {
    type: { type: String, required: true },
    description: { type: String, required: true },
    actorName: { type: String, default: "System" },
    actorRole: { type: String, default: "system" },
    createdAt: { type: Date, default: Date.now },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: false },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, default: "" },
    items: [OrderItemSchema],
    shippingAddress: { type: AddressSchema, required: true },
    billingAddress: { type: AddressSchema, required: false },
    paymentMethod: {
      type: String,
      enum: ["sslcommerz", "stripe", "bank_transfer", "cod", "bkash", "nagad", "cash", "card", "other"],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "partial", "refunded", "failed", "cancelled"],
      default: "pending",
      index: true,
    },
    orderStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "packed",
        "shipped",
        "delivered",
        "completed",
        "cancelled",
        "failed",
      ],
      default: "pending",
      index: true,
    },
    orderType: {
      type: String,
      enum: ["retail", "bulk"],
      default: "retail",
      index: true,
    },
    salesChannel: {
      type: String,
      enum: ["online", "offline"],
      default: "online",
      index: true,
    },
    quoteId: { type: Schema.Types.ObjectId, ref: "BulkQuote", required: false },
    advancePaid: { type: Number, default: 0 },
    dueBalance: { type: Number, default: 0 },
    invoiceNumber: { type: String, required: true, unique: true },
    subtotal: { type: Number, required: true },
    shippingFee: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    refundAmount: { type: Number, default: 0 },
    isReturned: { type: Boolean, default: false },
    returnReason: { type: String, default: "" },
    totalPrice: { type: Number, required: true },
    couponCode: { type: String, default: "" },
    notes: { type: String, default: "" },
    packingInstructions: { type: String, default: "" },
    deliveryInstructions: { type: String, default: "" },
    poNumber: { type: String, default: "" },
    shippingMethod: { type: String, default: "Standard Delivery" },
    shippedAt: { type: Date, required: false },
    estimatedDeliveryDate: { type: Date, required: false },
    deliveredAt: { type: Date, required: false },
    cancellationReason: { type: String, default: "" },
    cancelledBy: { type: String, default: "" },
    cancelledAt: { type: Date, required: false },
    refundReason: { type: String, default: "" },
    refundMethod: { type: String, default: "" },
    refundTransactionId: { type: String, default: "" },
    refundDate: { type: Date, required: false },
    adminNotes: { type: [AdminNoteSchema], default: [] },
    activityTimeline: { type: [ActivityEntrySchema], default: [] },
    courierProvider: { type: String, enum: ["steadfast", "pathao", ""], default: "" },
    courierConsignmentId: { type: String, default: "" },
    courierTrackingCode: { type: String, default: "" },
    courierStatus: { type: String, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: false },
  },
  {
    timestamps: true,
  }
);

const existingOrderModel = mongoose.models.Order as Model<IOrder> | undefined;
const existingEnum: string[] =
  (existingOrderModel?.schema?.path("orderStatus") as any)?.enumValues || [];

if (
  existingOrderModel &&
  (!existingEnum.includes("confirmed") || !existingEnum.includes("packed"))
) {
  delete mongoose.models.Order;
}

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);

export default Order;

