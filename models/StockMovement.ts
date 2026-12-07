import mongoose, { Schema, Model } from "mongoose";

export type StockMovementType =
  | "stock_in"
  | "stock_out"
  | "sale"
  | "return"
  | "adjustment"
  | "damaged";

export interface IStockMovement {
  _id: string;
  product: mongoose.Types.ObjectId | string;
  productTitle: string;
  styleId: string;
  sku: string;
  color: string;
  size: string;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reference?: string;
  note?: string;
  performedBy?: mongoose.Types.ObjectId | string;
  performedByName?: string;
  createdAt?: string | Date;
}

const StockMovementSchema = new Schema<IStockMovement>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    productTitle: { type: String, required: true },
    styleId: { type: String, default: "", index: true },
    sku: { type: String, default: "", index: true },
    color: { type: String, default: "" },
    size: { type: String, default: "" },
    type: {
      type: String,
      enum: ["stock_in", "stock_out", "sale", "return", "adjustment", "damaged"],
      required: true,
      index: true,
    },
    quantity: { type: Number, required: true },
    previousStock: { type: Number, required: true, default: 0 },
    newStock: { type: Number, required: true, default: 0 },
    reference: { type: String, default: "" },
    note: { type: String, default: "" },
    performedBy: { type: Schema.Types.ObjectId, ref: "User", required: false },
    performedByName: { type: String, default: "System" },
  },
  { timestamps: true }
);

const StockMovement: Model<IStockMovement> =
  mongoose.models.StockMovement ||
  mongoose.model<IStockMovement>("StockMovement", StockMovementSchema);

export default StockMovement;
