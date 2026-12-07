import mongoose, { Schema, Model } from "mongoose";
import { IUser } from "@/types";

const AddressSchema = new Schema(
  {
    label: { type: String, trim: true, default: "" },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: "United States" },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: false }, // Optional for OAuth users
    role: { type: String, enum: ["user", "admin", "manager", "sales_staff"], default: "user" },
    phone: { type: String, default: "" },
    addresses: [AddressSchema],
    wishlist: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    accountType: {
      type: String,
      enum: ["retail", "wholesale"],
      default: "retail",
    },
    businessName: { type: String, default: "" },
    taxId: { type: String, default: "" }, // BIN, TIN, or EIN
    wholesaleStatus: {
      type: String,
      enum: ["none", "pending", "approved", "rejected"],
      default: "none",
    },
    customDiscount: { type: Number, default: 0, min: 0, max: 80 },
  },
  {
    timestamps: true,
  }
);

// Prevent model recompilation in Next.js development hot-reload
const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;

