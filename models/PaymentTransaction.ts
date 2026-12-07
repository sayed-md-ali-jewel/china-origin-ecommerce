import mongoose, { Schema, Model } from "mongoose";

export interface IPaymentTransaction {
  orderId?: mongoose.Types.ObjectId | string;
  orderNumber?: string;
  userId?: string;
  pendingOrderPayload?: Record<string, unknown> | null;
  tranId: string;
  valId?: string;
  bankTranId?: string;
  provider: "sslcommerz";
  environment: "sandbox" | "live";
  paymentMethod: string;
  cardType?: string;
  cardIssuer?: string;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  isAdvance?: boolean;
  validationStatus?: string;
  validationData?: Record<string, unknown>;
  errorMessage?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const PaymentTransactionSchema = new Schema<IPaymentTransaction>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: false, index: true },
    orderNumber: { type: String, required: false, default: "", index: true },
    userId: { type: String, default: "" },
    pendingOrderPayload: { type: Schema.Types.Mixed, default: null },
    tranId: { type: String, required: true, unique: true, index: true },
    valId: { type: String, default: "", index: true },
    bankTranId: { type: String, default: "" },
    provider: { type: String, default: "sslcommerz" },
    environment: { type: String, enum: ["sandbox", "live"], default: "sandbox" },
    paymentMethod: { type: String, default: "sslcommerz" },
    cardType: { type: String, default: "" },
    cardIssuer: { type: String, default: "" },
    amount: { type: Number, required: true },
    currency: { type: String, default: "BDT" },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "cancelled", "refunded"],
      default: "pending",
      index: true,
    },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, default: "" },
    isAdvance: { type: Boolean, default: false },
    validationStatus: { type: String, default: "" },
    validationData: { type: Schema.Types.Mixed, default: null },
    errorMessage: { type: String, default: "" },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== "production" && mongoose.models.PaymentTransaction) {
  delete mongoose.models.PaymentTransaction;
}

const PaymentTransaction: Model<IPaymentTransaction> =
  mongoose.models.PaymentTransaction ||
  mongoose.model<IPaymentTransaction>("PaymentTransaction", PaymentTransactionSchema);

export default PaymentTransaction;
