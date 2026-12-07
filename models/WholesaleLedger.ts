import mongoose, { Schema, Model } from "mongoose";

export type LedgerEntryType =
  | "purchase"
  | "payment"
  | "return"
  | "opening_balance"
  | "adjustment";

export interface IWholesaleLedger {
  _id: string;
  customer: mongoose.Types.ObjectId | string;
  customerName: string;
  businessName: string;
  type: LedgerEntryType;
  orderId?: mongoose.Types.ObjectId | string;
  invoiceNumber?: string;
  debit: number;
  credit: number;
  balanceAfter: number;
  paymentMethod?: string;
  reference?: string;
  receiptNumber?: string;
  notes?: string;
  paymentDate: Date | string;
  recordedBy?: mongoose.Types.ObjectId | string;
  recordedByName?: string;
  createdAt?: Date | string;
}

const WholesaleLedgerSchema = new Schema<IWholesaleLedger>(
  {
    customer: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    customerName: { type: String, required: true },
    businessName: { type: String, default: "" },
    type: {
      type: String,
      enum: ["purchase", "payment", "return", "opening_balance", "adjustment"],
      required: true,
      index: true,
    },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: false },
    invoiceNumber: { type: String, default: "" },
    debit: { type: Number, default: 0, min: 0 },
    credit: { type: Number, default: 0, min: 0 },
    balanceAfter: { type: Number, default: 0 },
    paymentMethod: { type: String, default: "cash" },
    reference: { type: String, default: "" },
    receiptNumber: { type: String, default: "", index: true },
    notes: { type: String, default: "" },
    paymentDate: { type: Date, default: Date.now, index: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: false },
    recordedByName: { type: String, default: "System" },
  },
  { timestamps: true }
);

const WholesaleLedger: Model<IWholesaleLedger> =
  mongoose.models.WholesaleLedger ||
  mongoose.model<IWholesaleLedger>("WholesaleLedger", WholesaleLedgerSchema);

export default WholesaleLedger;
